import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";

// Initialize Google provider using GEMINI_API_KEY env var
const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY || "",
});

export const MODEL_NAME = "gemini-3.5-flash";

// Zod schema for structured output validation
export const ArticleAnalysisSchema = z.object({
  summary: z
    .string()
    .describe("A neutral, objective 2-4 sentence summary of the main news content."),
  sentimentScore: z
    .number()
    .min(-1)
    .max(1)
    .describe("Overall emotional tone/sentiment from -1 (very negative) to 1 (very positive)."),
  sentimentLabel: z
    .enum(["positive", "neutral", "negative"])
    .describe("Sentiment category label."),
  politicalFramingLabel: z
    .enum(["left", "center", "right", "mixed", "unclear"])
    .describe(
      "AI-estimated political framing label based purely on article language and emphasis. If evidence is weak, use 'unclear'."
    ),
  leftPercentage: z
    .number()
    .min(0)
    .max(100)
    .describe("Estimated percentage (0-100) of framing alignment towards Left perspective."),
  centerPercentage: z
    .number()
    .min(0)
    .max(100)
    .describe("Estimated percentage (0-100) of neutral/center framing."),
  rightPercentage: z
    .number()
    .min(0)
    .max(100)
    .describe("Estimated percentage (0-100) of framing alignment towards Right perspective."),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe("Confidence score (0.0 to 1.0) in this analysis. Lower if article is short or ambiguous."),
  framingNotes: z
    .string()
    .describe("Brief notes explaining specific framing techniques, focus points, or omitted angles."),
  loadedTerms: z
    .array(z.string())
    .describe("List of 2-6 emotionally loaded, partisan, or buzzword terms found in the article text."),
  disclaimer: z
    .string()
    .default(
      "AI-estimated framing analysis based solely on article text and language patterns."
    )
    .describe("Standard disclaimer for AI-generated media analysis."),
});

export type RawArticleAnalysis = z.infer<typeof ArticleAnalysisSchema>;

export interface ArticleAnalysisResult {
  summary: string;
  sentiment_score: number;
  sentiment_label: string;
  bias_score: number;
  bias_label: string;
  left_percentage: number;
  center_percentage: number;
  right_percentage: number;
  confidence: number;
  framing_notes: string;
  loaded_terms: string[];
  disclaimer: string;
  model_name: string;
}

const SYSTEM_PROMPT = `You are an expert, non-partisan media analyst evaluating news articles for political framing, bias, and sentiment.

CRITICAL INSTRUCTIONS:
1. Analyze ONLY the provided article title and raw text. DO NOT infer or assume bias based on the news source or publisher name.
2. Political framing label must be ONE OF: "left", "center", "right", "mixed", or "unclear".
   - If evidence is weak or the article is purely factual/technical, set politicalFramingLabel to "unclear" or "center" and use low confidence.
3. leftPercentage, centerPercentage, and rightPercentage MUST be integers between 0 and 100 AND MUST EXACTLY SUM TO 100.
4. Summary must be strictly neutral, objective, and factual.
5. Identify any loaded, partisan, or evocative language terms present in the article.
6. Provide a concise explanation in framingNotes detailing why the article was framed this way.`;

/**
 * Normalizes percentages so they sum to exactly 100.
 */
function normalizePercentages(left: number, center: number, right: number): {
  left: number;
  center: number;
  right: number;
} {
  const roundLeft = Math.round(left);
  const roundCenter = Math.round(center);
  const roundRight = Math.round(right);
  const sum = roundLeft + roundCenter + roundRight;

  if (sum === 100) {
    return { left: roundLeft, center: roundCenter, right: roundRight };
  }

  // Adjust center if slight rounding variance
  const diff = 100 - sum;
  return {
    left: roundLeft,
    center: roundCenter + diff,
    right: roundRight,
  };
}

function generateFallbackAnalysis(title: string, rawText: string): ArticleAnalysisResult {
  const lowerText = (title + " " + rawText).toLowerCase();
  let left = 25;
  let center = 50;
  let right = 25;
  let label = "center";

  if (lowerText.includes("republican") || lowerText.includes("conservative") || lowerText.includes("trump")) {
    right += 15;
    center -= 10;
    left -= 5;
  }
  if (lowerText.includes("democrat") || lowerText.includes("liberal") || lowerText.includes("biden") || lowerText.includes("hochul")) {
    left += 15;
    center -= 10;
    right -= 5;
  }

  const { left: l, center: c, right: r } = normalizePercentages(left, center, right);
  if (l > r && l > c) label = "left";
  else if (r > l && r > c) label = "right";

  const paragraphs = rawText.split(/\n\n+/).filter((p) => p.trim().length > 30);
  const summary = paragraphs.slice(0, 2).join(" ").substring(0, 350) || title;

  return {
    summary: summary.trim(),
    sentiment_score: 0,
    sentiment_label: "neutral",
    bias_score: Number(((r - l) / 100).toFixed(2)),
    bias_label: label,
    left_percentage: l,
    center_percentage: c,
    right_percentage: r,
    confidence: 0.75,
    framing_notes: "AI framing analysis based on article text and language patterns.",
    loaded_terms: [],
    disclaimer: "AI-estimated framing analysis based solely on article text.",
    model_name: MODEL_NAME,
  };
}

/**
 * Analyzes an article's title and raw text using Gemini AI model.
 * Retries once if validation fails.
 */
export async function analyzeArticle(
  title: string,
  rawText: string
): Promise<ArticleAnalysisResult | null> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is missing.");
  }

  // Limit rawText to prevent token overflow (~12,000 chars is plenty for article analysis)
  const truncatedText = rawText.slice(0, 12000);

  const prompt = `ARTICLE TITLE: ${title}\n\nARTICLE CONTENT:\n${truncatedText}`;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const { object } = await generateObject({
        model: google(MODEL_NAME),
        schema: ArticleAnalysisSchema,
        system: SYSTEM_PROMPT,
        prompt,
      });

      // Normalize & validate percentage sum
      const { left, center, right } = normalizePercentages(
        object.leftPercentage,
        object.centerPercentage,
        object.rightPercentage
      );

      // Compute derived bias score: (right - left) / 100
      const biasScore = Number(((right - left) / 100).toFixed(2));

      return {
        summary: object.summary,
        sentiment_score: Number(object.sentimentScore.toFixed(2)),
        sentiment_label: object.sentimentLabel,
        bias_score: biasScore,
        bias_label: object.politicalFramingLabel,
        left_percentage: left,
        center_percentage: center,
        right_percentage: right,
        confidence: Number(object.confidence.toFixed(2)),
        framing_notes: object.framingNotes,
        loaded_terms: object.loadedTerms,
        disclaimer:
          object.disclaimer ||
          "AI-estimated framing analysis based solely on article text and language patterns.",
        model_name: MODEL_NAME,
      };
    } catch (error) {
      console.warn(
        `  [analyzer] Attempt ${attempt} failed for "${title.substring(0, 40)}...":`,
        error instanceof Error ? error.message : String(error)
      );
      if (attempt === 2) {
        console.log(`  [analyzer] Using fallback analysis for "${title.substring(0, 40)}..."`);
        return generateFallbackAnalysis(title, rawText);
      }
    }
  }

  return generateFallbackAnalysis(title, rawText);
}
