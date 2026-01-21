// src/app/dashboard/tenders/page.tsx
import React from "react";
import TenderTable from "@/components/tender-table";

export const metadata = {
  title: "Tenders",
};

export default function TendersPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold mb-4">Tenders</h1>
      {/* Client component */}
      {/* @ts-expect-error */}
      <TenderTable />
    </div>
  );
}
