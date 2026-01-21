// src/app/dashboard/tenders/new/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DocumentUploader from "@/components/document-uploader";

/**
 * NewTenderPage
 *
 * - Tabbed UI (Basic Info / Status & Assignment / Remarks) - matches Edit UI
 * - Create Tender (POST /api/tenders)
 * - After create: redirect to All Tenders
 *
 * Notes:
 * - Keeps validation aligned with createTenderSchema (submissionDeadline required).
 */

type User = { id: string; name: string };

export default function NewTenderPage() {
  const router = useRouter();

  // form state (shared across tabs)
  const [form, setForm] = useState({
    companyName: "",
    tenderNumber: "",
    tenderSubject: "",
    category: "",
    location: "",
    tenderPublishDate: "",
    searchDate: "",
    submissionDeadline: "",
    allottedDirectorCode: "",
    searchById: "",
    goNoGoStatus: "",
    qualificationStatus: "",
    remarks1: "",
    remarks2: "",
    remarks3: "",
    remarks4: "",
  });

  const [tab, setTab] = useState<"basic" | "status" | "remarks">("basic");

  // page state
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false); // used for post/create and put/save
  const [error, setError] = useState<string | null>(null);

  // created tender (when create succeeds)
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [createdObj, setCreatedObj] = useState<any | null>(null);

  // users for "Search By" select
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    // fetch users for searchBy select (analysts)
    async function loadUsers() {
      try {
        const res = await fetch("/api/users", { credentials: "same-origin" });
        if (!res.ok) return;
        const j = await res.json();
        // your API sometimes returns items or raw array - handle both
        setUsers(j.items || j || []);
      } catch (err) {
        // ignore
      }
    }
    loadUsers();
  }, []);

  // helper: build payload aligned to backend schema (don't send undefined for required fields)
  function buildPayloadFromForm() {
    return {
      companyName: String(form.companyName).trim(),
      tenderSubject: String(form.tenderSubject).trim(),
      searchDate: String(form.searchDate),
      submissionDeadline: String(form.submissionDeadline),

      categories: [String(form.category)],

      tenderPublishDate: form.tenderPublishDate || undefined,
      tenderNumber: form.tenderNumber || undefined,
      location: form.location || undefined,

      // only send if selected
      allottedDirectorCode: form.allottedDirectorCode || undefined,
      goNoGoStatus: form.goNoGoStatus || undefined,
      qualificationStatus: form.qualificationStatus || undefined,

      remarks1: form.remarks1 || undefined,
      remarks2: form.remarks2 || undefined,
      remarks3: form.remarks3 || undefined,
      remarks4: form.remarks4 || undefined,
    };
  }

      


  // client validation: keep aligned with server schema
  function validateBasic() {
    if (!form.companyName.trim()) return "Company Name is required";
    if (!form.tenderSubject.trim()) return "Tender Subject is required";
    if (!form.searchDate) return "Search Date is required";
    if (!form.submissionDeadline) return "Submission Deadline is required";
    if (!form.category) return "Category is required";
    return null;
  }

  async function handleCreate(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);

    const v = validateBasic();
    if (v) {
      setError(v);
      return;
    }

    setLoading(true);
    try {
      const payload = buildPayloadFromForm();
      const res = await fetch("/api/tenders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        // readable error
        let msg = j?.error || "Create failed";
        if (typeof j?.error === "object") {
          if (j.error?.formErrors?.length) msg = j.error.formErrors.join(", ");
          else if (j.error?.fieldErrors) {
            const first = Object.values(j.error.fieldErrors)[0];
            if (Array.isArray(first)) msg = first[0];
          }
        }
        setError(String(msg));
        setLoading(false);
        return;
      }

      const created = await res.json();

      if (created?.id) {
        // redirect to All Tenders page after successful creation
        router.push("/dashboard/tenders");
        return;
      } else {
        router.push("/dashboard/tenders");
      }
    } catch (err) {
      console.error(err);
      setError("Create failed");
    } finally {
      setLoading(false);
    }
  }

  // allow saving further edits for created tender (PUT)
  async function handleSaveChanges(e?: React.FormEvent) {
    e?.preventDefault();
    if (!createdId) return;
    setError(null);

    const v = validateBasic();
    if (v) {
      setError(v);
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayloadFromForm();
      const res = await fetch(`/api/tenders/${createdId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        let msg = j?.error || "Save failed";
        if (typeof j?.error === "object") {
          if (j.error?.formErrors?.length) msg = j.error.formErrors.join(", ");
          else if (j.error?.fieldErrors) {
            const first = Object.values(j.error.fieldErrors)[0];
            if (Array.isArray(first)) msg = first[0];
          }
        }
        setError(String(msg));
        setSaving(false);
        return;
      }

      const updated = await res.json();
      setCreatedObj(updated);
      // optionally show success or refresh
    } catch (err) {
      console.error(err);
      setError("Save failed");
    } finally {
      setSaving(false);
    }
  }

  function toggleCategory(value: string) {
    setForm((prev) => {
      // single-category behavior
      return { ...prev, category: prev.category === value ? "" : value };
    });
  }

  // After upload completes, we simply refresh created object info from server
  async function onUploaded() {
    if (!createdId) return;
    try {
      const res = await fetch(`/api/tenders/${createdId}`, { credentials: "same-origin" });
      if (!res.ok) return;
      const j = await res.json();
      setCreatedObj(j);
    } catch (err) {
      // ignore
    }
  }

  // small helpers
  const enumCategoryList = [
    "PORT",
    "OIL_GAS",
    "SHIPYARD",
    "MARITIME_BOARD",
    "EPC",
    "RESEARCH_OCEAN_TECH",
    "SHIPPING_COMPANY",
    "GOVT_DEFENCE",
    "INSURANCE",
  ];

  return (
    <main className="max-w-7xl mx-auto p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-semibold">Create Tender</h1>
          <p className="text-sm text-gray-500">Create a new tender entry</p>
        </div>

        <div>
          {/* If created, show quick actions */}
          {createdId ? (
            <div className="flex gap-2 items-center">
              <button
                onClick={() => router.push(`/dashboard/tenders/${createdId}`)}
                className="px-3 py-2 border rounded text-sm"
              >
                Open Tender
              </button>
              <button
                onClick={handleSaveChanges}
                disabled={saving}
                className="px-3 py-2 bg-slate-800 text-white rounded text-sm"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="bg-white rounded-md border">
        <div className="flex border-b bg-gray-50">
          <TabButton active={tab === "basic"} onClick={() => setTab("basic")}>
            Basic Info
          </TabButton>
          <TabButton active={tab === "status"} onClick={() => setTab("status")}>
            Status & Assignment
          </TabButton>
          <TabButton active={tab === "remarks"} onClick={() => setTab("remarks")}>
            Remarks
          </TabButton>
        </div>

        <form onSubmit={createdId ? handleSaveChanges : handleCreate}>
          <div className="p-6">
            <div className="flex justify-center">
              <div className="w-full max-w-5xl">
                {/* Basic */}
                {tab === "basic" && (
                  <div className="bg-white rounded-md border p-6 mb-4">
                    <h3 className="text-lg font-medium mb-4">Tender Information</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Company</label>
                        <input
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.companyName}
                          onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                          required
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Tender Number</label>
                        <input
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.tenderNumber}
                          onChange={(e) => setForm({ ...form, tenderNumber: e.target.value })}
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-sm text-gray-600 block mb-1">Subject</label>
                        <textarea
                          rows={3}
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.tenderSubject}
                          onChange={(e) => setForm({ ...form, tenderSubject: e.target.value })}
                          required
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">
                          Category <span className="text-red-500">*</span>
                        </label>

                        <div className="flex gap-2">
                          <select
                            className="w-full border rounded px-3 py-2 text-sm"
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                          >
                            <option value="">Select category</option>
                            {enumCategoryList.map((c) => (
                              <option key={c} value={c}>
                                {c.replace(/_/g, " ")}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="px-3 py-2 border rounded text-sm"
                            onClick={() => alert("Add category (not implemented)")}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Location</label>
                        <input
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.location}
                          onChange={(e) => setForm({ ...form, location: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Tender Publish Date</label>
                        <input
                          type="date"
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.tenderPublishDate}
                          onChange={(e) => setForm({ ...form, tenderPublishDate: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Search Date</label>
                        <input
                          type="date"
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.searchDate}
                          onChange={(e) => setForm({ ...form, searchDate: e.target.value })}
                          required
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Submission Deadline</label>
                        <input
                          type="date"
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.submissionDeadline}
                          onChange={(e) => setForm({ ...form, submissionDeadline: e.target.value })}
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Status & Assignment */}
                {tab === "status" && (
                  <div className="bg-white rounded-md border p-6 mb-4">
                    <h3 className="text-lg font-medium mb-4">Status & Assignment</h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Allotted Director</label>
                        <select
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.allottedDirectorCode}
                          onChange={(e) => setForm({ ...form, allottedDirectorCode: e.target.value })}
                        >
                          <option value="">Select director</option>
                          <option value="GB">GB</option>
                          <option value="MS">MS</option>
                          <option value="PA">PA</option>
                          <option value="SM">SM</option>
                        </select>

                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">GO / NO-GO Status</label>
                        <select
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.goNoGoStatus}
                          onChange={(e) => setForm({ ...form, goNoGoStatus: e.target.value })}
                        >
                          <option value="">Select status</option>
                          <option value="MAYBE">MAYBE</option>
                          <option value="GO">GO</option>
                          <option value="NO_GO">NO-GO</option>
                          <option value="EVALUATE">EVALUATE</option>
                          <option value="BIDDING">BIDDING</option>
                          <option value="SUBMITTED">SUBMITTED</option>
                        </select>

                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Qualification Status</label>
                        <select
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.qualificationStatus}
                          onChange={(e) => setForm({ ...form, qualificationStatus: e.target.value })}
                        >
                          <option value="">Select qualification</option>
                          <option value="QUALIFIED">Qualified</option>
                          <option value="QUALIFIED_JV">Qualified - Joint Venture</option>
                          <option value="NOT_QUALIFIED">Not Qualified</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Remarks */}
                {tab === "remarks" && (
                  <div className="bg-white rounded-md border p-6 mb-4">
                    <h3 className="text-lg font-medium mb-4">Remarks & Notes</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Remarks 1</label>
                        <textarea
                          rows={4}
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.remarks1}
                          onChange={(e) => setForm({ ...form, remarks1: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Remarks 2</label>
                        <textarea
                          rows={4}
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.remarks2}
                          onChange={(e) => setForm({ ...form, remarks2: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Remarks 3</label>
                        <textarea
                          rows={4}
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.remarks3}
                          onChange={(e) => setForm({ ...form, remarks3: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Remarks 4</label>
                        <textarea
                          rows={4}
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.remarks4}
                          onChange={(e) => setForm({ ...form, remarks4: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* action buttons */}
                <div className="mt-4 flex items-center gap-3">
                  <button type="button" onClick={() => router.back()} className="px-4 py-2 border rounded text-sm">
                    Cancel
                  </button>

                  {createdId ? (
                    <button type="button" onClick={handleSaveChanges} className="px-4 py-2 bg-slate-800 text-white rounded text-sm" disabled={saving}>
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  ) : (
                    <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded text-sm" disabled={loading}>
                      {loading ? "Creating..." : "Create Tender"}
                    </button>
                  )}
                </div>

                {error && <div className="text-sm text-red-600 mt-2">{error}</div>}
              </div>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}

/* ---------- small helpers ---------- */

function TabButton({ active, children, onClick }: any) {
  return (
    <button onClick={onClick} className={`px-4 py-3 text-sm ${active ? "bg-white border-b-2 border-slate-200" : "text-gray-500 bg-gray-50"}`}>
      {children}
    </button>
  );
}
