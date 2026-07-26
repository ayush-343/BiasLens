import { NextRequest, NextResponse } from "next/server";
import { validateAdminSecret } from "@/lib/api/auth";
import { processScheduledResults } from "@/lib/scraping/scheduler-service";

/**
 * POST /api/oxylabs/scheduled-results/process
 * Manually triggers processing of scheduled Oxylabs job results (AGENTS.md §18).
 * Requires x-biaslens-admin-secret (or x-biasly-admin-secret) header.
 */
export async function POST(request: NextRequest) {
  if (!validateAdminSecret(request)) {
    return NextResponse.json(
      { error: "Unauthorized — missing or invalid admin secret header" },
      { status: 401 }
    );
  }

  try {
    console.log("[POST /api/oxylabs/scheduled-results/process] Processing scheduled results...");
    const result = await processScheduledResults();

    if (result.status === "failed") {
      return NextResponse.json(
        { error: "Scheduled results processing failed", details: result },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/oxylabs/scheduled-results/process] Error:", message);
    return NextResponse.json(
      { error: "Scheduled results processing failed", details: message },
      { status: 500 }
    );
  }
}
