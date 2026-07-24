import React from "react";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";

interface BiasAnalysisProps {
  overallLabel: string;
  overallPercent: number;
  left: number;
  center: number;
  right: number;
  sourceCount: number;
}

const BiasAnalysis: React.FC<BiasAnalysisProps> = ({
  overallLabel,
  overallPercent,
  left,
  center,
  right,
  sourceCount,
}) => {
  /* Determine the dominant color */
  const dominantColor =
    overallLabel === "Left"
      ? "var(--color-left)"
      : overallLabel === "Right"
        ? "var(--color-right)"
        : "var(--color-center)";

  return (
    <section className="sidebar-card" aria-labelledby="bias-analysis-heading">
      {/* Header */}
      <div className="sidebar-card__header">
        <h2 id="bias-analysis-heading" className="sidebar-card__title">
          Bias Analysis
        </h2>
        <button className="sidebar-card__info" aria-label="About bias analysis">
          <Icon name="info" size={16} />
        </button>
      </div>

      {/* Overall bias */}
      <div className="mt-3">
        <p className="text-[12px] text-text-secondary font-medium">
          Overall Bias
        </p>
        <p
          className="text-[22px] font-bold mt-0.5"
          style={{ color: dominantColor }}
        >
          {overallLabel} {overallPercent}%
        </p>
        <p className="text-[12px] text-text-secondary mt-0.5">
          Based on {sourceCount} balanced sources
        </p>
      </div>

      {/* Breakdown rows */}
      <div className="flex flex-col gap-2.5 mt-4">
        {/* Left */}
        <div className="flex items-center gap-3">
          <span className="w-12 text-[13px] text-text-secondary">Left</span>
          <span className="w-8 text-[13px] font-semibold text-right">
            {left}%
          </span>
          <div className="flex-1 h-[6px] bg-bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${left}%`,
                backgroundColor: "var(--color-left)",
              }}
            />
          </div>
        </div>

        {/* Center */}
        <div className="flex items-center gap-3">
          <span className="w-12 text-[13px] text-text-secondary">Center</span>
          <span className="w-8 text-[13px] font-semibold text-right">
            {center}%
          </span>
          <div className="flex-1 h-[6px] bg-bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${center}%`,
                backgroundColor: "var(--color-center)",
              }}
            />
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-3">
          <span className="w-12 text-[13px] text-text-secondary">Right</span>
          <span className="w-8 text-[13px] font-semibold text-right">
            {right}%
          </span>
          <div className="flex-1 h-[6px] bg-bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${right}%`,
                backgroundColor: "var(--color-right)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Explanation */}
      <p className="text-[12px] text-text-secondary leading-relaxed mt-4">
        Our analysis is based on the political leaning of the publication and how
        the story is framed. Sources are weighted by reliability and recency.
      </p>

      {/* CTA */}
      <div className="mt-4">
        <Button variant="outline" size="sm" className="w-full">
          How We Analyze Bias
        </Button>
      </div>
    </section>
  );
};

export default BiasAnalysis;
