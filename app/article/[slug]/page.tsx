import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BiasMeter from "@/components/ui/BiasMeter";
import Icon from "@/components/ui/Icon";
import BiasAnalysis from "@/components/BiasAnalysis";
import AISummary from "@/components/AISummary";
import SourceBreakdown from "@/components/SourceBreakdown";
import RelatedStories from "@/components/RelatedStories";
import NewsletterSignup from "@/components/NewsletterSignup";
import Link from "next/link";
import { getArticleBySlug } from "@/lib/db/articles";
import "./article.css";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  // Derive dominant bias label capitalized
  const dominantBias =
    article.biasLeft >= article.biasCenter && article.biasLeft >= article.biasRight
      ? "Left"
      : article.biasRight >= article.biasCenter
      ? "Right"
      : "Center";

  const dominantPercent =
    dominantBias === "Left"
      ? article.biasLeft
      : dominantBias === "Right"
      ? article.biasRight
      : article.biasCenter;

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-bg-primary">
        <div className="container py-6">
          {/* Breadcrumb */}
          <nav className="breadcrumb mb-4" aria-label="Breadcrumb">
            <Link href="/">{article.category}</Link>
            <span className="breadcrumb__separator">›</span>
            <span>{article.region}</span>
          </nav>

          {/* Two-column layout */}
          <div className="flex flex-col lg:flex-row gap-8">
            {/* ── Left column: Article ── */}
            <article className="flex-1 min-w-0">
              {/* Headline */}
              <h1 className="text-[28px] md:text-[32px] font-bold leading-[1.2] tracking-tight text-text-primary">
                {article.title}
              </h1>

              {/* Byline + Actions row */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mt-3 gap-3">
                <div className="byline">
                  <span>
                    By{" "}
                    <span className="byline__author font-medium text-text-primary">
                      {article.author}
                    </span>
                  </span>
                  <span className="byline__separator">·</span>
                  <span>{article.date}</span>
                  <span className="byline__separator">·</span>
                  <span>{article.readTime}</span>
                </div>

                <div className="article-actions">
                  <button aria-label="Save article">
                    <Icon name="bookmark" size={16} />
                    Save
                  </button>
                  <button aria-label="Share article">
                    <Icon name="share" size={16} />
                    Share
                  </button>
                  <button aria-label="More options">
                    <Icon name="more" size={16} />
                  </button>
                </div>
              </div>

              {/* Hero image */}
              <div className="mt-5">
                <div className="relative w-full aspect-[16/9] overflow-hidden rounded-[var(--radius-lg)] bg-bg-secondary">
                  <img
                    src={article.imageUrl}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                {article.imageCaption && (
                  <div className="image-caption mt-2">
                    <p>{article.imageCaption}</p>
                    {article.imageCredit && <p className="credit text-xs text-text-secondary">{article.imageCredit}</p>}
                  </div>
                )}
              </div>

              {/* Inline Bias Distribution bar */}
              <div className="mt-5 mb-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[13px] font-medium text-text-primary">
                    Bias Distribution
                  </span>
                  <button
                    className="text-text-secondary cursor-pointer"
                    aria-label="About bias distribution"
                  >
                    <Icon name="info" size={14} />
                  </button>
                </div>
                <BiasMeter
                  left={article.biasLeft}
                  center={article.biasCenter}
                  right={article.biasRight}
                />
                <p className="text-[12px] text-text-secondary mt-1.5">
                  Source: {article.sourceName}
                </p>
              </div>

              {/* Article body */}
              <div className="article-body">
                {article.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              {/* Related Stories */}
              {article.relatedStories && article.relatedStories.length > 0 && (
                <RelatedStories stories={article.relatedStories} />
              )}
            </article>

            {/* ── Right column: Sidebar ── */}
            <aside className="w-full lg:w-[380px] lg:min-w-[380px] flex flex-col gap-6">
              <BiasAnalysis
                overallLabel={dominantBias}
                overallPercent={dominantPercent}
                left={article.biasLeft}
                center={article.biasCenter}
                right={article.biasRight}
                sourceCount={article.sourceCount}
              />

              {article.aiSummaryPoints && article.aiSummaryPoints.length > 0 && (
                <AISummary
                  generatedDate={article.date}
                  readTime="2 min read"
                  points={article.aiSummaryPoints}
                />
              )}

              <SourceBreakdown
                totalSources={article.topSources.length}
                left={article.topSources.filter((s) => s.bias === "Left").length}
                center={article.topSources.filter((s) => s.bias === "Center").length}
                right={article.topSources.filter((s) => s.bias === "Right").length}
                topSources={article.topSources}
              />
            </aside>
          </div>
        </div>
      </main>

      {/* Newsletter */}
      <NewsletterSignup />

      {/* Footer */}
      <Footer />
    </div>
  );
}
