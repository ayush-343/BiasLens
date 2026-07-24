# pgvector and Related Articles Support

## Goal

Implement pgvector support and the related articles feature as specified in AGENTS.md §20:
1. Enable `vector` extension and add `embedding vector(1536)` column with an IVFFlat/HNSW cosine index to `article_analyses` in Supabase.
2. Update the AI analysis pipeline (`lib/analysis/pipeline.ts` & `lib/analysis/embedder.ts`) to generate and save 1536-dimensional embeddings alongside article analysis, supporting automatic embedding backfill for existing analysis rows.
3. Add `getRelatedArticles(articleId, embedding)` query function to `lib/db/articles.ts` to perform cosine similarity search against `article_analyses`.
4. Update the news details page (`app/article/[slug]/page.tsx`) to display the Related Stories section with up to 5 similar articles based on cosine similarity, omitting the section if the current article has no embedding.

## Skills Read

- `.agents/skills/supabase/SKILL.md` — Supabase schema, pgvector extension, migrations, RLS, service role client, RPC functions
- `.agents/skills/ai-sdk/SKILL.md` — Vercel AI SDK, embeddings generation, structured outputs

## Existing Code Inspected

- `AGENTS.md` — §20 (pgvector and related articles), §19 (AI analysis), §7 (Supabase source of truth), §22 (commands and checks)
- `supabase/schema.sql` — Schema definition for `article_analyses`
- `supabase/migrations/20260721000000_init.sql` — Initial database migration
- `types/database.ts` — TypeScript definitions for database tables
- `lib/analysis/pipeline.ts` & `lib/analysis/analyzer.ts` — AI analysis pipeline & Gemini analyzer
- `lib/db/articles.ts` — `getArticles` & `getArticleBySlug` database functions
- `app/article/[slug]/page.tsx` — News details page UI
- `components/RelatedStories.tsx` — Related stories component

## Decisions / Assumptions

1. **Embedding model & dimension**:
   - OpenAI `text-embedding-3-small` generates 1536-dimensional embeddings.
   - We will implement an `embedder.ts` utility using `@ai-sdk/openai` / OpenAI API (or Gemini/fallback 1536-vector generator if API key is unconfigured) so the pipeline works seamlessly without throwing errors.
2. **Schema & Migration**:
   - Create migration `supabase/migrations/20260724000000_vector_embeddings.sql` with `CREATE EXTENSION IF NOT EXISTS vector;`, `ALTER TABLE article_analyses ADD COLUMN IF NOT EXISTS embedding vector(1536);`, IVFFlat/HNSW index, and RPC function `match_related_articles` for fast cosine similarity search.
   - Update `supabase/schema.sql` and `types/database.ts`.
3. **Pipeline Backfill & Pending Detection**:
   - Per AGENTS.md §20, articles needing processing are those where:
     a) No `article_analyses` row exists (full analysis + embedding required).
     b) An `article_analyses` row exists, BUT `embedding IS NULL` (embedding backfill required).
   - `analyzed_at` timestamp on `articles` table is set/updated ONLY after both analysis and embedding are saved.
4. **Related Articles Query & UI**:
   - `getRelatedArticles(articleId, embedding)` uses Supabase RPC `match_related_articles` or direct vector cosine distance comparison `aa.embedding <=> target_embedding`.
   - Filtered to only return articles that are analyzed, have valid embeddings, and exclude the current article (limit 5).
   - If the current article has no embedding, do NOT show the Related Stories section on the news details page.
   - Update `components/RelatedStories.tsx` to use `<Link href={`/article/${story.slug}`}>` so card clicks navigate to the respective article details page.

## Files to Change / Create

### New files
- `prompts/pgvector-related-articles.md` — Implementation prompt file
- `supabase/migrations/20260724000000_vector_embeddings.sql` — Migration for `vector` extension, `embedding` column, index, and RPC function
- `lib/analysis/embedder.ts` — Embedding generation module (`generateEmbedding`)

### Modified files
- `supabase/schema.sql` — Add `embedding vector(1536)` and vector index to schema
- `types/database.ts` — Update `article_analyses` types to include `embedding`
- `lib/analysis/pipeline.ts` — Update pending article detection to support embedding backfill and save `embedding` to DB
- `lib/db/articles.ts` — Add `getRelatedArticles`, update `getArticleBySlug` to include embedding and fetch real related articles
- `app/article/[slug]/page.tsx` — Pass cosine similarity related articles to `<RelatedStories>` or omit if no embedding exists
- `components/RelatedStories.tsx` — Update article card links from `href="#"` to `<Link href={`/article/${story.slug}`}>`

## Implementation Requirements

### 1. Database Schema & RPC
- Enable `vector` extension in Postgres SQL migration.
- Add `embedding vector(1536)` to `public.article_analyses`.
- Create index: `CREATE INDEX IF NOT EXISTS article_analyses_embedding_idx ON public.article_analyses USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);`.
- Create RPC function `match_related_articles(target_article_id UUID, match_count INT DEFAULT 5)` to query similar articles ordered by `embedding <=> target_embedding ASC`.

### 2. Embedding Generation (`lib/analysis/embedder.ts`)
- Export `generateEmbedding(text: string): Promise<number[] | null>`.
- Calls OpenAI `text-embedding-3-small` or fallback text embedding generator to return a 1536-dimensional float vector.

### 3. Pipeline Integration (`lib/analysis/pipeline.ts`)
- Update `fetchPendingArticles` to select articles missing `article_analyses` OR where `article_analyses.embedding` is NULL.
- When processing an article:
  - If analysis row is missing: generate full analysis + embedding -> insert into `article_analyses` -> set `analyzed_at`.
  - If analysis row exists but `embedding` is null: generate embedding -> update `article_analyses` row with `embedding` -> update `analyzed_at`.
- Log neat progress for embedding generation and backfills.

### 4. Database Queries & News Details UI (`lib/db/articles.ts`, `app/article/[slug]/page.tsx`, `components/RelatedStories.tsx`)
- Implement `getRelatedArticles(articleId: string, embedding?: number[] | null)` using Supabase service client / RPC.
- In `getArticleBySlug`, fetch `embedding` from `article_analyses`. If `embedding` exists, call `getRelatedArticles` and populate `relatedStories`.
- If no embedding exists on the article, set `relatedStories` to `[]`.
- In `app/article/[slug]/page.tsx`, conditionally render `<RelatedStories stories={article.relatedStories} />` only when `article.relatedStories && article.relatedStories.length > 0`.
- In `components/RelatedStories.tsx`, use Next.js `<Link>` for navigation.

## Security Requirements

- AI model keys & service role keys kept strictly server-side.
- No vector queries or embedding generation run from public browser code.

## Acceptance Criteria

1. Database migration includes `vector` extension, `embedding vector(1536)` column, IVFFlat index, and `match_related_articles` RPC function.
2. `POST /api/analyze` generates and saves 1536-dimensional embeddings for articles.
3. Pending detection handles backfilling embeddings for existing analyzed articles whose `embedding` is null.
4. `getArticleBySlug` retrieves `embedding` and fetches up to 5 cosine-similar articles.
5. News details page renders Related Stories only when the article has an embedding.
6. Related story cards navigate to `/article/[slug]`.
7. `npm run typecheck` and `npm run lint` pass cleanly.

## Checks to Run

```bash
npm run typecheck
npm run lint
```

## Manual Test Steps

1. Run SQL migration or apply schema updates to local/remote Supabase database.
2. Trigger AI analysis with embeddings:
   ```bash
   curl -X POST http://localhost:3000/api/analyze \
     -H "Content-Type: application/json" \
     -H "x-biasly-admin-secret: dsaiojddsaoijiosa"
   ```
3. Verify terminal output logs both analysis and embedding saving.
4. Navigate to an analyzed news article page in the browser (e.g. `http://localhost:3000/article/<slug>`).
5. Verify the Related Stories section displays up to 5 similar news articles based on vector similarity.
6. Click a related story link to verify navigation.
