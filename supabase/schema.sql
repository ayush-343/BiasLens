-- Supabase Core Schema DDL for BiasLens (Skew News) according to AGENTS.md §7

-- 1. Sources table
CREATE TABLE IF NOT EXISTS public.sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    listing_url TEXT UNIQUE NOT NULL,
    parser_strategy TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    logo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Articles table
CREATE TABLE IF NOT EXISTS public.articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id UUID REFERENCES public.sources(id) ON DELETE CASCADE,
    url TEXT UNIQUE NOT NULL,
    canonical_url TEXT,
    title TEXT NOT NULL,
    image_url TEXT NOT NULL,
    published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    raw_text TEXT NOT NULL,
    scraped_at TIMESTAMPTZ DEFAULT now(),
    analyzed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Article Analyses table
CREATE TABLE IF NOT EXISTS public.article_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    article_id UUID UNIQUE REFERENCES public.articles(id) ON DELETE CASCADE,
    summary TEXT NOT NULL,
    sentiment_score NUMERIC NOT NULL DEFAULT 0,
    sentiment_label TEXT NOT NULL DEFAULT 'neutral',
    bias_score NUMERIC NOT NULL DEFAULT 0,
    bias_label TEXT NOT NULL DEFAULT 'center',
    left_percentage INT NOT NULL DEFAULT 33,
    center_percentage INT NOT NULL DEFAULT 34,
    right_percentage INT NOT NULL DEFAULT 33,
    confidence NUMERIC NOT NULL DEFAULT 0.8,
    framing_notes TEXT,
    loaded_terms TEXT[] DEFAULT '{}',
    disclaimer TEXT,
    model_name TEXT DEFAULT 'gpt-4o-mini',
    embedding vector(1536),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for vector similarity search
CREATE INDEX IF NOT EXISTS article_analyses_embedding_idx ON public.article_analyses USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);


-- 4. Logs table
CREATE TABLE IF NOT EXISTS public.logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level TEXT NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Oxylabs Schedules table
CREATE TABLE IF NOT EXISTS public.oxylabs_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id UUID REFERENCES public.sources(id) ON DELETE CASCADE,
    schedule_id TEXT NOT NULL,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Oxylabs Schedule Runs table
CREATE TABLE IF NOT EXISTS public.oxylabs_schedule_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_id TEXT NOT NULL,
    status TEXT NOT NULL,
    job_id TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Newsletter Subscribers table
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    subscribed_at TIMESTAMPTZ DEFAULT now()
);

-- 8. Bookmarks table
CREATE TABLE IF NOT EXISTS public.bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, article_id)
);

-- Enable RLS
ALTER TABLE public.sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.oxylabs_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.oxylabs_schedule_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Public read sources" ON public.sources;
CREATE POLICY "Public read sources" ON public.sources FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read articles" ON public.articles;
CREATE POLICY "Public read articles" ON public.articles FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read article_analyses" ON public.article_analyses;
CREATE POLICY "Public read article_analyses" ON public.article_analyses FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public insert subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Public insert subscribers" ON public.newsletter_subscribers FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Public manage bookmarks" ON public.bookmarks;
CREATE POLICY "Public manage bookmarks" ON public.bookmarks FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
