import { NextRequest, NextResponse } from "next/server";
import { validateAdminSecret } from "@/lib/api/auth";
import { runAnalysisPipeline } from "@/lib/analysis/pipeline";

/**
 * POST /api/analyze
 * Triggers AI article analysis pipeline (AGENTS.md §19).
 * Requires x-biaslens-admin-secret request header.
 *
 * Body (optional):
 *   - limit?: number       — max articles to analyze in this run
 *   - articleIds?: string[] — specific article IDs to analyze
 */
export async function POST(request: NextRequest) {
  // 1. Auth check
  if (!validateAdminSecret(request)) {
    return NextResponse.json(
      { error: "Unauthorized — missing or invalid x-biaslens-admin-secret" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const limit: number | undefined =
      typeof body.limit === "number" ? body.limit : undefined;
    const articleIds: string[] | undefined = Array.isArray(body.articleIds)
      ? body.articleIds
      : undefined;

    console.log("[POST /api/analyze] AI Analysis triggered");
    if (limit) console.log(`  Limit: ${limit}`);
    if (articleIds) console.log(`  Target article IDs: ${articleIds.join(", ")}`);

    const summary = await runAnalysisPipeline({
      limit,
      articleIds,
    });

    if (summary.status === "failed") {
      return NextResponse.json(
        { error: "Analysis pipeline failed", details: summary.errorMessage },
        { status: 500 }
      );
    }

    return NextResponse.json(summary);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/analyze] Unhandled error:", message);
    return NextResponse.json(
      { error: "Analysis pipeline failed", details: message },
      { status: 500 }
    );
  }
}
