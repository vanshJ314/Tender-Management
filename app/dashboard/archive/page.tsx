// src/app/dashboard/archive/page.tsx
import React from "react";
import TenderTable from "@/components/tender-table";

export const metadata = {
  title: "Archived Tenders",
};

export default function ArchivePage() {
  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Archived Tenders</h1>
        <p className="text-sm text-gray-500">
          All archived tenders
        </p>
      </div>

      {/* Client component */}
      {/* @ts-expect-error */}
      <TenderTable mode="archived" />
    </div>
  );
}
