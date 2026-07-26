# Oxylabs Scheduler with Vercel Cron for Automatic Hourly Processing

## Goal

Implement the complete Oxylabs Scheduler and Vercel Cron integration (AGENTS.md §18) for automatic hourly news scraping and AI analysis processing. This includes schedule creation and orphan cleanup, listing schedules, scheduled result processing using job results, and an automatic Vercel Cron route chaining scheduled result processing and AI analysis.

## Skills Read

- `.agents/skills/oxylabs-web-scraper/SKILL.md` — Oxylabs Web Scraper API, Scheduler, authentication, parameters, response structure
- `.agents/skills/supabase/SKILL.md` — Supabase service role client, schema, queries, table joins

## Existing Code Inspected

- `AGENTS.md` — Product specification, §18 Oxylabs Scheduler rules, §9 Scrape-to-insert pipeline, §14-15 API/auth rules
- `supabase/schema.sql` — `oxylabs_schedules` and `oxylabs_schedule_runs` tables exist
- `lib/supabase/admin.ts` — Service-role Supabase admin client for DB operations
- `lib/api/auth.ts` — `validateAdminSecret()` helper for `x-biaslens-admin-secret` and `x-biasly-admin-secret`
- `lib/scraping/oxylabs.ts` — Existing Oxylabs client (`scrapeUrl` via HTTP Basic Auth)
- `lib/scraping/pipeline.ts` — `runScrapePipeline()` orchestrator supporting `prefetchedHtml`
- `lib/analysis/pipeline.ts` — `runAnalysisPipeline()` orchestrator
- `app/api/scrape/route.ts` & `app/api/analyze/route.ts` — Existing action routes pattern

## Decisions / Assumptions

1. **Oxylabs Scheduler API Endpoint**: Use Push-Pull / Scheduler API endpoint `https://data.oxylabs.io/v1/schedules` with HTTP Basic Auth (`OXY_WSA_USERNAME`, `OXY_WSA_PASSWORD`).
2. **64-bit Integer Precision**: Parse `schedule_id` and `job_id` from raw HTTP response text using string extraction / regex before any `JSON.parse` to avoid number truncation corruption.
3. **Use `/runs` Endpoint**: Fetch schedule runs via `GET https://data.oxylabs.io/v1/schedules/{id}/runs` and filter to jobs with `result_status === "done"`.
4. **Orphan Schedule Cleanup**: Sync route calls `GET https://data.oxylabs.io/v1/schedules` to list all Oxylabs schedules, compares against active DB schedule IDs in `oxylabs_schedules`, and deactivates any unmapped schedules on Oxylabs using `PUT https://data.oxylabs.io/v1/schedules/{id}/state` with `{"state": "inactive"}`.
5. **Scheduled Results Processing**: Fetch completed job HTML for active sources, map to source IDs in `prefetchedHtml`, and pass into `runScrapePipeline({ prefetchedHtml })`. Record run state in `oxylabs_schedule_runs`.
6. **Vercel Cron Pipeline Route**: `GET /api/cron/pipeline` runs Step 1 (scheduled results processing) then Step 2 (`runAnalysisPipeline()`). Step 2 executes even if Step 1 encounters errors.
7. **Cron Authentication**: In production/Vercel, `GET /api/cron/pipeline` validates `Authorization: Bearer ${CRON_SECRET}` header (automatically injected by Vercel). In local development or when `CRON_SECRET` is unset, the secret check is bypassed for easy testing.
8. **Vercel Cron Config**: `vercel.json` configures the cron job to run at `:15` past every hour (`15 * * * *`).

## Files to Change / Create

### New files
- `lib/scraping/scheduler-service.ts` — Core Oxylabs Scheduler API interactions, 64-bit ID regex parsing, schedule sync, orphan deactivation, run status polling, job HTML retrieval, and scheduled pipeline execution.
- `app/api/oxylabs/schedules/route.ts` — `POST` (sync schedules) and `GET` (list schedules) handlers.
- `app/api/oxylabs/scheduled-results/process/route.ts` — `POST` (manual scheduled results processing) handler.
- `app/api/cron/pipeline/route.ts` — `GET` (Vercel Cron automatic hourly pipeline) handler.
- `vercel.json` — Vercel Cron configuration (`15 * * * *` schedule for `/api/cron/pipeline`).

### Modified files
- None required (existing tables `oxylabs_schedules` and `oxylabs_schedule_runs` in `supabase/schema.sql` are already defined).

## Implementation Requirements

### 1. `lib/scraping/scheduler-service.ts`
- Implement 64-bit ID safe parsing: extract `id`/`schedule_id`/`job_id` using raw text regex before JSON parsing.
- `syncOxylabsSchedules()`:
  - Load active sources from `sources`.
  - For each active source without an entry in `oxylabs_schedules`, call `POST https://data.oxylabs.io/v1/schedules` with `cron: "0 * * * *"` and `job: { source: "universal", url: listing_url }`. Save mapping in `oxylabs_schedules`.
  - Call `GET https://data.oxylabs.io/v1/schedules` to get all Oxylabs schedules.
  - Identify and deactivate orphan schedules using `PUT https://data.oxylabs.io/v1/schedules/{id}/state` (`{"state": "inactive"}`).
- `getStoredSchedules()`:
  - Query `oxylabs_schedules` joined with `sources(name, listing_url)`.
- `processScheduledResults()`:
  - Fetch active schedules from `oxylabs_schedules`.
  - For each schedule, get latest run from `GET https://data.oxylabs.io/v1/schedules/{schedule_id}/runs`.
  - Filter completed runs where `result_status === "done"`.
  - Fetch job content from `GET https://data.oxylabs.io/v1/queries/{job_id}`.
  - Populate `prefetchedHtml[source_id] = html`.
  - Call `runScrapePipeline({ prefetchedHtml })`.
  - Log run status to `oxylabs_schedule_runs`.
  - Return detailed summary.

### 2. `app/api/oxylabs/schedules/route.ts`
- `POST`: Requires `x-biaslens-admin-secret` (or `x-biasly-admin-secret`). Calls `syncOxylabsSchedules()`. Returns JSON.
- `GET`: Public read. Calls `getStoredSchedules()`. Returns JSON array.

### 3. `app/api/oxylabs/scheduled-results/process/route.ts`
- `POST`: Requires `x-biaslens-admin-secret` (or `x-biasly-admin-secret`). Calls `processScheduledResults()`. Returns JSON.

### 4. `app/api/cron/pipeline/route.ts`
- `GET` method.
- Check `Authorization: Bearer ${process.env.CRON_SECRET}` when `CRON_SECRET` is set and in non-development environments.
- Execute Step 1: `processScheduledResults()`.
- Execute Step 2: `runAnalysisPipeline()`.
- Return combined status and details JSON.

### 5. `vercel.json`
- Add cron job definition:
  ```json
  {
    "crons": [
      {
        "path": "/api/cron/pipeline",
        "schedule": "15 * * * *"
      }
    ]
  }
  ```

## Security Requirements

- Oxylabs credentials (`OXY_WSA_USERNAME`, `OXY_WSA_PASSWORD`) used server-side only.
- `POST` action routes protected with `validateAdminSecret`.
- `GET /api/cron/pipeline` protected with `CRON_SECRET` Bearer token.
- No sensitive keys or secrets exposed to browser or client components.

## Acceptance Criteria

1. `POST /api/oxylabs/schedules` creates missing schedules per active source and deactivates orphan schedules.
2. `GET /api/oxylabs/schedules` returns active schedules with source names and URLs.
3. 64-bit integer IDs from Oxylabs are safely parsed from raw response text without numeric corruption.
4. `POST /api/oxylabs/scheduled-results/process` fetches completed job HTML, runs scrape pipeline, deduplicates, and inserts valid articles into Supabase.
5. `GET /api/cron/pipeline` runs scheduled results processing followed by AI analysis, continuing to step 2 even if step 1 fails.
6. `vercel.json` correctly defines hourly cron schedule at `:15` past the hour (`15 * * * *`).
7. `npm run typecheck` and `npm run lint` pass without errors.

## Checks to Run

```bash
npm run typecheck
npm run lint
```

## Manual Test Steps

1. Start Next.js dev server: `npm run dev`
2. Sync schedules:
```bash
curl -X POST http://localhost:3000/api/oxylabs/schedules \
  -H "Content-Type: application/json" \
  -H "x-biaslens-admin-secret: dsaiojddsaoijiosa"
```
3. List created schedules:
```bash
curl -X GET http://localhost:3000/api/oxylabs/schedules
```
4. Process scheduled results:
```bash
curl -X POST http://localhost:3000/api/oxylabs/scheduled-results/process \
  -H "Content-Type: application/json" \
  -H "x-biaslens-admin-secret: dsaiojddsaoijiosa"
```
5. Test Cron pipeline route:
```bash
curl -X GET http://localhost:3000/api/cron/pipeline
```
6. Check server terminal logs for scrape and AI analysis pipeline outputs.
