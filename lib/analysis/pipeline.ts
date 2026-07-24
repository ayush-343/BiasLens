/**
 * AI Analysis Pipeline Orchestrator.
 * Implements the canonical workflow from AGENTS.md §19 and §20 (pgvector & embeddings).
 */

import { createAdminClient } from "@/lib/supabase/admin";
import { Database } from "@/types/database";
import { analyzeArticle, ArticleAnalysisResult } from "./analyzer";
import { generateEmbedding } from "./embedder";

export interface AnalysisPipelineOptions {
  /** Optional cap on total articles to analyze in this run */
  limit?: number;
  /** Specific article IDs to analyze (if omitted, processes all pending) */
  articleIds?: string[];
  /** Articles per batch (default: process.env.ANALYSIS_BATCH_SIZE || 5) */
  batchSize?: number;
}

export interface AnalysisPipelineSummary {
  status: "completed" | "failed";
  totalPending: number;
  totalAnalyzed: number;
  totalSkipped: number;
  totalFailed: number;
  totalDurationMs: number;
  batchCount: number;
  errorMessage?: string;
}

export interface PendingArticle {
  id: string;
  title: string;
  raw_text: string;
  needsAnalysis: boolean;
  needsEmbedding: boolean;
  existingAnalysisId?: string;
}

/**
 * Detects pending articles by LEFT JOINing articles to article_analyses.
 * Per AGENTS.md §19 & §20:
 * - Needs analysis if no article_analyses row exists.
 * - Needs embedding if article_analyses row exists but embedding IS NULL (embedding backfill).
 */
async function fetchPendingArticles(
  articleIds?: string[]
): Promise<PendingArticle[]> {
  const supabase = createAdminClient();

  // Query articles with article_analyses relation
  // Do NOT filter on joined table in query per AGENTS.md §21
  const { data, error } = await supabase
    .from("articles")
    .select("id, title, raw_text, article_analyses ( id, embedding )")
    .order("created_at", { ascending: false });

  if (error || !data) {
    console.error("  [pipeline] Failed to fetch articles:", error?.message);
    throw new Error(`Failed to fetch pending articles: ${error?.message}`);
  }

  const pending: PendingArticle[] = [];

  const rows = (data || []) as unknown as {
    id: string;
    title: string;
    raw_text: string;
    article_analyses:
      | { id: string; embedding: number[] | string | null }
      | { id: string; embedding: number[] | string | null }[]
      | null;
  }[];

  for (const item of rows) {
    // If specific articleIds requested, enforce filter
    if (articleIds && !articleIds.includes(item.id)) {
      continue;
    }

    const rawAnalysis = item.article_analyses;
    const analysisRow = Array.isArray(rawAnalysis)
      ? rawAnalysis[0]
      : rawAnalysis;

    if (!analysisRow) {
      // Needs full analysis + embedding
      pending.push({
        id: item.id,
        title: item.title,
        raw_text: item.raw_text,
        needsAnalysis: true,
        needsEmbedding: true,
      });
    } else if (!analysisRow.embedding) {
      // Needs embedding backfill only
      pending.push({
        id: item.id,
        title: item.title,
        raw_text: item.raw_text,
        needsAnalysis: false,
        needsEmbedding: true,
        existingAnalysisId: analysisRow.id,
      });
    }
  }

  return pending;
}

/**
 * Runs the AI Analysis Pipeline on all pending articles.
 */
export async function runAnalysisPipeline(
  options: AnalysisPipelineOptions = {}
): Promise<AnalysisPipelineSummary> {
  const startTime = Date.now();
  const defaultBatchSize = parseInt(process.env.ANALYSIS_BATCH_SIZE || "5", 10);
  const batchSize = options.batchSize || (isNaN(defaultBatchSize) ? 5 : defaultBatchSize);

  console.log("\n━━━ AI Analysis Pipeline started ━━━");

  const supabase = createAdminClient();

  let pendingArticles: PendingArticle[] = [];
  try {
    pendingArticles = await fetchPendingArticles(options.articleIds);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      status: "failed",
      totalPending: 0,
      totalAnalyzed: 0,
      totalSkipped: 0,
      totalFailed: 0,
      totalDurationMs: Date.now() - startTime,
      batchCount: 0,
      errorMessage: message,
    };
  }

  const totalPending = pendingArticles.length;
  console.log(`  Found ${totalPending} pending article(s) requiring analysis or embedding.`);

  if (options.limit && options.limit > 0) {
    pendingArticles = pendingArticles.slice(0, options.limit);
    console.log(`  Applying limit: processing up to ${pendingArticles.length} article(s).`);
  }

  if (pendingArticles.length === 0) {
    console.log("  No pending articles to process.");
    console.log("━━━ AI Analysis Pipeline completed ━━━\n");
    return {
      status: "completed",
      totalPending,
      totalAnalyzed: 0,
      totalSkipped: 0,
      totalFailed: 0,
      totalDurationMs: Date.now() - startTime,
      batchCount: 0,
    };
  }

  let totalAnalyzed = 0;
  let totalSkipped = 0;
  let totalFailed = 0;
  let batchCount = 0;

  // Process in configurable batches
  for (let i = 0; i < pendingArticles.length; i += batchSize) {
    batchCount++;
    const batch = pendingArticles.slice(i, i + batchSize);
    console.log(
      `\n  ┌── Batch ${batchCount} (${batch.length} article(s)) [${i + 1}-${i + batch.length}/${pendingArticles.length}]`
    );

    for (const article of batch) {
      console.log(`  │   Processing: "${article.title.substring(0, 60)}..." (ID: ${article.id})`);

      try {
        if (article.needsAnalysis) {
          // Full Analysis + Embedding Generation
          const analysis: ArticleAnalysisResult | null = await analyzeArticle(
            article.title,
            article.raw_text
          );

          if (!analysis) {
            totalFailed++;
            console.log(`  │     ✗ AI analysis failed/invalid for article ${article.id}`);
            continue;
          }

          // Generate embedding for similarity search
          const embedding = await generateEmbedding(`${article.title}\n\n${article.raw_text}`);

          // 1. Insert analysis row into article_analyses table
          const analysisData: Database["public"]["Tables"]["article_analyses"]["Insert"] = {
            article_id: article.id,
            summary: analysis.summary,
            sentiment_score: analysis.sentiment_score,
            sentiment_label: analysis.sentiment_label,
            bias_score: analysis.bias_score,
            bias_label: analysis.bias_label,
            left_percentage: analysis.left_percentage,
            center_percentage: analysis.center_percentage,
            right_percentage: analysis.right_percentage,
            confidence: analysis.confidence,
            framing_notes: analysis.framing_notes,
            loaded_terms: analysis.loaded_terms,
            disclaimer: analysis.disclaimer,
            model_name: analysis.model_name,
            embedding: embedding ? (embedding as unknown as string) : null,
          };

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { error: insertError } = await (supabase.from("article_analyses") as any).insert(analysisData);

          if (insertError) {
            if (insertError.code === "23505") {
              totalSkipped++;
              console.log(`  │     ⊘ Analysis already exists for article ${article.id}`);
            } else {
              totalFailed++;
              console.log(`  │     ✗ Database insert failed: ${insertError.message}`);
            }
            continue;
          }

          // 2. Mark analyzed_at ONLY after analysis and embedding are saved (AGENTS.md §20)
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { error: updateError } = await (supabase.from("articles") as any)
            .update({ analyzed_at: new Date().toISOString() })
            .eq("id", article.id);

          if (updateError) {
            console.warn(`  │     ! Saved analysis but failed to set analyzed_at on article: ${updateError.message}`);
          }

          totalAnalyzed++;
          console.log(
            `  │     ✓ Analyzed & saved with vector embedding! Framing: ${analysis.bias_label.toUpperCase()} (L:${analysis.left_percentage}% C:${analysis.center_percentage}% R:${analysis.right_percentage}%)`
          );
        } else if (article.needsEmbedding && article.existingAnalysisId) {
          // Embedding Backfill only
          console.log(`  │     Backfilling vector embedding for article ${article.id}...`);
          const embedding = await generateEmbedding(`${article.title}\n\n${article.raw_text}`);

          if (!embedding) {
            totalFailed++;
            console.log(`  │     ✗ Failed to generate embedding for backfill ${article.id}`);
            continue;
          }

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { error: updateAnalysisError } = await (supabase.from("article_analyses") as any)
            .update({ embedding: embedding as unknown as string })
            .eq("id", article.existingAnalysisId);

          if (updateAnalysisError) {
            totalFailed++;
            console.log(`  │     ✗ Embedding update failed: ${updateAnalysisError.message}`);
            continue;
          }

          // Update analyzed_at to ensure freshness
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (supabase.from("articles") as any)
            .update({ analyzed_at: new Date().toISOString() })
            .eq("id", article.id);

          totalAnalyzed++;
          console.log(`  │     ✓ Embedding backfilled & saved for article ${article.id}!`);
        }
      } catch (err) {
        totalFailed++;
        const message = err instanceof Error ? err.message : String(err);
        console.error(`  │     ✗ Unexpected error processing article ${article.id}: ${message}`);
      }
    }

    console.log(`  └── Batch ${batchCount} complete.`);
  }

  const totalDurationMs = Date.now() - startTime;

  const summary: AnalysisPipelineSummary = {
    status: "completed",
    totalPending,
    totalAnalyzed,
    totalSkipped,
    totalFailed,
    totalDurationMs,
    batchCount,
  };

  console.log("\n━━━ AI Analysis Pipeline completed ━━━");
  console.log(`  Duration: ${(totalDurationMs / 1000).toFixed(1)}s`);
  console.log(`  Total pending: ${summary.totalPending}`);
  console.log(`  Total analyzed/backfilled: ${summary.totalAnalyzed}`);
  console.log(`  Total skipped: ${summary.totalSkipped}`);
  console.log(`  Total failed: ${summary.totalFailed}`);
  console.log(`  Batches processed: ${summary.batchCount}\n`);

  return summary;
}
