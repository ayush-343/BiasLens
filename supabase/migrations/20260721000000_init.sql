-- Migration: Initial Schema for Skew News (articles, sources, related_stories, newsletter_subscribers, bookmarks)

-- 1. Articles
CREATE TABLE IF NOT EXISTS public.articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,
    region TEXT,
    title TEXT NOT NULL,
    author TEXT,
    date TEXT,
    read_time TEXT,
    image_url TEXT NOT NULL,
    image_caption TEXT,
    image_credit TEXT,
    bias_left INT NOT NULL DEFAULT 0,
    bias_center INT NOT NULL DEFAULT 0,
    bias_right INT NOT NULL DEFAULT 0,
    source_count INT NOT NULL DEFAULT 0,
    body TEXT[] NOT NULL DEFAULT '{}',
    ai_summary TEXT[] DEFAULT '{}',
    is_top_news BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Sources
CREATE TABLE IF NOT EXISTS public.sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    bias TEXT NOT NULL CHECK (bias IN ('Left', 'Center', 'Right')),
    url TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Related Stories
CREATE TABLE IF NOT EXISTS public.related_stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
    slug TEXT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    region TEXT,
    date TEXT,
    read_time TEXT,
    image_url TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Newsletter Subscribers
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    subscribed_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Bookmarks
CREATE TABLE IF NOT EXISTS public.bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, article_id)
);

-- Row Level Security (RLS)
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.related_stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

-- Security Policies
DROP POLICY IF EXISTS "Allow public read access to articles" ON public.articles;
CREATE POLICY "Allow public read access to articles" ON public.articles
    FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow public read access to sources" ON public.sources;
CREATE POLICY "Allow public read access to sources" ON public.sources
    FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow public read access to related stories" ON public.related_stories;
CREATE POLICY "Allow public read access to related stories" ON public.related_stories
    FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow public insert to newsletter_subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Allow public insert to newsletter_subscribers" ON public.newsletter_subscribers
    FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read for newsletter_subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Allow public read for newsletter_subscribers" ON public.newsletter_subscribers
    FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow users to manage bookmarks" ON public.bookmarks;
CREATE POLICY "Allow users to manage bookmarks" ON public.bookmarks
    FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
