import React from "react";

interface ChipProps {
  label: string;
  active?: boolean;
  showAdd?: boolean;
  onClick?: () => void;
}

const Chip: React.FC<ChipProps> = ({
  label,
  active = false,
  showAdd = true,
  onClick,
}) => {
  return (
    <button
      onClick={onClick}
      className={[
        "inline-flex items-center gap-1.5",
        "px-4 py-1.5",
        "rounded-full",
        "text-[13px] font-medium",
        "border transition-all duration-200 ease-in-out",
        "cursor-pointer select-none",
        active
          ? "bg-text-primary text-bg-primary border-text-primary"
          : "bg-bg-primary text-text-primary border-border hover:border-text-secondary hover:bg-bg-secondary",
      ].join(" ")}
    >
      {label}
      {showAdd && (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      )}
    </button>
  );
};

export default Chip;
