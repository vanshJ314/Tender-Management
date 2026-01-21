// src/components/status-badge.tsx
"use client";
import React from "react";

type Props = {
  status?: string | null;
};

export default function StatusBadge({ status }: Props) {
  if (!status) {
    return <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-800">-</span>;
  }

  const map: Record<string, { label: string; cls: string }> = {
    GO: { label: "GO", cls: "bg-emerald-100 text-emerald-800" },
    NO_GO: { label: "NO-GO", cls: "bg-red-100 text-red-800" },
    MAYBE: { label: "MAYBE", cls: "bg-yellow-100 text-yellow-800" },
    EVALUATE: { label: "EVALUATE", cls: "bg-indigo-100 text-indigo-800" },
    BIDDING: { label: "BIDDING", cls: "bg-blue-100 text-blue-800" },
    SUBMITTED: { label: "SUBMITTED", cls: "bg-green-100 text-green-800" },
  };

  const info = map[status] || { label: status, cls: "bg-gray-100 text-gray-800" };

  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${info.cls}`}>{info.label}</span>;
}
