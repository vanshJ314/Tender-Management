// src/components/progress-bar.tsx
import React from "react";

type Props = {
  label?: string;
  value: number;
  max: number;
  color?: string;      // progress bar color
  pillColor?: string; // optional pill label color
};

export default function ProgressBar({
  label,
  value,
  max,
  color = "bg-slate-300",
  pillColor,
}: Props) {
  const percent = max > 0 ? Math.round((value / max) * 100) : 0;

  // Dashboard style (pill + bar + count)
  if (label) {
    return (
      <div className="flex items-center gap-4">
        {/* Left pill */}
        {pillColor && (
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${pillColor}`}
          >
            {label}
          </span>
        )}

        {/* Bar */}
        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${color}`}
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Count */}
        <span className="w-6 text-right text-sm text-gray-600">
          {value}
        </span>
      </div>
    );
  }

  // Fallback usage (if used elsewhere)
  return (
    <div className="w-full">
      <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
