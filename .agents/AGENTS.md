# Project Memory – Supabase Data-Layer Conventions

These rules apply whenever reading from, writing to, or querying the Supabase database in this project.

---

## 1. Client helpers

| Helper | Location | Purpose |
|---|---|---|
| Browser client | `lib/supabase/client.ts` | `createBrowserClient<Database>` – used in client components & `lib/db/` query functions |
| SSR server client | `lib/supabase/server.ts` | `createServerClient<Database>` – used in Server Components / Route Handlers that need cookie context |
| Service-role admin | _Not yet created_ | Should use `createClient(url, SERVICE_ROLE_KEY)` from `@supabase/supabase-js` directly – no cookie layer needed |

### Env var fallbacks

Both clients fall back through `NEXT_PUBLIC_SUPABASE_URL` → `NEXT_PUBLIC_SUPERBASE_URL` → hardcoded URL. The same pattern applies for anon key. Keep this fallback chain whenever touching client creation.

---

## 2. Pipeline writes use service-role key only

All data mutations from the scraping / analysis pipeline must use the **service-role key** (`SUPABASE_SERVICE_ROLE_KEY`), never the anon key.  This bypasses RLS and is required because RLS policies do not grant INSERT/UPDATE to `anon`.

Service-role key must **never** appear in:
- `NEXT_PUBLIC_*` env vars
- Any file imported by a client component
- Any browser-reachable bundle

---

## 3. RLS is ON with read-only public policies

Every table has `ENABLE ROW LEVEL SECURITY`.  
Policies grant **read-only** access to `anon` and `authenticated` roles on:
- `sources`
- `articles`
- `article_analyses`

Special-case policies:
- `newsletter_subscribers` – public INSERT (anon/authenticated)
- `bookmarks` – public ALL (anon/authenticated)

**No policies exist for INSERT/UPDATE/DELETE on `articles`, `sources`, `article_analyses`, `logs`, `oxylabs_*`.**  
Pipeline code must therefore use the service-role client to write.

---

## 4. IDs are UUID (text representation)

All primary keys are `UUID DEFAULT gen_random_uuid()`. In TypeScript, treat them as `string` (never `number`).

When passing IDs across API boundaries (URL params, JSON bodies, Supabase `.eq()` filters), keep them as strings.

---

## 5. Schema column naming

Database columns use **snake_case** (`published_at`, `image_url`, `bias_label`, `left_percentage`).  
TypeScript interfaces in `lib/db/articles.ts` use **camelCase** (`publishedAt`, `imageUrl`, `biasLabel`, `biasLeft`).

The mapping happens inside `getArticles()` and `getArticleBySlug()`.

Column reference: `supabase/schema.sql` is the canonical DDL.  
Type reference: `types/database.ts` is the generated Supabase types file.

---

## 6. Joined-table filter gotcha

Do **not** use `.eq('foreignTable.column', value)` in supabase-js.  
It generates broken PostgREST SQL.  
Instead: fetch with `.select(... foreignTable ( cols ) ...)`, then filter in JS.

---

## 7. Query pattern – articles feed

```ts
supabase
  .from("articles")
  .select(`id, url, title, image_url, published_at, analyzed_at,
           sources ( name ),
           article_analyses ( bias_left, bias_center, bias_right, bias_label )`)
  .not("analyzed_at", "is", null)
  .order("published_at", { ascending: false });
```

Only articles with `analyzed_at IS NOT NULL` appear in the feed.

---

## 8. Query pattern – article detail

Fetches all articles with full analysis join, then matches by UUID **or** slugified title in JS (see `getArticleBySlug`).

---

## 9. Newsletter subscribe – client-side insert

Uses the browser (anon) client because the RLS policy allows public INSERT on `newsletter_subscribers`. Duplicate emails return Postgres error code `23505`, which is treated as a success ("already subscribed").

---

## 10. Seed data

- `supabase/schema.sql` – DDL only (CREATE TABLE, RLS, policies)
- `supabase/seed.sql` – INSERT for the 5 default sources (Reuters, NPR, Fox News, BBC, The Guardian)

Run both via Supabase Dashboard → SQL Editor.

---

_Last updated: 2026-07-23_
