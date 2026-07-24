/**
 * Article detail page scraping, validation, and cleanup.
 * Implements AGENTS.md §13 (article validation and cleanup).
 */

import * as cheerio from "cheerio";
import { scrapeUrl } from "./oxylabs";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ArticleDetail {
  url: string;
  canonicalUrl: string | null;
  title: string;
  imageUrl: string;
  publishedAt: string;
  rawText: string;
}

// ─── DOM selectors for content extraction ─────────────────────────────────────

const TITLE_SELECTORS = [
  'meta[property="og:title"]',
  'meta[name="twitter:title"]',
  "h1",
  '[class*="headline"] h1',
  '[class*="title"] h1',
  "article h1",
];

const IMAGE_SELECTORS = [
  'meta[property="og:image"]',
  'meta[name="twitter:image"]',
  "article img[src]",
  '[class*="hero"] img[src]',
  '[class*="lead"] img[src]',
  '[class*="featured"] img[src]',
  "main img[src]",
  "figure img[src]",
];

const DATE_SELECTORS = [
  'meta[property="article:published_time"]',
  'meta[name="pubdate"]',
  'meta[name="date"]',
  'meta[name="publish-date"]',
  'time[datetime]',
  '[class*="date"] time',
  '[class*="publish"] time',
  '[class*="timestamp"]',
  '[data-testid*="date"]',
  '[data-testid*="timestamp"]',
];

const ARTICLE_BODY_SELECTORS = [
  "article",
  '[class*="article-body"]',
  '[class*="story-body"]',
  '[class*="article__body"]',
  '[class*="ArticleBody"]',
  '[class*="post-content"]',
  '[class*="entry-content"]',
  '[itemprop="articleBody"]',
  "main",
  '[role="main"]',
];

// Elements to remove before text extraction
const ELEMENTS_TO_REMOVE = [
  "script",
  "style",
  "noscript",
  "iframe",
  "svg",
  "nav",
  "header",
  "footer",
  '[class*="newsletter"]',
  '[class*="subscribe"]',
  '[class*="subscription"]',
  '[class*="related"]',
  '[class*="recommended"]',
  '[class*="most-viewed"]',
  '[class*="most-read"]',
  '[class*="trending"]',
  '[class*="load-more"]',
  '[class*="social"]',
  '[class*="share"]',
  '[class*="ad-"]',
  '[class*="advert"]',
  '[class*="promo"]',
  '[class*="sidebar"]',
  '[class*="widget"]',
  '[class*="comment"]',
  '[class*="bio"]',
  '[class*="author-card"]',
  '[id*="comment"]',
  '[aria-label="advertisement"]',
  '[data-ad]',
  "aside",
  "figcaption",
];

// ─── Extraction helpers ───────────────────────────────────────────────────────

function extractTitle($: cheerio.CheerioAPI): string | null {
  for (const selector of TITLE_SELECTORS) {
    const el = $(selector).first();
    if (el.length) {
      const content = el.attr("content") || el.text();
      const cleaned = content?.trim();
      if (cleaned && cleaned.length > 5) return cleaned;
    }
  }
  return null;
}

function extractImage(
  $: cheerio.CheerioAPI,
  baseUrl: string
): string | null {
  for (const selector of IMAGE_SELECTORS) {
    const el = $(selector).first();
    if (el.length) {
      const src = el.attr("content") || el.attr("src");
      if (src) {
        try {
          return new URL(src, baseUrl).href;
        } catch {
          continue;
        }
      }
    }
  }
  return null;
}

function extractPublishedDate($: cheerio.CheerioAPI): string | null {
  for (const selector of DATE_SELECTORS) {
    const el = $(selector).first();
    if (el.length) {
      const dateStr =
        el.attr("content") || el.attr("datetime") || el.text().trim();
      if (dateStr) {
        const parsed = new Date(dateStr);
        if (!isNaN(parsed.getTime())) {
          return parsed.toISOString();
        }
      }
    }
  }
  return null;
}

function extractCanonicalUrl($: cheerio.CheerioAPI): string | null {
  const canonical = $('link[rel="canonical"]').attr("href");
  if (canonical) {
    try {
      return new URL(canonical, "https://example.com").href;
    } catch {
      return null;
    }
  }
  return null;
}

function extractBodyText($: cheerio.CheerioAPI): string {
  // Remove unwanted elements
  for (const selector of ELEMENTS_TO_REMOVE) {
    $(selector).remove();
  }

  // Try article body selectors in order
  for (const selector of ARTICLE_BODY_SELECTORS) {
    const el = $(selector).first();
    if (el.length) {
      const paragraphs: string[] = [];

      el.find("p").each((_, p) => {
        const text = $(p).text().trim();
        if (text.length > 20) {
          paragraphs.push(text);
        }
      });

      if (paragraphs.length >= 2) {
        return paragraphs.join("\n\n");
      }

      // If few <p> tags, try getting all text
      const fullText = el.text().trim();
      if (fullText.length > 200) {
        return cleanRawText(fullText);
      }
    }
  }

  // Fallback: collect all <p> tags from body
  const paragraphs: string[] = [];
  $("body p").each((_, p) => {
    const text = $(p).text().trim();
    if (text.length > 30) {
      paragraphs.push(text);
    }
  });

  return paragraphs.join("\n\n");
}

/**
 * Clean raw text by removing noise while preserving article content.
 * Implements §13 cleanup rules.
 */
export function cleanRawText(text: string): string {
  return (
    text
      // Remove inline JS errors and CSS class dumps
      .replace(/\{[^}]*:[^}]*\}/g, "")
      // Remove common noise patterns
      .replace(/\b(Advertisement|Sponsored|ADVERTISEMENT)\b/gi, "")
      .replace(/\b(Load More|Read More|Show More|See More)\b/gi, "")
      .replace(
        /\b(Share this|Share on|Tweet this|Pin this|Email this)\b/gi,
        ""
      )
      .replace(
        /\b(Subscribe|Sign up|Newsletter|Get our newsletter)\b/gi,
        ""
      )
      // Remove excessive whitespace
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim()
  );
}

// ─── Validation (§13) ─────────────────────────────────────────────────────────

const GENERIC_TITLE_PATTERNS = [
  /^home$/i,
  /^news$/i,
  /^breaking news$/i,
  /^latest$/i,
  /^(us|world|politics|business|tech|science|health|entertainment|sport|opinion)$/i,
  /^(category|section|topic|tag)/i,
  /^(about|contact|help|support)/i,
  /^(show|program|podcast|episode|series)/i,
  /^(live|game|quiz|crossword)/i,
  /^(product|review|shop|store)/i,
];

export interface ValidationResult {
  valid: boolean;
  reason: string;
}

export function validateArticle(detail: ArticleDetail): ValidationResult {
  // Published date required
  if (!detail.publishedAt) {
    return { valid: false, reason: "missing published date" };
  }

  // Image URL required
  if (!detail.imageUrl) {
    return { valid: false, reason: "missing image URL" };
  }

  // Title must not be generic
  if (!detail.title || detail.title.length < 10) {
    return { valid: false, reason: "missing or too short title" };
  }

  if (GENERIC_TITLE_PATTERNS.some((re) => re.test(detail.title))) {
    return { valid: false, reason: "generic title" };
  }

  // Body must have meaningful content
  const bodyLength = detail.rawText.length;
  const paragraphs = detail.rawText
    .split(/\n\n+/)
    .filter((p) => p.trim().length > 30);

  // Accept: 3+ meaningful paragraphs OR 900+ chars with valid metadata
  const hasEnoughParagraphs = paragraphs.length >= 3;
  const hasEnoughChars = bodyLength >= 900;

  if (!hasEnoughParagraphs && !hasEnoughChars) {
    return {
      valid: false,
      reason: `insufficient body content (${paragraphs.length} paragraphs, ${bodyLength} chars)`,
    };
  }

  return { valid: true, reason: "passed" };
}

// ─── Main scraper function ────────────────────────────────────────────────────

/**
 * Scrape a single article detail page via Oxylabs.
 * Returns validated article data or null if extraction/validation fails.
 */
export async function scrapeArticleDetail(
  url: string
): Promise<{ detail: ArticleDetail | null; rejectReason: string | null }> {
  try {
    const html = await scrapeUrl(url);
    const $ = cheerio.load(html);

    const title = extractTitle($);
    if (!title) {
      return { detail: null, rejectReason: "could not extract title" };
    }

    const imageUrl = extractImage($, url);
    if (!imageUrl) {
      return { detail: null, rejectReason: "could not extract image" };
    }

    const publishedAt = extractPublishedDate($);
    if (!publishedAt) {
      return { detail: null, rejectReason: "could not extract published date" };
    }

    const rawText = extractBodyText($);
    const canonicalUrl = extractCanonicalUrl($);

    const detail: ArticleDetail = {
      url,
      canonicalUrl,
      title,
      imageUrl,
      publishedAt,
      rawText: cleanRawText(rawText),
    };

    const validation = validateArticle(detail);
    if (!validation.valid) {
      return { detail: null, rejectReason: validation.reason };
    }

    return { detail, rejectReason: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { detail: null, rejectReason: `scrape error: ${message}` };
  }
}
