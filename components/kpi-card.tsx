// src/components/kpi-card.tsx
"use client";
import React from "react";

type Props = {
  title: string;
  value: number | string;
  subtitle?: string;
  highlight?: boolean;
};

export default function KpiCard({ title, value, subtitle, highlight }: Props) {
  return (
    <div className={`bg-white rounded-lg border p-4 shadow-sm ${highlight ? "border-amber-100" : ""}`}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm text-gray-500">{title}</div>
          <div className="mt-2 text-2xl font-semibold text-gray-900">{value}</div>
          {subtitle && <div className="mt-1 text-xs text-gray-400">{subtitle}</div>}
        </div>
        <div className="text-gray-200 text-2xl" />
      </div>
    </div>
  );
}
