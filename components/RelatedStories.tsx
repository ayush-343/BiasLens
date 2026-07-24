import React from "react";
import Link from "next/link";

interface RelatedStory {
  id?: string;
  slug?: string;
  imageUrl: string;
  category: string;
  region?: string;
  title: string;
  date: string;
  readTime: string;
}

interface RelatedStoriesProps {
  stories: RelatedStory[];
}

const RelatedStories: React.FC<RelatedStoriesProps> = ({ stories }) => {
  if (!stories || stories.length === 0) return null;

  return (
    <section className="mt-10" aria-labelledby="related-stories-heading">
      <h2 id="related-stories-heading" className="text-h3 mb-5">
        Related Stories
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
        {stories.map((story, idx) => {
          const articleUrl = story.slug ? `/article/${story.slug}` : story.id ? `/article/${story.id}` : "#";
          return (
            <Link
              key={idx}
              href={articleUrl}
              className="group flex gap-3 cursor-pointer"
            >
              {/* Thumbnail */}
              <div className="relative w-[100px] min-w-[100px] h-[68px] rounded-[var(--radius-md)] overflow-hidden bg-bg-secondary flex-shrink-0">
                <img
                  src={story.imageUrl}
                  alt={story.title}
                  className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-400 ease-out"
                />
              </div>

              {/* Text */}
              <div className="flex flex-col justify-center min-w-0">
                <p className="text-[11px] text-text-secondary font-medium">
                  {story.category}
                  {story.region && (
                    <>
                      <span className="mx-1">·</span>
                      <span>{story.region}</span>
                    </>
                  )}
                </p>
                <h3 className="text-[13px] font-semibold leading-snug line-clamp-2 text-text-primary group-hover:text-[var(--color-right)] transition-colors duration-200 mt-0.5">
                  {story.title}
                </h3>
                <p className="text-[11px] text-text-secondary mt-1">
                  {story.date} · {story.readTime}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default RelatedStories;
