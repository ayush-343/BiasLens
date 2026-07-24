/**
 * Scrape-to-insert pipeline orchestrator.
 * Implements the canonical flow from AGENTS.md §9.
 */

import { createAdminClient } from "@/lib/supabase/admin";
import { scrapeUrl } from "./oxylabs";
import { extractArticleLinks } from "./parsers";
import { scrapeArticleDetail } from "./article-scraper";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PipelineSource {
  id: string;
  name: string;
  listing_url: string;
}

export interface PipelineOptions {
  /** Specific source names to scrape (default: all active) */
  sourceNames?: string[];
  /** Max articles to insert per source (default: 5) */
  limit?: number;
  /** Pre-fetched homepage HTML keyed by source ID (for scheduler) */
  prefetchedHtml?: Record<string, string>;
}

export interface SourceResult {
  sourceName: string;
  candidatesFound: number;
  candidatesRejected: number;
  duplicatesSkipped: number;
  detailPagesScraped: number;
  articlesInserted: number;
  articlesRejected: number;
  articlesFailed: number;
  rejectionReasons: Record<string, number>;
}

export interface PipelineRunSummary {
  status: "completed" | "failed";
  sourcesChecked: number;
  totalCandidatesFound: number;
  totalCandidatesRejected: number;
  totalDuplicatesSkipped: number;
  totalDetailPagesScraped: number;
  totalArticlesInserted: number;
  totalArticlesRejected: number;
  totalArticlesFailed: number;
  totalDurationMs: number;
  sourceResults: SourceResult[];
  rejectionReasons: Record<string, number>;
}

// ─── URL existence check helper ───────────────────────────────────────────────

const URL_CHUNK_SIZE = 15;

async function getExistingUrls(urls: string[]): Promise<Set<string>> {
  const supabase = createAdminClient();
  const existing = new Set<string>();

  // Query in chunks of 15 per AGENTS.md §9
  for (let i = 0; i < urls.length; i += URL_CHUNK_SIZE) {
    const chunk = urls.slice(i, i + URL_CHUNK_SIZE);
    const { data } = await supabase
      .from("articles")
      .select("url")
      .in("url", chunk);

    const rows = data as { url: string }[] | null;
    if (rows) {
      for (const row of rows) {
        existing.add(row.url);
      }
    }
  }

  return existing;
}

// ─── Main pipeline ────────────────────────────────────────────────────────────

export async function runScrapePipeline(
  options: PipelineOptions = {}
): Promise<PipelineRunSummary> {
  const startTime = Date.now();
  const limit = options.limit ?? 5;
  const supabase = createAdminClient();

  console.log("\n━━━ Scrape pipeline started ━━━");
  console.log(`  Limit: ${limit} articles per source`);

  // 1. Load active sources from Supabase
  const query = supabase
    .from("sources")
    .select("id, name, listing_url")
    .eq("active", true);

  const { data: rawSources, error: sourcesError } = await query;
  const allSources = rawSources as PipelineSource[] | null;

  if (sourcesError || !allSources || allSources.length === 0) {
    console.error("  [pipeline] Failed to load sources:", sourcesError?.message);
    return {
      status: "failed",
      sourcesChecked: 0,
      totalCandidatesFound: 0,
      totalCandidatesRejected: 0,
      totalDuplicatesSkipped: 0,
      totalDetailPagesScraped: 0,
      totalArticlesInserted: 0,
      totalArticlesRejected: 0,
      totalArticlesFailed: 0,
      totalDurationMs: Date.now() - startTime,
      sourceResults: [],
      rejectionReasons: {},
    };
  }

  // Filter to selected sources if specified
  let sources: PipelineSource[] = allSources;
  if (options.sourceNames && options.sourceNames.length > 0) {
    const requested = new Set(
      options.sourceNames.map((s) => s.toLowerCase())
    );
    sources = allSources.filter((s) =>
      requested.has(s.name.toLowerCase())
    );
  }

  console.log(
    `  Selected sources: ${sources.map((s) => s.name).join(", ")}`
  );

  const sourceResults: SourceResult[] = [];
  const globalRejectionReasons: Record<string, number> = {};

  // 2. Process each source
  for (const source of sources) {
    console.log(`\n  ┌── Source: ${source.name}`);
    console.log(`  │   URL: ${source.listing_url}`);

    const result: SourceResult = {
      sourceName: source.name,
      candidatesFound: 0,
      candidatesRejected: 0,
      duplicatesSkipped: 0,
      detailPagesScraped: 0,
      articlesInserted: 0,
      articlesRejected: 0,
      articlesFailed: 0,
      rejectionReasons: {},
    };

    try {
      // 2a. Get homepage HTML
      let homepageHtml: string;
      if (options.prefetchedHtml && options.prefetchedHtml[source.id]) {
        console.log("  │   Using prefetched homepage HTML");
        homepageHtml = options.prefetchedHtml[source.id];
      } else {
        console.log("  │   Fetching homepage via Oxylabs...");
        homepageHtml = await scrapeUrl(source.listing_url);
        console.log(
          `  │   Homepage fetched (${(homepageHtml.length / 1024).toFixed(0)}KB)`
        );
      }

      // 2b. Extract candidate links
      const candidateUrls = extractArticleLinks(
        homepageHtml,
        source.listing_url,
        source.name
      );
      result.candidatesFound = candidateUrls.length;
      console.log(`  │   Candidate links found: ${candidateUrls.length}`);

      if (candidateUrls.length === 0) {
        console.log("  │   No candidate links found, skipping source");
        sourceResults.push(result);
        continue;
      }

      // 2c. Check which URLs already exist in Supabase
      const existingUrls = await getExistingUrls(candidateUrls);
      const newUrls = candidateUrls.filter((url) => !existingUrls.has(url));
      result.duplicatesSkipped = candidateUrls.length - newUrls.length;

      console.log(
        `  │   Duplicates skipped: ${result.duplicatesSkipped}`
      );
      console.log(`  │   New URLs to scrape: ${newUrls.length}`);

      // Limit to max articles per source
      const urlsToScrape = newUrls.slice(0, limit);

      // 2d. Scrape article detail pages
      let insertedCount = 0;
      for (const articleUrl of urlsToScrape) {
        if (insertedCount >= limit) break;

        result.detailPagesScraped++;
        console.log(
          `  │   Scraping [${result.detailPagesScraped}/${urlsToScrape.length}]: ${articleUrl.substring(0, 80)}...`
        );

        const { detail, rejectReason } =
          await scrapeArticleDetail(articleUrl);

        if (!detail || rejectReason) {
          result.articlesRejected++;
          const reason = rejectReason || "unknown";
          result.rejectionReasons[reason] =
            (result.rejectionReasons[reason] || 0) + 1;
          globalRejectionReasons[reason] =
            (globalRejectionReasons[reason] || 0) + 1;
          console.log(`  │     ✗ Rejected: ${reason}`);
          continue;
        }

        // 2e. Insert into Supabase
        try {
          const { error: insertError } = await supabase
            .from("articles")
            .insert({
              source_id: source.id,
              url: detail.url,
              canonical_url: detail.canonicalUrl,
              title: detail.title,
              image_url: detail.imageUrl,
              published_at: detail.publishedAt,
              scraped_at: new Date().toISOString(),
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
            } as any);

          if (insertError) {
            // Duplicate URL (unique constraint) — skip silently
            if (insertError.code === "23505") {
              result.duplicatesSkipped++;
              console.log("  │     ⊘ Duplicate URL, skipped");
            } else {
              result.articlesFailed++;
              const reason = `insert error: ${insertError.message}`;
              result.rejectionReasons[reason] =
                (result.rejectionReasons[reason] || 0) + 1;
              globalRejectionReasons[reason] =
                (globalRejectionReasons[reason] || 0) + 1;
              console.log(`  │     ✗ Insert failed: ${insertError.message}`);
            }
          } else {
            result.articlesInserted++;
            insertedCount++;
            console.log(
              `  │     ✓ Inserted: "${detail.title.substring(0, 60)}..."`
            );
          }
        } catch (err) {
          result.articlesFailed++;
          const message =
            err instanceof Error ? err.message : String(err);
          console.log(`  │     ✗ Insert exception: ${message}`);
        }

        // Small delay between detail scrapes to be respectful
        await new Promise((r) => setTimeout(r, 500));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`  │   ✗ Source-level error: ${message}`);
      result.articlesFailed++;
    }

    console.log(`  │   Results: +${result.articlesInserted} inserted, ${result.articlesRejected} rejected, ${result.articlesFailed} failed`);
    console.log("  └──");
    sourceResults.push(result);
  }

  const totalDuration = Date.now() - startTime;

  const summary: PipelineRunSummary = {
    status: "completed",
    sourcesChecked: sources.length,
    totalCandidatesFound: sourceResults.reduce(
      (s, r) => s + r.candidatesFound,
      0
    ),
    totalCandidatesRejected: sourceResults.reduce(
      (s, r) => s + r.candidatesRejected,
      0
    ),
    totalDuplicatesSkipped: sourceResults.reduce(
      (s, r) => s + r.duplicatesSkipped,
      0
    ),
    totalDetailPagesScraped: sourceResults.reduce(
      (s, r) => s + r.detailPagesScraped,
      0
    ),
    totalArticlesInserted: sourceResults.reduce(
      (s, r) => s + r.articlesInserted,
      0
    ),
    totalArticlesRejected: sourceResults.reduce(
      (s, r) => s + r.articlesRejected,
      0
    ),
    totalArticlesFailed: sourceResults.reduce(
      (s, r) => s + r.articlesFailed,
      0
    ),
    totalDurationMs: totalDuration,
    sourceResults,
    rejectionReasons: globalRejectionReasons,
  };

  console.log("\n━━━ Scrape pipeline completed ━━━");
  console.log(`  Duration: ${(totalDuration / 1000).toFixed(1)}s`);
  console.log(`  Sources checked: ${summary.sourcesChecked}`);
  console.log(`  Candidates found: ${summary.totalCandidatesFound}`);
  console.log(`  Duplicates skipped: ${summary.totalDuplicatesSkipped}`);
  console.log(`  Detail pages scraped: ${summary.totalDetailPagesScraped}`);
  console.log(`  Articles inserted: ${summary.totalArticlesInserted}`);
  console.log(`  Articles rejected: ${summary.totalArticlesRejected}`);
  console.log(`  Articles failed: ${summary.totalArticlesFailed}`);
  if (Object.keys(globalRejectionReasons).length > 0) {
    console.log("  Rejection reasons:");
    for (const [reason, count] of Object.entries(globalRejectionReasons).sort(
      (a, b) => b[1] - a[1]
    )) {
      console.log(`    - ${reason}: ${count}`);
    }
  }
  console.log("");

  return summary;
}
