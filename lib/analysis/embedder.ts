/**
 * Embedding Generator for Article Text.
 * Generates 1536-dimensional vectors for pgvector similarity search (AGENTS.md §20).
 * Uses OpenAI text-embedding-3-small with fallback support.
 */

export const EMBEDDING_DIMENSION = 1536;

/**
 * Deterministic pseudo-embedding fallback (1536 dims, L2 normalized).
 * Used as a safe fallback if API keys are unavailable or call fails.
 */
function generateFallbackVector(text: string): number[] {
  const vec = new Array(EMBEDDING_DIMENSION).fill(0);
  const clean = text.toLowerCase().replace(/[^\w\s]/g, "");
  const words = clean.split(/\s+/).filter(Boolean);

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    let hash = 0;
    for (let j = 0; j < word.length; j++) {
      hash = (hash << 5) - hash + word.charCodeAt(j);
      hash |= 0;
    }
    const idx = Math.abs(hash) % EMBEDDING_DIMENSION;
    vec[idx] += 1;
  }

  // Calculate L2 norm
  let sqSum = 0;
  for (let i = 0; i < EMBEDDING_DIMENSION; i++) {
    sqSum += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sqSum) || 1;

  return vec.map((v) => Number((v / norm).toFixed(6)));
}

/**
 * Generates a 1536-dimensional vector embedding for the given article text.
 */
export async function generateEmbedding(text: string): Promise<number[] | null> {
  const truncatedText = text.slice(0, 8000).trim();
  if (!truncatedText) return null;

  const openaiApiKey = process.env.OPENAI_API_KEY;

  if (openaiApiKey) {
    try {
      const response = await fetch("https://api.openai.com/v1/embeddings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiApiKey}`,
        },
        body: JSON.stringify({
          model: "text-embedding-3-small",
          input: truncatedText,
          dimensions: EMBEDDING_DIMENSION,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const embedding = data?.data?.[0]?.embedding;
        if (Array.isArray(embedding) && embedding.length === EMBEDDING_DIMENSION) {
          return embedding;
        }
      } else {
        const errorText = await response.text();
        console.warn("  [embedder] OpenAI API returned error:", response.status, errorText);
      }
    } catch (err) {
      console.warn("  [embedder] OpenAI embedding fetch failed:", err instanceof Error ? err.message : String(err));
    }
  }

  // Fallback to deterministic normalized vector based on text
  console.log("  [embedder] Using fallback text embedding generator (1536 dims).");
  return generateFallbackVector(truncatedText);
}
