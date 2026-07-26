import { NextRequest, NextResponse } from "next/server";
import { validateAdminSecret } from "@/lib/api/auth";
import {
  syncOxylabsSchedules,
  getStoredSchedules,
} from "@/lib/scraping/scheduler-service";

/**
 * POST /api/oxylabs/schedules
 * Syncs active sources with Oxylabs Scheduler (creates missing schedules, deactivates orphans).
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
    const result = await syncOxylabsSchedules();
    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/oxylabs/schedules] Error:", message);
    return NextResponse.json(
      { error: "Failed to sync schedules", details: message },
      { status: 500 }
    );
  }
}

/**
 * GET /api/oxylabs/schedules
 * Returns list of active stored Oxylabs schedules with source details.
 * Public read endpoint per AGENTS.md §14.
 */
export async function GET() {
  try {
    const schedules = await getStoredSchedules();
    return NextResponse.json({
      success: true,
      count: schedules.length,
      data: schedules,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[GET /api/oxylabs/schedules] Error:", message);
    return NextResponse.json(
      { error: "Failed to fetch schedules", details: message },
      { status: 500 }
    );
  }
}
