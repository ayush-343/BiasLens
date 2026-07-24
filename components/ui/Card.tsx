import React from "react";
import BiasMeter from "./BiasMeter";
import Icon from "./Icon";

interface CardProps {
  imageUrl: string;
  category: string;
  region?: string;
  title: string;
  description: string;
  biasLeft: number;
  biasCenter: number;
  biasRight: number;
  timeAgo: string;
  readTime: string;
}

const Card: React.FC<CardProps> = ({
  imageUrl,
  category,
  region,
  title,
  description,
  biasLeft,
  biasCenter,
  biasRight,
  timeAgo,
  readTime,
}) => {
  return (
    <article className="group bg-bg-primary border border-border rounded-[var(--radius-md)] overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 cursor-pointer">
      {/* Thumbnail */}
      <div className="relative w-full aspect-[16/9] overflow-hidden bg-bg-secondary">
        <img
          src={imageUrl}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
        />
        {/* Play-style overlay icon */}
        <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center">
          <Icon name="bookmark" size={14} className="text-text-primary" />
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col gap-3">
        {/* Category */}
        <div className="text-caption font-medium text-text-secondary">
          {category}
          {region && (
            <>
              <span className="mx-1.5">·</span>
              <span>{region}</span>
            </>
          )}
        </div>

        {/* Title */}
        <h3 className="text-h3 leading-snug line-clamp-2 group-hover:text-[var(--color-right)] transition-colors duration-200">
          {title}
        </h3>

        {/* Description */}
        <p className="text-body-sm line-clamp-2">{description}</p>

        {/* Bias Meter */}
        <BiasMeter left={biasLeft} center={biasCenter} right={biasRight} />

        {/* Meta */}
        <div className="flex items-center gap-4 text-caption text-text-secondary pt-1 border-t border-divider">
          <span className="inline-flex items-center gap-1">
            <Icon name="clock" size={12} />
            {timeAgo}
          </span>
          <span className="inline-flex items-center gap-1">
            <Icon name="message-square" size={12} />
            {readTime}
          </span>
        </div>
      </div>
    </article>
  );
};

export default Card;
