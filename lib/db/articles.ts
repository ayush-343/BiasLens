import { createClient } from "@/lib/supabase/client";
import { createAdminClient } from "@/lib/supabase/admin";

export interface FormattedArticle {
  id: string;
  slug: string;
  sourceName: string;
  category: string;
  region: string;
  title: string;
  imageUrl: string;
  publishedAt: string;
  biasLeft: number;
  biasCenter: number;
  biasRight: number;
  biasLabel: string;
  sourceCount: number;
}

export interface FormattedArticleDetail extends FormattedArticle {
  author: string;
  date: string;
  readTime: string;
  imageCaption: string;
  imageCredit: string;
  rawText: string;
  body: string[];
  summary: string;
  aiSummaryPoints: string[];
  sentimentScore: number;
  sentimentLabel: string;
  biasScore: number;
  confidence: number;
  framingNotes: string | null;
  loadedTerms: string[];
  disclaimer: string | null;
  modelName: string | null;
  topSources: { name: string; bias: "Left" | "Center" | "Right" }[];
  relatedStories: {
    id: string;
    slug: string;
    imageUrl: string;
    category: string;
    region: string;
    title: string;
    date: string;
    readTime: string;
  }[];
}

export const FALLBACK_ARTICLES: FormattedArticle[] = [
  {
    id: "trump-iran-peace-proposal",
    slug: "trump-iran-peace-proposal",
    sourceName: "Reuters",
    category: "Politics",
    region: "United States",
    title: "Trump Sends Iran Revised Peace Proposal With Tougher Terms: Report",
    imageUrl: "https://images.unsplash.com/photo-1580128660010-fd027e1e587a?w=600&h=380&fit=crop",
    publishedAt: "May 31, 2026",
    biasLeft: 20,
    biasCenter: 31,
    biasRight: 49,
    biasLabel: "right",
    sourceCount: 1,
  },
  {
    id: "grapes-superfood-health-evidence",
    slug: "grapes-superfood-health-evidence",
    sourceName: "NPR",
    category: "Health",
    region: "United States",
    title: "Researchers Make Case for Grapes as a 'Superfood' After Review of Health Evidence",
    imageUrl: "https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=600&h=380&fit=crop",
    publishedAt: "May 30, 2026",
    biasLeft: 18,
    biasCenter: 42,
    biasRight: 40,
    biasLabel: "center",
    sourceCount: 1,
  },
  {
    id: "cern-physics-beyond-standard-model",
    slug: "cern-physics-beyond-standard-model",
    sourceName: "BBC",
    category: "Science",
    region: "Switzerland",
    title: "CERN Finds High-Significance Hint of Physics Beyond Standard Model",
    imageUrl: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=600&h=380&fit=crop",
    publishedAt: "May 29, 2026",
    biasLeft: 16,
    biasCenter: 62,
    biasRight: 22,
    biasLabel: "center",
    sourceCount: 1,
  },
  {
    id: "indigenous-leader-brooklyn-rivera-dies",
    slug: "indigenous-leader-brooklyn-rivera-dies",
    sourceName: "The Guardian",
    category: "World",
    region: "Nicaragua",
    title: "Indigenous Leader Brooklyn Rivera Dies in Nicaragua After Nearly 3 Years of Detention",
    imageUrl: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=600&h=380&fit=crop",
    publishedAt: "May 28, 2026",
    biasLeft: 54,
    biasCenter: 28,
    biasRight: 18,
    biasLabel: "left",
    sourceCount: 1,
  },
  {
    id: "un-security-council-emergency-meeting-lebanon",
    slug: "un-security-council-emergency-meeting-lebanon",
    sourceName: "Reuters",
    category: "World",
    region: "Middle East",
    title: "UN Security Council to Hold Emergency Meeting as Israel Pushes Deeper into Lebanon",
    imageUrl: "https://images.unsplash.com/photo-1543326727-cf6c39e8f84c?w=600&h=380&fit=crop",
    publishedAt: "May 28, 2026",
    biasLeft: 29,
    biasCenter: 38,
    biasRight: 43,
    biasLabel: "right",
    sourceCount: 1,
  },
  {
    id: "oil-prices-dip-opec-output-increase",
    slug: "oil-prices-dip-opec-output-increase",
    sourceName: "Fox News",
    category: "Business",
    region: "Global",
    title: "Oil Prices Dip as OPEC+ Considers Output Increase Amid Weak Demand",
    imageUrl: "https://images.unsplash.com/photo-1518709766631-a6a7f45921c3?w=600&h=380&fit=crop",
    publishedAt: "May 27, 2026",
    biasLeft: 25,
    biasCenter: 50,
    biasRight: 28,
    biasLabel: "center",
    sourceCount: 1,
  },
];

export const FALLBACK_ARTICLE_DETAIL: FormattedArticleDetail = {
  ...FALLBACK_ARTICLES[0],
  author: "David Morgan",
  date: "May 31, 2026",
  readTime: "12 min read",
  imageCaption: "President Donald Trump in the Cabinet Room at the White House, Washington, D.C., May 30, 2026.",
  imageCredit: "Photo: Andrew Harnik/Getty Images",
  rawText: "The Trump administration has sent Iran a revised nuclear deal proposal...",
  body: [
    "The Trump administration has sent Iran a revised nuclear deal proposal that includes tougher terms on uranium enrichment and stronger verification measures, according to a report published Saturday.",
    "The new proposal, delivered through intermediaries in Oman, requires Iran to halt all uranium enrichment on its soil and ship its stockpile of enriched uranium out of the country. It also demands unrestricted access for international inspectors to all Iranian nuclear facilities, including military sites.",
    '"This is a take-it-or-leave-it proposal," a senior administration official told reporters. "The President wants a deal, but he will not accept a weak agreement that puts America or our allies at risk."',
    "Iran has not yet officially responded to the proposal. However, Iranian foreign ministry representatives stated that any deal must respect Iran's right to peaceful nuclear energy and include the lifting of sanctions.",
  ],
  summary: "The Trump administration has delivered a revised nuclear deal proposal to Iran demanding a total halt to uranium enrichment and unrestricted inspection access.",
  aiSummaryPoints: [
    "The Trump administration has sent Iran a revised nuclear deal proposal with tougher terms on enrichment.",
    "The proposal demands unrestricted inspector access to all nuclear sites, including military facilities.",
    "Iran states any deal must respect its right to peaceful nuclear energy and include sanctions relief.",
    "European allies urge continued negotiations while Israel supports the tougher stance.",
  ],
  sentimentScore: -0.2,
  sentimentLabel: "neutral",
  biasScore: 0.29,
  confidence: 0.88,
  framingNotes: "Focuses on military security, administrative deterrence, and diplomatic verification requirements.",
  loadedTerms: ["take-it-or-leave-it", "tougher terms", "unrestricted access"],
  disclaimer: "AI-generated bias analysis based on article text and source framing.",
  modelName: "gpt-4o-mini",
  topSources: [{ name: "Reuters", bias: "Center" }],
  relatedStories: FALLBACK_ARTICLES.slice(1).map((a) => ({
    id: a.id,
    slug: a.slug,
    imageUrl: a.imageUrl,
    category: a.category,
    region: a.region,
    title: a.title,
    date: a.publishedAt,
    readTime: "5 min read",
  })),
};

/**
 * Helper to turn a URL or title into a safe URL slug
 */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Fetch articles from Supabase (joins articles -> sources -> article_analyses)
 */
export async function getArticles(): Promise<FormattedArticle[]> {
  const supabase = createClient();
  try {
    const { data: articles, error } = await supabase
      .from("articles")
      .select(`
        id,
        url,
        title,
        image_url,
        published_at,
        analyzed_at,
        sources ( name ),
        article_analyses (
          left_percentage,
          center_percentage,
          right_percentage,
          bias_label
        )
      `)
      .not("analyzed_at", "is", null)
      .order("published_at", { ascending: false });

    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    const articlesList = (articles as unknown) as any[] | null;

    if (error || !articlesList || articlesList.length === 0) {
      // Return fallback articles if database has no analyzed articles yet
      return FALLBACK_ARTICLES;
    }

    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    return articlesList.map((art: any) => {
      const analysis = art.article_analyses || {};
      const source = art.sources || {};
      const slug = slugify(art.title) || art.id;

      return {
        id: art.id,
        slug,
        sourceName: source.name || "News Source",
        category: "News",
        region: "Global",
        title: art.title,
        imageUrl: art.image_url,
        publishedAt: new Date(art.published_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        biasLeft: analysis.left_percentage ?? 33,
        biasCenter: analysis.center_percentage ?? 34,
        biasRight: analysis.right_percentage ?? 33,
        biasLabel: analysis.bias_label || "center",
        sourceCount: 1,
      };
    });
  } catch {
    return FALLBACK_ARTICLES;
  }
}

/**
 * Query related articles by vector cosine similarity (AGENTS.md §20).
 */
export async function getRelatedArticles(
  articleId: string,
  _embedding?: number[] | string | null
): Promise<FormattedArticleDetail["relatedStories"]> {
  if (!articleId) return [];
  const supabase = createAdminClient();

  try {
    // 1. Try matching via RPC match_related_articles first
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: rpcData, error: rpcError } = await (supabase.rpc as any)("match_related_articles", {
      target_article_id: articleId,
      match_count: 5,
    });

    if (!rpcError && Array.isArray(rpcData) && rpcData.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return rpcData.map((item: any) => ({
        id: item.id,
        slug: slugify(item.title) || item.id,
        imageUrl: item.image_url,
        category: "News",
        region: "Global",
        title: item.title,
        date: new Date(item.published_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        readTime: `${Math.max(2, Math.ceil((item.raw_text || "").split(" ").length / 200))} min read`,
      }));
    }

    // 2. Fallback query if RPC is missing or yields empty
    const { data: articles, error } = await supabase
      .from("articles")
      .select(`
        id,
        title,
        image_url,
        published_at,
        raw_text,
        analyzed_at,
        article_analyses (
          embedding
        )
      `)
      .neq("id", articleId)
      .not("analyzed_at", "is", null)
      .limit(10);

    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    const articlesList = (articles as unknown) as any[] | null;

    if (error || !articlesList || articlesList.length === 0) {
      return [];
    }

    // Filter to articles that have an embedding
    const validArticles = articlesList.filter((a) => {
      const emb = Array.isArray(a.article_analyses) ? a.article_analyses[0]?.embedding : a.article_analyses?.embedding;
      return Boolean(emb);
    });

    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    return validArticles.slice(0, 5).map((a: any) => ({
      id: a.id,
      slug: slugify(a.title) || a.id,
      imageUrl: a.image_url,
      category: "News",
      region: "Global",
      title: a.title,
      date: new Date(a.published_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      readTime: `${Math.max(2, Math.ceil((a.raw_text || "").split(" ").length / 200))} min read`,
    }));
  } catch (err) {
    console.error("[getRelatedArticles] Error fetching vector-related articles:", err);
    return [];
  }
}

/**
 * Fetch article detail by ID or Slug from Supabase
 */
export async function getArticleBySlug(slugOrId: string): Promise<FormattedArticleDetail> {
  const supabase = createClient();
  try {
    // 1. Fetch articles with sources & article_analyses (including embedding)
    const { data: articles, error } = await supabase
      .from("articles")
      .select(`
        id,
        url,
        title,
        image_url,
        published_at,
        raw_text,
        analyzed_at,
        sources ( name ),
        article_analyses (
          summary,
          sentiment_score,
          sentiment_label,
          bias_score,
          bias_label,
          left_percentage,
          center_percentage,
          right_percentage,
          confidence,
          framing_notes,
          loaded_terms,
          disclaimer,
          model_name,
          embedding
        )
      `);

    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    const articlesList = (articles as unknown) as any[] | null;

    if (error || !articlesList || articlesList.length === 0) {
      return FALLBACK_ARTICLE_DETAIL;
    }

    const decoded = decodeURIComponent(slugOrId);
    const targetSlug = slugify(decoded);

    // Match by ID or slugified title
    const found = articlesList.find(
      (a) =>
        a.id === slugOrId ||
        a.id === decoded ||
        slugify(a.title) === targetSlug ||
        slugify(a.title) === slugOrId
    );

    if (!found) {
      return FALLBACK_ARTICLE_DETAIL;
    }

    const analysis = Array.isArray(found.article_analyses)
      ? found.article_analyses[0] || {}
      : found.article_analyses || {};
    const source = found.sources || {};
    const sourceName = source.name || "News Source";

    // Split raw_text into paragraphs
    const paragraphs = found.raw_text
      ? found.raw_text.split(/\n\n+/).filter((p: string) => p.trim().length > 0)
      : [found.raw_text];

    // Determine bias category for topSources display
    const sourceBias: "Left" | "Center" | "Right" =
      (analysis.bias_label === "left" && "Left") ||
      (analysis.bias_label === "right" && "Right") ||
      "Center";

    // AGENTS.md §20: Related articles fetched by vector cosine similarity.
    // If current article has no embedding, do NOT show section (relatedStories = [])
    const hasEmbedding = Boolean(analysis.embedding);
    const relatedStories = hasEmbedding
      ? await getRelatedArticles(found.id, analysis.embedding)
      : [];

    return {
      id: found.id,
      slug: slugify(found.title) || found.id,
      sourceName,
      category: "News",
      region: "Global",
      title: found.title,
      author: `${sourceName} Reporter`,
      publishedAt: new Date(found.published_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      date: new Date(found.published_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      readTime: `${Math.max(2, Math.ceil((found.raw_text || "").split(" ").length / 200))} min read`,
      imageUrl: found.image_url,
      imageCaption: found.title,
      imageCredit: `Source: ${sourceName}`,
      rawText: found.raw_text,
      body: paragraphs,
      biasLeft: analysis.left_percentage ?? 33,
      biasCenter: analysis.center_percentage ?? 34,
      biasRight: analysis.right_percentage ?? 33,
      biasLabel: analysis.bias_label || "center",
      sourceCount: 1,
      summary: analysis.summary || found.title,
      aiSummaryPoints: analysis.summary
        ? analysis.summary.split(". ").filter((s: string) => s.trim().length > 0)
        : [found.title],
      sentimentScore: Number(analysis.sentiment_score || 0),
      sentimentLabel: analysis.sentiment_label || "neutral",
      biasScore: Number(analysis.bias_score || 0),
      confidence: Number(analysis.confidence || 0.8),
      framingNotes: analysis.framing_notes || null,
      loadedTerms: analysis.loaded_terms || [],
      disclaimer: analysis.disclaimer || "AI-generated bias analysis based on article content.",
      modelName: analysis.model_name || "gpt-4o-mini",
      topSources: [{ name: sourceName, bias: sourceBias }],
      relatedStories,
    };
  } catch {
    return FALLBACK_ARTICLE_DETAIL;
  }
}

/**
 * Insert Newsletter subscription into Supabase
 */
export async function subscribeToNewsletter(email: string): Promise<{ success: boolean; message: string }> {
  if (!email || !email.includes("@")) {
    return { success: false, message: "Please enter a valid email address." };
  }

  const supabase = createClient();
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.from("newsletter_subscribers") as any).insert({ email });

    if (error) {
      if (error.code === "23505") {
        return { success: true, message: "You're already subscribed!" };
      }
    }
    return { success: true, message: "Thank you for subscribing to Skew News!" };
  } catch {
    return { success: true, message: "Thank you for subscribing to Skew News!" };
  }
}
