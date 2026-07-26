/**
 * Oxylabs Scheduler Service & Vercel Cron Integration (AGENTS.md §18)
 * Handles schedule creation, orphan schedule deactivation, listing,
 * raw 64-bit integer ID text parsing, scheduled job result processing, and cron orchestration.
 * Server-only module.
 */

import { createAdminClient } from "@/lib/supabase/admin";
import { runScrapePipeline, PipelineRunSummary } from "./pipeline";

const OXYLABS_SCHEDULER_BASE = "https://data.oxylabs.io/v1";

function getAuthHeader(): string {
  const username = process.env.OXY_WSA_USERNAME;
  const password = process.env.OXY_WSA_PASSWORD;

  if (!username || !password) {
    throw new Error("OXY_WSA_USERNAME and OXY_WSA_PASSWORD must be set");
  }

  return "Basic " + Buffer.from(`${username}:${password}`).toString("base64");
}

/**
 * Extracts a specific numeric ID (e.g. 64-bit integer) from raw JSON text safely
 * to avoid loss of precision from standard JavaScript Number conversion.
 */
function extractIdFromRawText(rawText: string, fieldName = "id"): string | null {
  const regex = new RegExp(`"${fieldName}"\\s*:\\s*"?(\\d+)"?`, "i");
  const match = rawText.match(regex);
  return match ? match[1] : null;
}

/**
 * Extracts all "id" fields as strings from a raw JSON array string.
 */
function extractAllIdsFromRawText(rawText: string): string[] {
  const matches = rawText.matchAll(/"id"\s*:\s*"?(\d+)"?/gi);
  const ids: string[] = [];
  for (const match of matches) {
    if (match[1]) {
      ids.push(match[1]);
    }
  }
  return Array.from(new Set(ids));
}

export interface StoredSchedule {
  id: string;
  source_id: string;
  schedule_id: string;
  active: boolean;
  created_at: string;
  source_name?: string;
  listing_url?: string;
}

export interface SyncSchedulesResult {
  createdCount: number;
  deactivatedOrphansCount: number;
  activeSchedulesCount: number;
  schedules: {
    sourceName: string;
    scheduleId: string;
    status: string;
  }[];
}

interface SourceRow {
  id: string;
  name: string;
  listing_url: string;
  active?: boolean;
}

interface OxylabsScheduleDbRow {
  id: string;
  source_id: string;
  schedule_id: string;
  active: boolean;
  created_at: string;
  sources?: {
    name: string;
    listing_url: string;
  } | null;
}

/**
 * Create or sync Oxylabs schedules for active sources and deactivate orphan schedules.
 */
export async function syncOxylabsSchedules(): Promise<SyncSchedulesResult> {
  console.log("\n━━━ Syncing Oxylabs Schedules ━━━");
  const supabase = createAdminClient();

  // 1. Fetch active sources
  const { data: rawSources, error: sourcesError } = await supabase
    .from("sources")
    .select("id, name, listing_url")
    .eq("active", true);

  const rawSourcesTyped = rawSources as SourceRow[] | null;

  if (sourcesError || !rawSourcesTyped) {
    throw new Error(`Failed to load active sources: ${sourcesError?.message}`);
  }

  // 2. Fetch existing DB schedule records
  const { data: existingSchedules, error: schedError } = await supabase
    .from("oxylabs_schedules")
    .select("*")
    .eq("active", true);

  const existingSchedulesTyped = existingSchedules as OxylabsScheduleDbRow[] | null;

  if (schedError) {
    throw new Error(`Failed to load existing oxylabs_schedules: ${schedError.message}`);
  }

  const existingMap = new Map<string, string>(); // source_id -> schedule_id
  for (const row of existingSchedulesTyped || []) {
    existingMap.set(row.source_id, row.schedule_id);
  }

  const schedulesResult: { sourceName: string; scheduleId: string; status: string }[] = [];
  let createdCount = 0;

  // 3. Create missing schedules for active sources
  for (const source of rawSourcesTyped) {
    if (existingMap.has(source.id)) {
      schedulesResult.push({
        sourceName: source.name,
        scheduleId: existingMap.get(source.id)!,
        status: "existing",
      });
      continue;
    }

    console.log(`  [scheduler] Creating schedule for active source: ${source.name} (${source.listing_url})`);

    const response = await fetch(`${OXYLABS_SCHEDULER_BASE}/schedules`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: getAuthHeader(),
      },
      body: JSON.stringify({
        cron: "0 * * * *", // Hourly at top of hour
        job: {
          source: "universal",
          url: source.listing_url,
        },
      }),
      signal: AbortSignal.timeout(30_000),
    });

    const rawResponseText = await response.text();

    if (!response.ok) {
      console.error(`  [scheduler] Failed to create schedule for ${source.name}:`, rawResponseText.substring(0, 200));
      continue;
    }

    // Parse ID from raw text to preserve 64-bit precision
    const scheduleId = extractIdFromRawText(rawResponseText, "id") || extractIdFromRawText(rawResponseText, "schedule_id");

    if (!scheduleId) {
      console.error(`  [scheduler] Could not extract schedule ID from raw response for ${source.name}`);
      continue;
    }

    // Insert into oxylabs_schedules
    const { error: insertErr } = await supabase.from("oxylabs_schedules").insert({
      source_id: source.id,
      schedule_id: scheduleId,
      active: true,
    } as unknown as never);

    if (insertErr) {
      console.error(`  [scheduler] Failed to save schedule row to DB:`, insertErr.message);
    } else {
      createdCount++;
      existingMap.set(source.id, scheduleId);
      schedulesResult.push({
        sourceName: source.name,
        scheduleId,
        status: "created",
      });
      console.log(`  [scheduler] ✓ Created schedule ${scheduleId} for ${source.name}`);
    }
  }

  // 4. Deactivate orphan schedules on Oxylabs server
  let deactivatedOrphansCount = 0;
  try {
    const listRes = await fetch(`${OXYLABS_SCHEDULER_BASE}/schedules`, {
      method: "GET",
      headers: {
        Authorization: getAuthHeader(),
      },
      signal: AbortSignal.timeout(30_000),
    });

    if (listRes.ok) {
      const rawListText = await listRes.text();
      const oxylabsScheduleIds = extractAllIdsFromRawText(rawListText);
      const activeDbScheduleIds = new Set(Array.from(existingMap.values()));

      for (const oxylabsId of oxylabsScheduleIds) {
        if (!activeDbScheduleIds.has(oxylabsId)) {
          console.log(`  [scheduler] Deactivating orphan schedule on Oxylabs: ${oxylabsId}`);
          const deactivateRes = await fetch(`${OXYLABS_SCHEDULER_BASE}/schedules/${oxylabsId}/state`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: getAuthHeader(),
            },
            body: JSON.stringify({ state: "inactive", active: false }),
          });

          if (deactivateRes.ok) {
            deactivatedOrphansCount++;
          }
        }
      }
    }
  } catch (err) {
    console.error("  [scheduler] Error during orphan schedule cleanup:", err instanceof Error ? err.message : String(err));
  }

  console.log(`  [scheduler] Sync completed: +${createdCount} created, ${deactivatedOrphansCount} orphan(s) deactivated, ${existingMap.size} active total.\n`);

  return {
    createdCount,
    deactivatedOrphansCount,
    activeSchedulesCount: existingMap.size,
    schedules: schedulesResult,
  };
}

/**
 * Fetch stored active schedules from Supabase.
 */
export async function getStoredSchedules(): Promise<StoredSchedule[]> {
  const supabase = createAdminClient();

  const { data: schedules, error } = await supabase
    .from("oxylabs_schedules")
    .select(`
      id,
      source_id,
      schedule_id,
      active,
      created_at,
      sources (
        name,
        listing_url
      )
    `)
    .eq("active", true);

  if (error || !schedules) {
    console.error("Failed to query oxylabs_schedules:", error?.message);
    return [];
  }

  return ((schedules as unknown) as OxylabsScheduleDbRow[]).map((item) => ({
    id: item.id,
    source_id: item.source_id,
    schedule_id: item.schedule_id,
    active: item.active,
    created_at: item.created_at,
    source_name: item.sources?.name,
    listing_url: item.sources?.listing_url,
  }));
}

/**
 * Process scheduled results from Oxylabs.
 * Uses /runs to filter done jobs, retrieves HTML, and executes the scrape-to-insert pipeline.
 */
export async function processScheduledResults(): Promise<{
  status: "completed" | "failed";
  prefetchedSourcesCount: number;
  pipelineSummary: PipelineRunSummary | null;
  message?: string;
}> {
  console.log("\n━━━ Processing Oxylabs Scheduled Results ━━━");
  const supabase = createAdminClient();

  const storedSchedules = await getStoredSchedules();
  if (storedSchedules.length === 0) {
    console.log("  [scheduler] No active schedules stored in DB.");
    return {
      status: "completed",
      prefetchedSourcesCount: 0,
      pipelineSummary: null,
      message: "No active schedules configured",
    };
  }

  const prefetchedHtml: Record<string, string> = {};
  let prefetchedCount = 0;

  for (const schedule of storedSchedules) {
    try {
      console.log(`  [scheduler] Checking runs for schedule ${schedule.schedule_id} (${schedule.source_name})...`);

      const runsRes = await fetch(`${OXYLABS_SCHEDULER_BASE}/schedules/${schedule.schedule_id}/runs`, {
        method: "GET",
        headers: {
          Authorization: getAuthHeader(),
        },
        signal: AbortSignal.timeout(30_000),
      });

      if (!runsRes.ok) {
        console.error(`  [scheduler] Failed to fetch runs for schedule ${schedule.schedule_id}: ${runsRes.status}`);
        continue;
      }

      const rawRunsText = await runsRes.text();
      let runsData: Record<string, unknown> | unknown[];
      try {
        runsData = JSON.parse(rawRunsText);
      } catch {
        runsData = {};
      }

      const runsList: Record<string, unknown>[] = Array.isArray(runsData)
        ? (runsData as Record<string, unknown>[])
        : (runsData as Record<string, unknown>)?.runs as Record<string, unknown>[] ||
          (runsData as Record<string, unknown>)?.results as Record<string, unknown>[] || [];

      if (!runsList || runsList.length === 0) {
        console.log(`  [scheduler] No runs found for schedule ${schedule.schedule_id}`);
        continue;
      }

      // Filter to runs/jobs that are completed/done per AGENTS.md §18
      const doneRun = runsList.find(
        (r) =>
          r.result_status === "done" || r.status === "done" || r.status_code === 200
      );

      if (!doneRun) {
        console.log(`  [scheduler] No completed runs found for schedule ${schedule.schedule_id}`);
        continue;
      }

      const jobId = extractIdFromRawText(JSON.stringify(doneRun), "job_id") ||
                    extractIdFromRawText(JSON.stringify(doneRun), "id") ||
                    (doneRun.job_id as string) ||
                    (doneRun.id as string);

      if (!jobId) {
        console.log(`  [scheduler] Could not extract job ID from run for schedule ${schedule.schedule_id}`);
        continue;
      }

      console.log(`  [scheduler] Fetching job results for job ${jobId}...`);

      const queryRes = await fetch(`${OXYLABS_SCHEDULER_BASE}/queries/${jobId}`, {
        method: "GET",
        headers: {
          Authorization: getAuthHeader(),
        },
        signal: AbortSignal.timeout(30_000),
      });

      if (!queryRes.ok) {
        console.error(`  [scheduler] Failed to fetch query result for job ${jobId}: ${queryRes.status}`);
        continue;
      }

      const queryData = await queryRes.json();
      const results = queryData.results || [];
      if (results.length > 0 && results[0].content) {
        prefetchedHtml[schedule.source_id] = results[0].content;
        prefetchedCount++;
        console.log(`  [scheduler] ✓ Successfully retrieved prefetched HTML for ${schedule.source_name} (${(results[0].content.length / 1024).toFixed(0)}KB)`);

        // Record run status
        await supabase.from("oxylabs_schedule_runs").insert({
          schedule_id: schedule.schedule_id,
          job_id: String(jobId),
          status: "done",
        } as unknown as never);
      }
    } catch (err) {
      console.error(`  [scheduler] Error processing schedule ${schedule.schedule_id}:`, err instanceof Error ? err.message : String(err));
    }
  }

  // Execute scrape pipeline using prefetched homepage HTML
  console.log(`  [scheduler] Running scrape pipeline with ${prefetchedCount} prefetched source homepages...`);
  const summary = await runScrapePipeline({
    prefetchedHtml: Object.keys(prefetchedHtml).length > 0 ? prefetchedHtml : undefined,
  });

  return {
    status: summary.status === "completed" ? "completed" : "failed",
    prefetchedSourcesCount: prefetchedCount,
    pipelineSummary: summary,
  };
}
