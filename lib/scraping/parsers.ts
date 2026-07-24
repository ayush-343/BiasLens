/**
 * Homepage article link extraction and source-specific URL validation.
 * Implements AGENTS.md §11 (homepage extraction) and §12 (candidate URL filtering).
 */

import * as cheerio from "cheerio";

// ─── Non-article reject list (§9) ─────────────────────────────────────────────

const NON_ARTICLE_PATH_PATTERNS: RegExp[] = [
  // Category / section / topic / tag pages
  /^\/(?:category|section|sections|topics?|tags?)\b/i,
  // Author pages
  /^\/(?:author|authors|byline|contributor)\b/i,
  // Search pages
  /^\/(?:search|find)\b/i,
  // Navigation / menu / footer
  /^\/(?:nav|menu|footer|header|sitemap)\b/i,
  // Show / program / podcast pages
  /^\/(?:shows?|programs?|podcasts?|episodes?|series)\b/i,
  // Live pages
  /^\/(?:live|livestream|live-blog)\b/i,
  // Game pages
  /^\/(?:games?|puzzles?|crossword|quiz)\b/i,
  // Product / review / shopping pages
  /^\/(?:products?|shop|shopping|reviews?|deals?|store|marketplace)\b/i,
  // Corporate / support pages
  /^\/(?:about|contact|careers|help|support|privacy|terms|legal|faq|advertise)\b/i,
  // Newsletter / subscription
  /^\/(?:newsletters?|subscribe|subscription|membership)\b/i,
  // Video-only pages
  /^\/(?:video|videos|watch|player)\b/i,
];

function isNonArticlePath(pathname: string): boolean {
  return NON_ARTICLE_PATH_PATTERNS.some((re) => re.test(pathname));
}

// ─── Source-specific URL validators (§12) ─────────────────────────────────────

const SOURCE_VALIDATORS: Record<string, (pathname: string) => boolean> = {
  Reuters: (pathname: string): boolean => {
    // Reuters article URLs typically have long slugs with a unique ID at the end
    // e.g. /world/us/trump-sends-iran-revised-proposal-2026-05-31/
    // Reject: bare category paths like /world, /world/africa, /business, /markets
    const parts = pathname.replace(/^\/|\/$/g, "").split("/");
    if (parts.length < 2) return false;
    // Must have at least 2 path segments and the last segment should look like a slug
    const lastPart = parts[parts.length - 1];
    // Article slugs are typically long hyphenated strings
    return lastPart.length > 15 && lastPart.includes("-");
  },

  NPR: (pathname: string): boolean => {
    // NPR article URLs: /2026/07/23/<id>/<slug> or /sections/news/.../
    // Reject: /sections/*, /programs/*, /podcasts/*
    if (/^\/sections\b/i.test(pathname)) return false;
    if (/^\/programs?\b/i.test(pathname)) return false;
    if (/^\/podcasts?\b/i.test(pathname)) return false;
    // Accept: numeric date-based paths or paths with long numeric IDs
    if (/^\/\d{4}\/\d{2}\/\d{2}\//.test(pathname)) return true;
    // Accept: /nx-s1-... style story IDs
    if (/\/nx-s\d+-/i.test(pathname)) return true;
    // Accept if path has a numeric ID segment
    if (/\/\d{6,}\//.test(pathname)) return true;
    // Reject short paths that look like sections
    const parts = pathname.replace(/^\/|\/$/g, "").split("/");
    return parts.length >= 3 && parts[parts.length - 1].length > 10;
  },

  "Fox News": (pathname: string): boolean => {
    // Fox article URLs: /politics/<slug>, /us/<slug>, /media/<slug>
    // Reject: /shows/*, /entertainment/game/*, /live/*, /person/*
    if (/^\/shows?\b/i.test(pathname)) return false;
    if (/^\/person\b/i.test(pathname)) return false;
    if (/\/game\b/i.test(pathname)) return false;
    if (/^\/live\b/i.test(pathname)) return false;
    // Accept: paths with at least 2 segments where last segment is a long slug
    const parts = pathname.replace(/^\/|\/$/g, "").split("/");
    if (parts.length < 2) return false;
    const lastPart = parts[parts.length - 1];
    return lastPart.length > 15 && lastPart.includes("-");
  },

  BBC: (pathname: string): boolean => {
    // BBC article URLs: /news/articles/<id>, /news/<topic>-<id>
    // Reject: /sport/*, /sounds/*, /iplayer/*, /bitesize/*
    if (/^\/sport\b/i.test(pathname)) return false;
    if (/^\/sounds?\b/i.test(pathname)) return false;
    if (/^\/iplayer\b/i.test(pathname)) return false;
    if (/^\/bitesize\b/i.test(pathname)) return false;
    if (/^\/live\b/i.test(pathname)) return false;
    // Accept: /news/articles/<id>
    if (/^\/news\/articles\/[a-z0-9]+/i.test(pathname)) return true;
    // Accept: /news/<topic>-<numeric-id>
    if (/^\/news\/[a-z-]+-\d{7,}$/i.test(pathname)) return true;
    // Accept other /news/ paths with substantial slugs
    const parts = pathname.replace(/^\/|\/$/g, "").split("/");
    if (parts[0] === "news" && parts.length >= 2) {
      const lastPart = parts[parts.length - 1];
      return lastPart.length > 15;
    }
    return false;
  },

  "The Guardian": (pathname: string): boolean => {
    // Guardian article URLs: /us-news/2026/jul/23/<slug>
    // Reject: section pages like /us/environment, /thefilter-us, /uk/commentisfree
    // Accept: paths with date components (year/month/day)
    if (/\/\d{4}\/[a-z]{3}\/\d{2}\//.test(pathname)) return true;
    // Accept: paths with date components in numeric format
    if (/\/\d{4}\/\d{2}\/\d{2}\//.test(pathname)) return true;
    // Reject short section-like paths
    const parts = pathname.replace(/^\/|\/$/g, "").split("/");
    if (parts.length < 4) return false;
    // Long paths with slugs are likely articles
    const lastPart = parts[parts.length - 1];
    return lastPart.length > 15 && lastPart.includes("-");
  },
};

/**
 * Check if a URL looks like a valid article URL for the given source.
 */
export function isArticleUrl(url: string, sourceName: string): boolean {
  let pathname: string;
  try {
    pathname = new URL(url).pathname;
  } catch {
    return false;
  }

  // Global non-article reject list first
  if (isNonArticlePath(pathname)) return false;

  // Source-specific validator
  const validator = SOURCE_VALIDATORS[sourceName];
  if (validator) {
    return validator(pathname);
  }

  // Fallback for unknown sources: accept if path has ≥2 segments and long last segment
  const parts = pathname.replace(/^\/|\/$/g, "").split("/");
  if (parts.length < 2) return false;
  const lastPart = parts[parts.length - 1];
  return lastPart.length > 15 && lastPart.includes("-");
}

/**
 * Extract candidate article links from a source's homepage HTML.
 * Returns an array of absolute URLs.
 */
export function extractArticleLinks(
  html: string,
  sourceUrl: string,
  sourceName: string
): string[] {
  const $ = cheerio.load(html);
  const baseUrl = new URL(sourceUrl);
  const seenUrls = new Set<string>();
  const candidateUrls: string[] = [];

  // Collect all links from the page, focusing on story/article cards
  // Select <a> tags that are likely article links (not in nav, footer, header, aside)
  const linkSelector = [
    "article a[href]",
    "main a[href]",
    '[class*="story"] a[href]',
    '[class*="card"] a[href]',
    '[class*="headline"] a[href]',
    '[class*="article"] a[href]',
    '[class*="post"] a[href]',
    '[data-testid*="card"] a[href]',
    '[data-testid*="story"] a[href]',
    "h1 a[href]",
    "h2 a[href]",
    "h3 a[href]",
    "h4 a[href]",
  ].join(", ");

  $(linkSelector).each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;

    let absoluteUrl: string;
    try {
      absoluteUrl = new URL(href, baseUrl.origin).href;
    } catch {
      return;
    }

    // Only accept links from the same domain
    try {
      const parsedUrl = new URL(absoluteUrl);
      if (parsedUrl.hostname !== baseUrl.hostname) return;
      // Remove hash and trailing slashes for dedup
      parsedUrl.hash = "";
      absoluteUrl = parsedUrl.href.replace(/\/$/, "");
    } catch {
      return;
    }

    if (seenUrls.has(absoluteUrl)) return;
    seenUrls.add(absoluteUrl);

    // Check if it passes source-specific article URL validation
    if (isArticleUrl(absoluteUrl, sourceName)) {
      candidateUrls.push(absoluteUrl);
    }
  });

  // If targeted selectors found nothing, try a broader search (all <a> in body)
  // but still apply strict URL validation
  if (candidateUrls.length === 0) {
    $("body a[href]").each((_, el) => {
      const href = $(el).attr("href");
      if (!href) return;

      let absoluteUrl: string;
      try {
        absoluteUrl = new URL(href, baseUrl.origin).href;
      } catch {
        return;
      }

      try {
        const parsedUrl = new URL(absoluteUrl);
        if (parsedUrl.hostname !== baseUrl.hostname) return;
        parsedUrl.hash = "";
        absoluteUrl = parsedUrl.href.replace(/\/$/, "");
      } catch {
        return;
      }

      if (seenUrls.has(absoluteUrl)) return;
      seenUrls.add(absoluteUrl);

      if (isArticleUrl(absoluteUrl, sourceName)) {
        candidateUrls.push(absoluteUrl);
      }
    });
  }

  return candidateUrls;
}
