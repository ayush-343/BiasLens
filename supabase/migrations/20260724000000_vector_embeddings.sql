-- Migration: Add pgvector support, embedding column to article_analyses, vector index, and match_related_articles RPC

-- 1. Enable vector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Add embedding column (1536-dimensional float vector for OpenAI text-embedding-3-small)
ALTER TABLE public.article_analyses 
ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- 3. Create IVFFlat cosine index for vector similarity search
CREATE INDEX IF NOT EXISTS article_analyses_embedding_idx 
ON public.article_analyses 
USING ivfflat (embedding vector_cosine_ops) 
WITH (lists = 100);

-- 4. RPC function to find related articles using cosine similarity search
CREATE OR REPLACE FUNCTION match_related_articles(
  target_article_id UUID,
  match_count INT DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  image_url TEXT,
  published_at TIMESTAMPTZ,
  raw_text TEXT,
  source_name TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  target_embedding vector(1536);
BEGIN
  -- Fetch target article embedding
  SELECT aa.embedding INTO target_embedding
  FROM public.article_analyses aa
  WHERE aa.article_id = target_article_id;

  IF target_embedding IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.title,
    a.image_url,
    a.published_at,
    a.raw_text,
    COALESCE(s.name, 'News Source') AS source_name,
    (1 - (aa.embedding <=> target_embedding))::FLOAT AS similarity
  FROM public.article_analyses aa
  JOIN public.articles a ON a.id = aa.article_id
  LEFT JOIN public.sources s ON s.id = a.source_id
  WHERE aa.article_id <> target_article_id
    AND aa.embedding IS NOT NULL
    AND a.analyzed_at IS NOT NULL
  ORDER BY aa.embedding <=> target_embedding ASC
  LIMIT match_count;
END;
$$;
