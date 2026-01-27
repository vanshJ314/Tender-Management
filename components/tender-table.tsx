// src/components/tender-table.tsx
"use client";
import React, { useEffect, useState } from "react";
import { Tender } from "@/types";
import StatusBadge from "./status-badge";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import ConfirmModal from "./confirm-modal";

type Props = {
  initialQuery?: string;
  mode?: "active" | "archived"; // NEW
};

export default function TenderTable({
  initialQuery = "",
  mode = "active", // default: All Tenders
}: Props) {
  const [items, setItems] = useState<Tender[]>([]);
  const [q, setQ] = useState(initialQuery);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  const router = useRouter();
  const { data: session } = useSession();

  // Delete modal state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [toDeleteId, setToDeleteId] = useState<string | null>(null);

  async function fetchPage(p = 1) {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (statusFilter) params.set("status", statusFilter);
    params.set("page", String(p));
    params.set("limit", "20");

    // 🔁 Active vs Archived mode
    params.set("active", mode === "active" ? "true" : "false");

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
  }, [q, statusFilter, mode]);

  // --------------------
  // ARCHIVE
  // --------------------
  async function archiveTender(id: string) {
    if (!confirm("Archive this tender?")) return;

    try {
      const res = await fetch(`/api/tenders/${id}/archive`, {
        method: "PATCH",
        credentials: "same-origin",
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        alert(j?.error || "Failed to archive tender");
        return;
      }

      fetchPage(page);
    } catch {
      alert("Failed to archive tender");
    }
  }

  // --------------------
  // UNARCHIVE
  // --------------------
  async function unarchiveTender(id: string) {
    try {
      const res = await fetch(`/api/tenders/${id}/unarchive`, {
        method: "PATCH",
        credentials: "same-origin",
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        alert(j?.error || "Failed to unarchive tender");
        return;
      }

      fetchPage(page);
    } catch {
      alert("Failed to unarchive tender");
    }
  }

  // --------------------
  // DELETE
  // --------------------
  function onDeleteClick(id: string) {
    setToDeleteId(id);
    setConfirmOpen(true);
  }

  async function confirmDelete() {
    if (!toDeleteId) return;

    setConfirmLoading(true);

    try {
      const res = await fetch(`/api/tenders/${toDeleteId}`, {
        method: "DELETE",
        credentials: "same-origin",
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        alert(j?.error || "Failed to delete tender");
        setConfirmLoading(false);
        return;
      }

      setConfirmOpen(false);
      setToDeleteId(null);
      setConfirmLoading(false);
      fetchPage(page);
    } catch {
      alert("Failed to delete tender");
      setConfirmLoading(false);
    }
  }
  
  async function runGeminiEvaluation(tender: Tender) {
    try {
      const res = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          prompt: `
        You are evaluating a tender.

        Company: ${tender.companyName}
        Subject: ${tender.tenderSubject}
        Category: ${tender.categories?.[0] || "N/A"}
        Deadline: ${tender.submissionDeadline}

        Give a short evaluation summary and risk notes.
        `,
        }),

      });

      if (!res.ok) {
        console.error("Gemini evaluation failed");
        return;
      }

      const data = await res.json();
      console.log("🧠 Gemini Evaluation:", data.summary);
    } catch (err) {
      console.error("Gemini error:", err);
    }
  }



  return (
    <div className="space-y-4">

      {/* Delete confirmation modal */}
      <ConfirmModal
        open={confirmOpen}
        title="Delete Tender"
        description="Do you want to permanently delete this tender? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmOpen(false)}
        loading={confirmLoading}
      />

      <div className="flex gap-3 items-center">
        <input
          className="border rounded px-3 py-2 w-full"
          placeholder="Search company, subject or tender no."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <select
          className="border rounded px-3 py-2"
          value={statusFilter || ""}
          onChange={(e) => setStatusFilter(e.target.value || null)}
        >
          <option value="">All statuses</option>
          <option value="EVALUATE">EVALUATE</option>
          <option value="BIDDING">BIDDING</option>
          <option value="SUBMITTED">SUBMITTED</option>
          <option value="GO">GO</option>
          <option value="NO_GO">NO_GO</option>
          <option value="MAYBE">MAYBE</option>
        </select>

        {mode === "active" && (
          <button
            className="bg-blue-600 text-white px-3 py-2 rounded"
            onClick={() => router.push("/dashboard/tenders/new")}
          >
            Add New Tender
          </button>
        )}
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
                <td colSpan={8} className="px-4 py-6 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            )}

            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-gray-500">
                  No tenders
                </td>
              </tr>
            )}

            {!loading &&
              items.map((t, idx) => (
                <tr key={t.id} className="border-t">
                  <td className="px-4 py-3">
                    {(page - 1) * 20 + idx + 1}
                  </td>

                  <td className="px-4 py-3">
                    <div className="font-medium">{t.companyName}</div>
                    <div className="text-xs text-gray-500">
                      {t.tenderSubject}
                    </div>
                  </td>

                  <td className="px-4 py-3 text-sm">
                    {(t.categories && t.categories[0]) || "-"}
                  </td>

                  <td className="px-4 py-3 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-yellow-600">⚠</span>
                      <div>
                        <div className="text-sm">
                          {t.submissionDeadline
                            ? new Date(t.submissionDeadline).toLocaleDateString()
                            : "-"}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3 text-sm">
                    {t.allottedDirectorCode || "-"}
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge status={t.goNoGoStatus} />
                  </td>

                  <td className="px-4 py-3 text-sm">
                    {t.qualificationStatus || "-"}
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex gap-2">

                      {/* View */}
                      <button
                        className="px-2 py-1 border rounded"
                        onClick={() => router.push(`/dashboard/tenders/${t.id}`)}
                        title="View"
                      >
                        👁
                      </button>

                      {/* Evaluate (existing functionality) */}
                      {mode === "active" && session?.user && (
                        <button
                          className="px-2 py-1 border rounded"
                          onClick={async () => {
                            try {
                              // 1️⃣ Update status (existing behavior)
                              await fetch(`/api/tenders/${t.id}/status`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ status: "EVALUATE" }),
                                credentials: "same-origin",
                              });

                              // 2️⃣ Run Gemini evaluation
                              await runGeminiEvaluation(t);

                              // 3️⃣ Refresh table
                              fetchPage(page);
                            } catch (err) {
                              console.error("Evaluate failed", err);
                            }
                          }}

                        >
                          Evaluate
                        </button>
                      )}

                      {/* Archive / Unarchive */}
                      {mode === "active" ? (
                        // ✅ Archive → allowed for both Analyst & Director
                        <button
                          className="px-2 py-1 border rounded hover:bg-gray-100"
                          onClick={() => archiveTender(t.id)}
                          title="Archive"
                        >
                          🗄
                        </button>
                      ) : (
                        // ✅ Unarchive → Director only
                        <button
                          className={`px-2 py-1 border rounded
                            ${
                              session?.user?.role === "DIRECTOR"
                                ? "text-black border-black hover:bg-gray-100 cursor-pointer"
                                : "text-gray-400 border-gray-300 cursor-not-allowed bg-gray-50"
                            }`}
                          onClick={() => {
                            if (session?.user?.role !== "DIRECTOR") {
                              alert("Only Directors can unarchive tenders");
                              return;
                            }
                            unarchiveTender(t.id);
                          }}
                          title={
                            session?.user?.role === "DIRECTOR"
                              ? "Unarchive tender"
                              : "Only Directors can unarchive tenders"
                          }
                        >
                          ♻
                        </button>
                      )}

                                            

                      {/* Delete (visible for all, active only for Director) */}
                      <button
                        className={`px-2 py-1 border rounded
                          ${
                            session?.user?.role === "DIRECTOR"
                              ? "text-black border-black"
                              : "text-gray-400 border-gray-300 cursor-not-allowed bg-gray-50"
                          }`}
                        onClick={() => {
                          if (session?.user?.role !== "DIRECTOR") {
                            alert("Only Directors can delete tenders");
                            return;
                          }
                          onDeleteClick(t.id);
                        }}
                        title={
                          session?.user?.role === "DIRECTOR"
                            ? "Delete tender"
                            : "Only Directors can delete tenders"
                        }
                      >
                        🗑
                      </button>

                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500">
          Page {page} of {pages}
        </div>
        <div className="flex gap-2">
          <button
            className="px-3 py-1 border rounded disabled:opacity-50"
            disabled={page <= 1}
            onClick={() => fetchPage(page - 1)}
          >
            Prev
          </button>
          <button
            className="px-3 py-1 border rounded disabled:opacity-50"
            disabled={page >= pages}
            onClick={() => fetchPage(page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
