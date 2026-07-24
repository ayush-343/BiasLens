import React from "react";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";

interface AISummaryProps {
  generatedDate: string;
  readTime: string;
  points: string[];
}

const AISummary: React.FC<AISummaryProps> = ({
  generatedDate,
  readTime,
  points,
}) => {
  return (
    <section className="sidebar-card" aria-labelledby="ai-summary-heading">
      {/* Header */}
      <div className="sidebar-card__header">
        <h2 id="ai-summary-heading" className="sidebar-card__title">
          AI Summary
        </h2>
        <button className="sidebar-card__info" aria-label="About AI summary">
          <Icon name="info" size={16} />
        </button>
      </div>

      {/* Meta */}
      <p className="text-[12px] text-text-secondary mt-1">
        Generated {generatedDate} · {readTime}
      </p>

      {/* Bullet points */}
      <ul className="mt-3 flex flex-col gap-3">
        {points.map((point, idx) => (
          <li
            key={idx}
            className="text-[13px] leading-relaxed text-text-primary pl-4 relative before:content-['•'] before:absolute before:left-0 before:text-text-secondary"
          >
            {point}
          </li>
        ))}
      </ul>

      {/* Disclaimer */}
      <p className="text-[11px] text-text-secondary mt-4 italic">
        AI summaries can make mistakes.
      </p>

      {/* Feedback button */}
      <div className="mt-3">
        <Button variant="outline" size="sm" className="w-full">
          Provide Feedback
        </Button>
      </div>
    </section>
  );
};

export default AISummary;
