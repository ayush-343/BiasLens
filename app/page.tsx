import Header from "@/components/Header";
import CategoryBar from "@/components/CategoryBar";
import NewsCard from "@/components/NewsCard";
import Footer from "@/components/Footer";
import Link from "next/link";
import { getArticles } from "@/lib/db/articles";

export default async function Home() {
  const newsArticles = await getArticles();

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <Header />

      {/* Category Bar */}
      <CategoryBar />

      {/* Main Content */}
      <main className="flex-1 bg-bg-primary">
        <div className="container py-8">
          {/* Section Title */}
          <h1 className="text-h1 mb-6">Top News</h1>

          {/* 3-column News Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
            {newsArticles.map((article) => (
              <Link key={article.id || article.slug} href={`/article/${article.slug}`}>
                <NewsCard
                  imageUrl={article.imageUrl}
                  category={article.category}
                  region={article.region}
                  title={article.title}
                  biasLeft={article.biasLeft}
                  biasCenter={article.biasCenter}
                  biasRight={article.biasRight}
                  sourceCount={article.sourceCount}
                  sourceName={article.sourceName}
                />
              </Link>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}