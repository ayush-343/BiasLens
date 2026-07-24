import { NextRequest, NextResponse } from "next/server";
import { validateAdminSecret } from "@/lib/api/auth";
import { runScrapePipeline } from "@/lib/scraping/pipeline";

/**
 * POST /api/scrape
 * Manual scraping trigger (AGENTS.md §16).
 * Requires x-biaslens-admin-secret header.
 *
 * Body (optional):
 *   - sources: string[]    — specific source names to scrape
 *   - limit: number        — max articles per source (default: 5)
 */
export async function POST(request: NextRequest) {
  // Auth check
  if (!validateAdminSecret(request)) {
    return NextResponse.json(
      { error: "Unauthorized — missing or invalid x-biaslens-admin-secret" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const sourceNames: string[] | undefined = body.sources;
    const limit: number = typeof body.limit === "number" ? body.limit : 5;

    console.log("[POST /api/scrape] Manual scrape triggered");
    if (sourceNames) {
      console.log(`  Requested sources: ${sourceNames.join(", ")}`);
    }
    console.log(`  Limit per source: ${limit}`);

    const summary = await runScrapePipeline({
      sourceNames,
      limit,
    });

    return NextResponse.json(summary);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/scrape] Unhandled error:", message);
    return NextResponse.json(
      { error: "Scrape pipeline failed", details: message },
      { status: 500 }
    );
  }
}
