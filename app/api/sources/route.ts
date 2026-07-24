import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/sources
 * Returns the list of active news sources from Supabase.
 */
export async function GET() {
  try {
    const supabase = createAdminClient();

    const { data: sources, error } = await supabase
      .from("sources")
      .select("id, name, listing_url, active, logo_url, created_at")
      .eq("active", true)
      .order("name");

    if (error) {
      return NextResponse.json(
        { error: "Failed to fetch sources", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ sources: sources || [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 }
    );
  }
}
