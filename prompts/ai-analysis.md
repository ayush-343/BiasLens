# AI Article Analysis Pipeline (Gemini)

## Goal

Implement the complete AI article analysis pipeline (AGENTS.md §19) that processes scraped articles through Google Gemini to generate sentiment, political framing, bias percentages, loaded terms, framing notes, and a neutral summary — then saves the results to `article_analyses` in Supabase.

## Skills Read

- `.agents/skills/supabase/SKILL.md` — Supabase client usage, schema changes, RLS, service role
- `.agents/skills/ai-sdk/SKILL.md` — Vercel AI SDK, `generateObject`/`generateText`, Google provider, structured output

## Existing Code Inspected

- `AGENTS.md` — Full product spec, §19 AI analysis rules, §7 schema, §14-15 API/auth rules
- `supabase/schema.sql` — `article_analyses` table exists with correct columns
- `types/database.ts` — TypeScript types for all tables including `article_analyses`
- `lib/supabase/admin.ts` — Service-role Supabase admin client (server-only)
- `lib/api/auth.ts` — `validateAdminSecret()` helper for `x-biasly-admin-secret`
- `lib/scraping/pipeline.ts` — Existing scraping pipeline pattern (logging style, admin client, batch processing)
- `app/api/scrape/route.ts` — Existing POST route pattern with admin auth
- `lib/db/articles.ts` — Existing article query functions (uses `article_analyses` join)
- `package.json` — `ai`, `@ai-sdk/google`, and `zod` are NOT installed
- `.env` — `GEMINI_API_KEY` is already set (line 18)

## Decisions / Assumptions

1. **Vercel AI SDK with Google provider**: Use Vercel AI SDK + `@ai-sdk/google` provider. We'll use `generateObject` with Zod schema for structured output validation.
2. **Model**: `gemini-2.0-flash` — fast, cost-effective, and strong at structured output. Saved as `model_name` in `article_analyses`.
3. **Pending-analysis detection**: LEFT JOIN `articles` to `article_analyses` as required by §19. An article is pending when no `article_analyses` row exists.
4. **Batch processing**: Configurable via `ANALYSIS_BATCH_SIZE` env var (default 5). Pipeline loops until no pending articles remain.
5. **Bias score derivation**: Computed as `(right_percentage - left_percentage) / 100` per §19.
6. **Zod validation**: AI output validated with Zod before saving. Invalid output retries once, then marks as failed.
7. **`analyzed_at` timestamp**: Set on the `articles` row only AFTER the `article_analyses` row is successfully saved.
8. **No embedding yet**: §20 pgvector is a separate task, not included here.
9. **`GEMINI_API_KEY`**: Already present in `.env`. The Google provider will be configured to read it.

## Files to Change / Create

### New files
- `lib/analysis/analyzer.ts` — Core AI analysis module (prompt, Zod schema, AI call, validation, retry)
- `lib/analysis/pipeline.ts` — Analysis pipeline orchestrator (fetch pending articles, batch loop, save, log)
- `app/api/analyze/route.ts` — `POST /api/analyze` route handler

### Modified files
- `package.json` — Add `ai`, `@ai-sdk/google`, `zod` dependencies
- `.env` — `GEMINI_API_KEY` already present, no changes needed

### Not modified
- `supabase/schema.sql` — `article_analyses` table already exists with correct columns
- `types/database.ts` — Types already match the schema
- `lib/db/articles.ts` — Client-side queries are unrelated to server pipeline

## Implementation Requirements

### 1. `lib/analysis/analyzer.ts`
- Define a Zod schema for expected AI output:
  - `summary` (string)
  - `sentimentScore` (number -1 to 1)
  - `sentimentLabel` (enum: positive, neutral, negative)
  - `politicalFramingLabel` (enum: left, center, right, mixed, unclear)
  - `leftPercentage` (number 0-100)
  - `centerPercentage` (number 0-100)
  - `rightPercentage` (number 0-100)
  - `confidence` (number 0-1)
  - `framingNotes` (string)
  - `loadedTerms` (array of strings)
  - `disclaimer` (string)
- Validate percentages sum to 100
- Use `generateObject` from `ai` with the `google` provider (`@ai-sdk/google`) for structured output
- Configure the Google provider with `GEMINI_API_KEY` env var via `createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY })`
- Analysis prompt must:
  - Instruct the model to analyze the article text objectively
  - Output political framing as AI-estimated, not objective truth
  - Use article text evidence only, not source name
  - Produce a neutral summary
  - If evidence is weak, use `unclear` and low confidence
- Export an `analyzeArticle(title: string, rawText: string)` function
- On invalid output, retry once; if still invalid, return null

### 2. `lib/analysis/pipeline.ts`
- `getPendingArticles(limit?: number)`: LEFT JOIN `articles` to `article_analyses`, return articles where the join produces no analysis row
- `runAnalysisPipeline(options?)`: Main orchestrator
  - Fetch pending articles in batches (configurable batch size, default 5)
  - For each batch: call `analyzeArticle`, save to `article_analyses`, set `analyzed_at`
  - Continue until no pending articles remain (for full runs)
  - Support optional `articleIds` for targeted analysis
  - Support optional `limit` for total cap
  - Log neat console progress: batch start, per-article result, batch summary
  - Return final summary object with: analyzed count, skipped, failed, duration

### 3. `app/api/analyze/route.ts`
- `POST` only
- Require `x-biasly-admin-secret` header (§15)
- Accept optional body: `{ limit?: number, articleIds?: string[] }`
- Default: process ALL pending articles
- Return the pipeline summary in JSON response

## Security Requirements

- `GEMINI_API_KEY` must be server-only (no `NEXT_PUBLIC_` prefix)
- Admin secret validation before any processing
- Service-role Supabase client for database writes
- No AI calls from browser code

## Acceptance Criteria

1. `POST /api/analyze` with valid admin secret processes all pending articles
2. Each article gets a valid `article_analyses` row with all required fields
3. `analyzed_at` is set on the article only after analysis is saved
4. Invalid AI output is retried once, then failed gracefully
5. Bias score is correctly derived as `(right_percentage - left_percentage) / 100`
6. Percentages always sum to 100
7. Console logging shows clear progress during the run
8. Final summary includes analyzed/skipped/failed counts and duration
9. Missing admin secret returns 401
10. TypeScript compilation passes (`tsc --noEmit`)

## Checks to Run

```bash
# Add typecheck script if missing, then run
npx tsc --noEmit
npm run lint
```

## Manual Test Steps

1. `GEMINI_API_KEY` is already in `.env` — no action needed
2. Restart the dev server: `npm run dev`
3. Trigger analysis:
```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -H "x-biasly-admin-secret: dsaiojddsaoijiosa" \
  -d '{}'
```
4. Watch the terminal running `npm run dev` for analysis progress logs
5. Verify response JSON contains summary with analyzed/failed/duration
6. Test with a limit:
```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -H "x-biasly-admin-secret: dsaiojddsaoijiosa" \
  -d '{"limit": 3}'
```
7. Verify analyzed articles appear on the homepage (they should now have `analyzed_at` set)
8. Verify 401 with no/wrong secret:
```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{}'
```
