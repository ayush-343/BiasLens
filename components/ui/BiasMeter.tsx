import React from "react";

interface BiasMeterProps {
  left: number;
  center: number;
  right: number;
  showScale?: boolean;
}

const BiasMeter: React.FC<BiasMeterProps> = ({
  left,
  center,
  right,
  showScale = false,
}) => {
  return (
    <div className="w-full">
      {/* Segmented bar */}
      <div className="flex h-[22px] w-full overflow-hidden rounded-full text-[10px] font-semibold">
        {left > 0 && (
          <div
            className="flex items-center justify-center text-white whitespace-nowrap px-1.5"
            style={{
              width: `${left}%`,
              backgroundColor: "var(--color-left)",
            }}
          >
            {left >= 12 ? `L ${left}%` : ""}
          </div>
        )}
        {center > 0 && (
          <div
            className="flex items-center justify-center text-text-secondary whitespace-nowrap px-1"
            style={{
              width: `${center}%`,
              backgroundColor: "var(--color-bg-secondary)",
            }}
          >
            {center >= 15 ? `Center ${center}%` : ""}
          </div>
        )}
        {right > 0 && (
          <div
            className="flex items-center justify-center text-white whitespace-nowrap px-1.5"
            style={{
              width: `${right}%`,
              backgroundColor: "var(--color-right)",
            }}
          >
            {right >= 12 ? `Right ${right}%` : ""}
          </div>
        )}
      </div>

      {/* Scale */}
      {showScale && (
        <div className="flex justify-between mt-1.5 text-caption text-text-secondary">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      )}
    </div>
  );
};

export default BiasMeter;

