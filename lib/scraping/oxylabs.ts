/**
 * Oxylabs Web Scraper API Realtime client.
 * Uses HTTP Basic Auth with OXY_WSA_USERNAME / OXY_WSA_PASSWORD.
 * Server-only — never import from client components.
 */

const OXYLABS_REALTIME_URL = "https://realtime.oxylabs.io/v1/queries";
const MAX_RETRIES = 1;

interface OxylabsResult {
  content: string;
  status_code: number;
  url: string;
}

interface OxylabsResponse {
  results: OxylabsResult[];
}

function getAuthHeader(): string {
  const username = process.env.OXY_WSA_USERNAME;
  const password = process.env.OXY_WSA_PASSWORD;

  if (!username || !password) {
    throw new Error("OXY_WSA_USERNAME and OXY_WSA_PASSWORD must be set");
  }

  return "Basic " + Buffer.from(`${username}:${password}`).toString("base64");
}

/**
 * Scrape a URL via Oxylabs Realtime API.
 * Returns the raw HTML content string.
 */
export async function scrapeUrl(url: string): Promise<string> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (attempt > 0) {
        console.log(`  [oxylabs] Retry attempt ${attempt} for ${url}`);
      }

      const response = await fetch(OXYLABS_REALTIME_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: getAuthHeader(),
        },
        body: JSON.stringify({
          source: "universal",
          url,
        }),
        signal: AbortSignal.timeout(120_000), // 2 minute timeout
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        throw new Error(
          `Oxylabs API error ${response.status}: ${errorText.substring(0, 200)}`
        );
      }

      const data: OxylabsResponse = await response.json();

      if (!data.results || data.results.length === 0) {
        throw new Error("Oxylabs returned no results");
      }

      const result = data.results[0];

      if (result.status_code !== 200) {
        throw new Error(
          `Oxylabs target returned status ${result.status_code} for ${url}`
        );
      }

      return result.content;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < MAX_RETRIES) {
        // Wait 2 seconds before retry
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
  }

  // Fallback: direct fetch if Oxylabs request failed
  console.log(`  [scraper] Falling back to direct fetch for ${url}...`);
  try {
    const directRes = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(15_000),
    });
    if (directRes.ok) {
      const html = await directRes.text();
      if (html && html.length > 500) {
        return html;
      }
    }
  } catch (directErr) {
    console.error(`  [scraper] Direct fetch failed for ${url}:`, directErr);
  }

  throw lastError || new Error(`Failed to scrape ${url}`);
}
