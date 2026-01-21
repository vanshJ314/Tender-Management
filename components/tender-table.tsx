// src/components/tender-table.tsx
"use client";
import React, { useEffect, useState } from "react";
import { Tender } from "@/types";
import StatusBadge from "./status-badge";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

type Props = {
  initialQuery?: string;
};

export default function TenderTable({ initialQuery = "" }: Props) {
  const [items, setItems] = useState<Tender[]>([]);
  const [q, setQ] = useState(initialQuery);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const router = useRouter();
  const { data: session } = useSession();

  async function fetchPage(p = 1) {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (statusFilter) params.set("status", statusFilter);
    params.set("page", String(p));
    params.set("limit", "20");

    const res = await fetch(`/api/tenders?${params.toString()}`, {
      method: "GET",
      credentials: "same-origin",
    });

    if (!res.ok) {
      setItems([]);
      setPages(1);
      setLoading(false);
      return;
    }

    const data = await res.json();
    setItems(data.items || []);
    setPages(data.pages || 1);
    setPage(data.page || 1);
    setLoading(false);
  }

  useEffect(() => {
    fetchPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center">
        <input className="border rounded px-3 py-2 w-full" placeholder="Search company, subject or tender no." value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="border rounded px-3 py-2" value={statusFilter || ""} onChange={(e) => setStatusFilter(e.target.value || null)}>
          <option value="">All statuses</option>
          <option value="EVALUATE">EVALUATE</option>
          <option value="BIDDING">BIDDING</option>
          <option value="SUBMITTED">SUBMITTED</option>
          <option value="GO">GO</option>
          <option value="NO_GO">NO_GO</option>
          <option value="MAYBE">MAYBE</option>
        </select>
        <button className="bg-blue-600 text-white px-3 py-2 rounded" onClick={() => router.push("/dashboard/tenders/new")}>Add New Tender</button>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="min-w-full table-auto">
          <thead className="text-left text-xs uppercase bg-gray-50">
            <tr>
              <th className="px-4 py-3">SR#</th>
              <th className="px-4 py-3">Company / Subject</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Deadline</th>
              <th className="px-4 py-3">Director</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Qualification</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {loading && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-gray-500">Loading...</td>
              </tr>
            )}
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-gray-500">No tenders</td>
              </tr>
            )}
            {!loading && items.map((t, idx) => (
              <tr key={t.id} className="border-t">
                <td className="px-4 py-3">{(page - 1) * 20 + idx + 1}</td>
                <td className="px-4 py-3">
                  <div className="font-medium">{t.companyName}</div>
                  <div className="text-xs text-gray-500">{t.tenderSubject}</div>
                </td>
                <td className="px-4 py-3 text-sm">{(t.categories && t.categories[0]) || "-"}</td>
                <td className="px-4 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-yellow-600">⚠</span>
                    <div>
                      <div className="text-sm">{t.submissionDeadline ? new Date(t.submissionDeadline).toLocaleDateString() : "-"}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm">{t.allottedDirectorCode || "-"}</td>
                <td className="px-4 py-3"><StatusBadge status={t.goNoGoStatus} /></td>
                <td className="px-4 py-3 text-sm">{t.qualificationStatus || "-"}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button className="px-2 py-1 border rounded" onClick={() => router.push(`/dashboard/tenders/${t.id}`)} title="View">
                      {/* eye icon */}
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    </button>

                    {session?.user && (
                      <button className="px-2 py-1 border rounded" onClick={async () => {
                        try {
                          await fetch(`/api/tenders/${t.id}/status`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ status: "EVALUATE" }),
                            credentials: "same-origin",
                          });
                          fetchPage(page);
                        } catch {}
                      }}>Evaluate</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500">Page {page} of {pages}</div>
        <div className="flex gap-2">
          <button className="px-3 py-1 border rounded disabled:opacity-50" disabled={page <= 1} onClick={() => fetchPage(page - 1)}>Prev</button>
          <button className="px-3 py-1 border rounded disabled:opacity-50" disabled={page >= pages} onClick={() => fetchPage(page + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
}
