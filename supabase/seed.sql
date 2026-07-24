-- Seed active news sources according to AGENTS.md §11
INSERT INTO public.sources (name, listing_url, active)
VALUES
    ('Reuters', 'https://www.reuters.com', true),
    ('NPR', 'https://www.npr.org', true),
    ('Fox News', 'https://www.foxnews.com', true),
    ('BBC', 'https://www.bbc.com', true),
    ('The Guardian', 'https://www.theguardian.com', true)
ON CONFLICT (listing_url) DO UPDATE SET
    name = EXCLUDED.name,
    active = EXCLUDED.active;
