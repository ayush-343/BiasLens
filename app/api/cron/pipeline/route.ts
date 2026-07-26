import { NextRequest, NextResponse } from "next/server";
import { processScheduledResults } from "@/lib/scraping/scheduler-service";
import { runAnalysisPipeline } from "@/lib/analysis/pipeline";

export const maxDuration = 300; // 5 minute max duration for cron handler

/**
 * GET /api/cron/pipeline
 * Vercel Cron handler for automatic hourly processing (AGENTS.md §18).
 * Protected by CRON_SECRET header in production (`Authorization: Bearer ${CRON_SECRET}`).
 *
 * Flow:
 * 1. Process Oxylabs scheduled results (fetch job HTML, extract links, scrape details, insert valid articles).
 * 2. Immediately run AI analysis pipeline for all pending unanalyzed articles.
 * Step 2 runs even if Step 1 fails.
 */
export async function GET(request: NextRequest) {
  // 1. Auth check: Protect with CRON_SECRET in production
  const cronSecret = process.env.CRON_SECRET;
  const isDev = process.env.NODE_ENV === "development";

  if (cronSecret && !isDev) {
    const authHeader = request.headers.get("authorization");
    if (!authHeader || authHeader !== `Bearer ${cronSecret}`) {
      console.warn("[cron/pipeline] Unauthorized cron access attempt");
      return NextResponse.json(
        { error: "Unauthorized — invalid or missing CRON_SECRET" },
        { status: 401 }
      );
    }
  }

  console.log("\n━━━ [Vercel Cron] Starting Automatic Pipeline Run ━━━");
  const startTime = Date.now();

  let step1Result: unknown = null;
  let step1Error: string | null = null;
  let step2Result: unknown = null;
  let step2Error: string | null = null;

  // Step 1: Process Oxylabs scheduled results
  try {
    console.log("  [cron] Step 1: Processing Oxylabs scheduled results...");
    step1Result = await processScheduledResults();
    console.log("  [cron] Step 1 completed successfully.");
  } catch (err) {
    step1Error = err instanceof Error ? err.message : String(err);
    console.error("  [cron] Step 1 failed:", step1Error);
  }

  // Step 2: Run AI analysis pipeline for pending articles (runs even if step 1 fails per §18)
  try {
    console.log("  [cron] Step 2: Running AI analysis pipeline for pending articles...");
    step2Result = await runAnalysisPipeline();
    console.log("  [cron] Step 2 completed successfully.");
  } catch (err) {
    step2Error = err instanceof Error ? err.message : String(err);
    console.error("  [cron] Step 2 failed:", step2Error);
  }

  const totalDurationMs = Date.now() - startTime;
  console.log(`━━━ [Vercel Cron] Automatic Pipeline Run Finished in ${(totalDurationMs / 1000).toFixed(1)}s ━━━\n`);

  const status = !step1Error && !step2Error ? "success" : "partial_or_failed";

  return NextResponse.json({
    status,
    totalDurationMs,
    step1_scheduled_scraping: {
      success: !step1Error,
      error: step1Error,
      data: step1Result,
    },
    step2_ai_analysis: {
      success: !step2Error,
      error: step2Error,
      data: step2Result,
    },
  });
}
