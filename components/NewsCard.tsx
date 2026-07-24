import React from "react";
import BiasMeter from "@/components/ui/BiasMeter";
import Icon from "@/components/ui/Icon";

interface NewsCardProps {
  imageUrl: string;
  category: string;
  region?: string;
  title: string;
  biasLeft: number;
  biasCenter: number;
  biasRight: number;
  sourceCount: number;
  sourceName?: string;
}

const NewsCard: React.FC<NewsCardProps> = ({
  imageUrl,
  category,
  region,
  title,
  biasLeft,
  biasCenter,
  biasRight,
  sourceCount,
  sourceName,
}) => {
  return (
    <article className="group bg-bg-primary rounded-[var(--radius-lg)] overflow-hidden cursor-pointer">
      {/* Thumbnail */}
      <div className="relative w-full aspect-[16/10] overflow-hidden rounded-[var(--radius-lg)] bg-bg-secondary">
        <img
          src={imageUrl}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
        />
        {/* Info icon overlay */}
        <button
          className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-colors"
          aria-label="More info"
        >
          <Icon name="info" size={15} className="text-text-primary" />
        </button>
      </div>

      {/* Content */}
      <div className="py-3 flex flex-col gap-2">
        {/* Category · Region · Source */}
        <div className="text-[12px] font-medium text-text-secondary flex items-center justify-between">
          <span>
            {category}
            {region && (
              <>
                <span className="mx-1">·</span>
                <span>{region}</span>
              </>
            )}
          </span>
          {sourceName && (
            <span className="text-[11px] font-semibold bg-bg-secondary px-2 py-0.5 rounded text-text-secondary">
              {sourceName}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-[15px] font-semibold leading-snug line-clamp-3 text-text-primary group-hover:text-[var(--color-right)] transition-colors duration-200">
          {title}
        </h3>

        {/* Bias Meter */}
        <BiasMeter left={biasLeft} center={biasCenter} right={biasRight} />

        {/* Source count */}
        <p className="text-[12px] text-text-secondary">
          {sourceName ? `${sourceName}` : `${sourceCount} sources`}
        </p>
      </div>
    </article>
  );
};

export default NewsCard;
