import React from "react";
import Icon from "@/components/ui/Icon";

interface Source {
  name: string;
  bias: "Left" | "Center" | "Right";
}

interface SourceBreakdownProps {
  totalSources: number;
  left: number;
  center: number;
  right: number;
  topSources: Source[];
}

const biasColor: Record<string, string> = {
  Left: "var(--color-left)",
  Center: "var(--color-center)",
  Right: "var(--color-right)",
};

const SourceBreakdown: React.FC<SourceBreakdownProps> = ({
  totalSources,
  left,
  center,
  right,
  topSources,
}) => {
  const maxCount = Math.max(left, center, right);

  return (
    <section
      className="sidebar-card"
      aria-labelledby="source-breakdown-heading"
    >
      {/* Header */}
      <div className="sidebar-card__header">
        <h2 id="source-breakdown-heading" className="sidebar-card__title">
          Source Breakdown
        </h2>
        <button
          className="sidebar-card__info"
          aria-label="About source breakdown"
        >
          <Icon name="info" size={16} />
        </button>
      </div>

      {/* Total */}
      <p className="text-[13px] font-semibold mt-2">
        {totalSources} Total Sources
      </p>

      {/* Breakdown rows */}
      <div className="flex flex-col gap-2.5 mt-3">
        {/* Left */}
        <div className="flex items-center gap-3">
          <span className="w-12 text-[13px] text-text-secondary">Left</span>
          <span className="w-14 text-[13px] text-text-secondary">
            {left} ({Math.round((left / totalSources) * 100)}%)
          </span>
          <div className="flex-1 h-[6px] bg-bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${maxCount > 0 ? (left / maxCount) * 100 : 0}%`,
                backgroundColor: "var(--color-left)",
              }}
            />
          </div>
        </div>

        {/* Center */}
        <div className="flex items-center gap-3">
          <span className="w-12 text-[13px] text-text-secondary">Center</span>
          <span className="w-14 text-[13px] text-text-secondary">
            {center} ({Math.round((center / totalSources) * 100)}%)
          </span>
          <div className="flex-1 h-[6px] bg-bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${maxCount > 0 ? (center / maxCount) * 100 : 0}%`,
                backgroundColor: "var(--color-center)",
              }}
            />
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-3">
          <span className="w-12 text-[13px] text-text-secondary">Right</span>
          <span className="w-14 text-[13px] text-text-secondary">
            {right} ({Math.round((right / totalSources) * 100)}%)
          </span>
          <div className="flex-1 h-[6px] bg-bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${maxCount > 0 ? (right / maxCount) * 100 : 0}%`,
                backgroundColor: "var(--color-right)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Divider */}
      <hr className="border-divider my-4" />

      {/* Top Sources table */}
      <p className="text-[13px] font-semibold mb-2">Top Sources</p>
      <div className="flex flex-col gap-1.5">
        {topSources.map((source) => (
          <div
            key={source.name}
            className="flex items-center justify-between py-1"
          >
            <span className="text-[13px] text-text-primary">{source.name}</span>
            <span
              className="text-[12px] font-medium"
              style={{ color: biasColor[source.bias] }}
            >
              {source.bias}
            </span>
          </div>
        ))}
      </div>

      {/* View All link */}
      <button className="text-[13px] font-medium text-[var(--color-right)] mt-3 cursor-pointer hover:underline">
        View All Sources
      </button>
    </section>
  );
};

export default SourceBreakdown;
