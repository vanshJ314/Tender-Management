// src/components/tender-detail-tabs.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import StatusBadge from "@/components/status-badge";
import DocumentUploader from "@/components/document-uploader";

/**
 * TenderDetailTabs - client UI for tender detail (3 tabs).
 *
 * Props:
 *   tender: server-serializable tender object (passed from server page)
 *
 * Notes:
 * - Saves via PUT /api/tenders/:id (keeps your existing API)
 * - DocumentUploader is used as-is (no changes)
 * - This file is purely presentational + client-side interactions
 */

type Tender = {
  id: string;
  companyName?: string | null;
  tenderNumber?: string | null;
  tenderSubject?: string | null;
  categories?: string[] | null;
  location?: string | null;
  tenderPublishDate?: string | null;
  searchDate?: string | null;
  submissionDeadline?: string | null;
  allottedDirectorCode?: string | null;
  goNoGoStatus?: string | null;
  qualificationStatus?: string | null;
  remarks1?: string | null;
  remarks2?: string | null;
  remarks3?: string | null;
  remarks4?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  documents?: Array<any>;
};

export default function TenderDetailTabs({
  tender,
  readOnly = false,
}: {
  tender: Tender;
  readOnly?: boolean;
}) {
  const router = useRouter();

  // editing mode (when true, fields are editable)
  const [editing, setEditing] = useState(!readOnly);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // form state (editable copy)
  const [form, setForm] = useState(() => mapTenderToForm(tender));

  // tab state
  const [tab, setTab] = useState<"basic" | "status" | "remarks">("basic");

  // keep form in sync when server prop changes
  useEffect(() => {
    setForm(mapTenderToForm(tender));
    // don't change editing state on external update
  }, [tender?.id]);

  // refresh documents when DocumentUploader notifies (simple router refresh)
  function onDocumentUploaded() {
    router.refresh();
  }

  // basic client validation before send
  function validate() {
    if (!form.companyName.trim()) {
      return "Company Name is required";
    }
    if (!form.tenderSubject.trim()) {
      return "Tender Subject is required";
    }
    if (!form.searchDate) {
      return "Search Date is required";
    }
    return null;
  }

  async function handleSave(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);

    if (readOnly) {
      setError("Archived tenders are read-only. Unarchive to edit.");
      return;
    }
    const v = validate();
    if (v) {
      setError(v);
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, any> = {};

      // Required / common fields
      payload.companyName = form.companyName;
      payload.tenderSubject = form.tenderSubject;
      payload.searchDate = form.searchDate;

      // Optional fields — ONLY include if value exists
      if (form.tenderNumber) payload.tenderNumber = form.tenderNumber;
      if (form.category) payload.categories = [form.category];
      if (form.location) payload.location = form.location;
      if (form.tenderPublishDate) payload.tenderPublishDate = form.tenderPublishDate;
      if (form.submissionDeadline) payload.submissionDeadline = form.submissionDeadline;

      if (form.allottedDirectorCode)
        payload.allottedDirectorCode = form.allottedDirectorCode;

      if (form.goNoGoStatus)
        payload.goNoGoStatus = form.goNoGoStatus;

      if (form.qualificationStatus)
        payload.qualificationStatus = form.qualificationStatus;

      // Remarks
      if (form.remarks1) payload.remarks1 = form.remarks1;
      if (form.remarks2) payload.remarks2 = form.remarks2;
      if (form.remarks3) payload.remarks3 = form.remarks3;
      if (form.remarks4) payload.remarks4 = form.remarks4;


      const res = await fetch(`/api/tenders/${tender.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));

        // Convert API error object into readable string
        let message = "Save failed";

        if (typeof j?.error === "string") {
          message = j.error;
        } else if (j?.error?.formErrors?.length) {
          message = j.error.formErrors.join(", ");
        } else if (j?.error?.fieldErrors) {
          const firstField = Object.values(j.error.fieldErrors)[0];
          if (Array.isArray(firstField)) {
            message = firstField[0];
          }
        }      

        setError(message);
        setSaving(false);
        return;
      }


      setEditing(false);
      // refresh server-rendered parts on page
      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Save failed");
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setForm(mapTenderToForm(tender));
    setEditing(false);
    setError(null);
  }

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">#{tender.id}</h1>
            <StatusBadge status={tender.goNoGoStatus} />
          </div>
          <div className="text-sm text-gray-600 mt-1">{tender.companyName}</div>
        </div>

        <div className="text-sm text-gray-600">
          Deadline: {formatDate(tender.submissionDeadline)}
        </div>
      </div>

      {/* Tabs */}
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

        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: main form area */}
            <div className="lg:col-span-2">
              {/* Basic Info */}
              {tab === "basic" && (
                <form onSubmit={handleSave} className="space-y-4">
                  <div className="bg-white rounded-md border p-6">
                    <h2 className="text-lg font-medium mb-4">Tender Information</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Company Name *</label>
                        <input
                          className="w-full border rounded px-3 py-2 bg-white text-sm"
                          value={form.companyName}
                          onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                          disabled={!editing}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Tender Number</label>
                        <input
                          className="w-full border rounded px-3 py-2 bg-white text-sm"
                          value={form.tenderNumber || ""}
                          onChange={(e) => setForm({ ...form, tenderNumber: e.target.value })}
                          disabled={!editing}
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-sm text-gray-600 block mb-1">Tender Subject *</label>
                        <textarea
                          rows={3}
                          className="w-full border rounded px-3 py-2 bg-white text-sm"
                          value={form.tenderSubject}
                          onChange={(e) => setForm({ ...form, tenderSubject: e.target.value })}
                          disabled={!editing}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Category</label>
                        <div className="flex gap-2">
                          <select
                            className="w-full border rounded px-3 py-2 text-sm"
                            value={form.category || ""}
                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                            disabled={!editing}
                          >
                            <option value="">Select category</option>
                            <option value="OIL_GAS">OIL & GAS</option>
                            <option value="PORT">PORT</option>
                            <option value="SHIPYARD">SHIPYARD</option>
                            <option value="MARITIME_BOARD">MARITIME BOARD</option>
                            <option value="EPC">EPC</option>
                            <option value="RESEARCH_OCEAN_TECH">RESEARCH & OCEAN TECH</option>
                            <option value="SHIPPING_COMPANY">SHIPPING COMPANY</option>
                            <option value="GOVT_DEFENCE">GOVT / DEFENCE</option>
                            <option value="INSURANCE">INSURANCE</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => alert("Add category (not implemented)")}
                            className="px-3 py-2 border rounded text-sm"
                            disabled={!editing}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Location</label>
                        <input
                          className="w-full border rounded px-3 py-2 bg-white text-sm"
                          value={form.location || ""}
                          onChange={(e) => setForm({ ...form, location: e.target.value })}
                          disabled={!editing}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Tender Publish Date</label>
                        <input
                          type="date"
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.tenderPublishDate || ""}
                          onChange={(e) => setForm({ ...form, tenderPublishDate: e.target.value })}
                          disabled={!editing}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Search Date *</label>
                        <input
                          type="date"
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.searchDate || ""}
                          onChange={(e) => setForm({ ...form, searchDate: e.target.value })}
                          disabled={!editing}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600 block mb-1">Submission Deadline</label>
                        <input
                          type="date"
                          className="w-full border rounded px-3 py-2 text-sm"
                          value={form.submissionDeadline || ""}
                          onChange={(e) => setForm({ ...form, submissionDeadline: e.target.value })}
                          disabled={!editing}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-4">
                    {!editing ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (readOnly) return;
                          setEditing(true);
                        }}
                        className="px-4 py-2 border rounded text-sm"
                      >
                        Edit
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleCancel}
                          className="px-4 py-2 border rounded text-sm"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={saving || readOnly}
                          className="px-4 py-2 bg-slate-800 text-white rounded text-sm"
                        >
                          {saving ? "Saving..." : "Save Changes"}
                        </button>
                      </>
                    )}
                  </div>

                  {error && <div className="text-sm text-red-600 mt-2">{String(error)}</div>}

                </form>
              )}

              {/* Status & Assignment */}
              {tab === "status" && (
                <div className="bg-white rounded-md border p-6">
                  <h2 className="text-lg font-medium mb-4">Status & Assignment</h2>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Allotted Director */}
                    <div>
                      <label className="text-sm text-gray-600 block mb-1">
                        Allotted Director
                      </label>
                      <select
                        className="w-full border rounded px-3 py-2 text-sm"
                        value={form.allottedDirectorCode || ""}
                        onChange={(e) =>
                          setForm({ ...form, allottedDirectorCode: e.target.value })
                        }
                        disabled={!editing}
                      >
                        <option value="">Select director</option>
                        <option value="GB">GB</option>
                        <option value="MS">MS</option>
                        <option value="PA">PA</option>
                        <option value="SM">SM</option>
                      </select>
                    </div>

                    {/* GO / NO-GO Status */}
                    <div>
                      <label className="text-sm text-gray-600 block mb-1">
                        GO / NO-GO Status *
                      </label>
                      <select
                        className="w-full border rounded px-3 py-2 text-sm"
                        value={form.goNoGoStatus || "MAYBE"}
                        onChange={(e) =>
                          setForm({ ...form, goNoGoStatus: e.target.value })
                        }
                        disabled={!editing}
                      >
                        <option value="GO">GO</option>
                        <option value="NO_GO">NO-GO</option>
                        <option value="MAYBE">MAYBE</option>
                        <option value="EVALUATE">EVALUATE</option>
                        <option value="BIDDING">BIDDING</option>
                        <option value="SUBMITTED">SUBMITTED</option>
                      </select>
                    </div>

                    {/* Qualification Status */}
                    <div>
                      <label className="text-sm text-gray-600 block mb-1">
                        Qualification Status
                      </label>
                      <select
                        className="w-full border rounded px-3 py-2 text-sm"
                        value={form.qualificationStatus || ""}
                        onChange={(e) =>
                          setForm({ ...form, qualificationStatus: e.target.value })
                        }
                        disabled={!editing}
                      >
                        <option value="">Select qualification</option>
                        <option value="QUALIFIED">Qualified</option>
                        <option value="QUALIFIED_JV">Qualified - Joint Venture</option>
                        <option value="NOT_QUALIFIED">Not Qualified</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-6">
                    {!editing ? (
                      <button
                        onClick={() => {
                          if (readOnly) return;
                          setEditing(true);
                        }}

                        className="px-4 py-2 border rounded text-sm"
                      >
                        Edit
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={handleCancel}
                          className="px-4 py-2 border rounded text-sm mr-3"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSave}
                          className="px-4 py-2 bg-slate-800 text-white rounded text-sm"
                          disabled={saving || readOnly}
                        >
                          {saving ? "Saving..." : "Save Changes"}
                        </button>
                      </>
                    )}
                  </div>

                  {error && <div className="text-sm text-red-600 mt-2">{error}</div>}
                </div>
              )}


              {/* Remarks */}
              {tab === "remarks" && (
                <div className="bg-white rounded-md border p-6">
                  <h2 className="text-lg font-medium mb-4">Remarks & Notes</h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-600 block mb-1">Remarks 1</label>
                      <textarea
                        rows={4}
                        className="w-full border rounded px-3 py-2 text-sm"
                        value={form.remarks1 || ""}
                        onChange={(e) => setForm({ ...form, remarks1: e.target.value })}
                        disabled={!editing}
                      />
                    </div>

                    <div>
                      <label className="text-sm text-gray-600 block mb-1">Remarks 2</label>
                      <textarea
                        rows={4}
                        className="w-full border rounded px-3 py-2 text-sm"
                        value={form.remarks2 || ""}
                        onChange={(e) => setForm({ ...form, remarks2: e.target.value })}
                        disabled={!editing}
                      />
                    </div>

                    <div>
                      <label className="text-sm text-gray-600 block mb-1">Remarks 3</label>
                      <textarea
                        rows={4}
                        className="w-full border rounded px-3 py-2 text-sm"
                        value={form.remarks3 || ""}
                        onChange={(e) => setForm({ ...form, remarks3: e.target.value })}
                        disabled={!editing}
                      />
                    </div>

                    <div>
                      <label className="text-sm text-gray-600 block mb-1">Remarks 4</label>
                      <textarea
                        rows={4}
                        className="w-full border rounded px-3 py-2 text-sm"
                        value={form.remarks4 || ""}
                        onChange={(e) => setForm({ ...form, remarks4: e.target.value })}
                        disabled={!editing}
                      />
                    </div>
                  </div>

                  <div className="mt-6">
                    {!editing ? (
                      <button
                        onClick={() => {
                          if (readOnly) return;
                          setEditing(true);
                        }}

                        className="px-4 py-2 border rounded text-sm"
                      >
                        Edit
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={handleCancel}
                          className="px-4 py-2 border rounded text-sm mr-3"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSave}
                          className="px-4 py-2 bg-slate-800 text-white rounded text-sm"
                          disabled={saving || readOnly}
                        >
                          {saving ? "Saving..." : "Save Changes"}
                        </button>
                      </>
                    )}
                  </div>

                  {error && <div className="text-sm text-red-600 mt-2">{error}</div>}
                </div>
              )}
            </div>

            {/* Right column */}
            <div className="space-y-4">
              <div className="bg-white rounded-md border p-4">
                <h4 className="font-semibold mb-3">Details</h4>
                <dl className="text-sm text-gray-700 space-y-2">
                  <div className="flex justify-between"><dt className="text-gray-500">Search Date</dt><dd className="font-medium">{formatDate(tender.searchDate)}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">Deadline</dt><dd className="font-medium">{formatDate(tender.submissionDeadline)}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">Category</dt><dd className="font-medium">{tender.categories?.[0] || "-"}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">Location</dt><dd className="font-medium">{tender.location || "-"}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">Created</dt><dd className="font-medium">{formatDate(tender.createdAt)}</dd></div>
                </dl>
              </div>

              <div className="bg-white rounded-md border p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold">Documents ({tender.documents?.length || 0})</h4>
                  <button
                    disabled={readOnly}
                    onClick={() => {
                      if (readOnly) return;
                      const el = document.querySelector(`#tender-doc-uploader-${tender.id}`);
                      if (el) (el as HTMLElement).scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                    className={`px-3 py-1 rounded text-sm ${
                      readOnly
                        ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                        : "bg-slate-800 text-white"
                    }`}
                  >
                    Upload
                  </button>

                </div>

                <div id={`tender-doc-uploader-${tender.id}`} className="mb-3">
                  {!readOnly && (
                    <DocumentUploader tenderId={tender.id} onUploaded={onDocumentUploaded} />
                  )}

                  {readOnly && (
                    <div className="text-sm text-gray-500">
                      Documents cannot be uploaded for archived tenders.
                    </div>
                  )}

                </div>

                <div>
                  {tender.documents && tender.documents.length === 0 && <div className="text-sm text-gray-500">No documents uploaded yet</div>}
                  {tender.documents && tender.documents.map((doc: any) => (
                    <div key={doc.id} className="flex items-center justify-between border-t py-2">
                      <div>
                        <div className="text-sm font-medium">{doc.fileName}</div>
                        <div className="text-xs text-gray-400">{new Date(doc.uploadedAt).toLocaleString()}</div>
                      </div>
                      <a className="text-sm text-blue-600 hover:underline" href={doc.fileUrl} target="_blank" rel="noreferrer">Open</a>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-md border p-4">
                <h4 className="font-semibold mb-3">Audit Log</h4>
                <div className="text-sm text-gray-500">No activity recorded yet</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ---------------- Helpers & small components ---------------- */

function TabButton({ active, children, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-3 text-sm ${active ? "bg-white border-b-2 border-slate-200" : "text-gray-500 bg-gray-50"}`}
    >
      {children}
    </button>
  );
}

function mapTenderToForm(t: Tender) {
  return {
    companyName: t.companyName || "",
    tenderNumber: t.tenderNumber || "",
    tenderSubject: t.tenderSubject || "",
    category: (t.categories && t.categories[0]) || "",
    location: t.location || "",

    tenderPublishDate: formatForInputDate(t.tenderPublishDate),
    searchDate: formatForInputDate(t.searchDate),
    submissionDeadline: formatForInputDate(t.submissionDeadline),

    allottedDirectorCode: t.allottedDirectorCode || "",
    goNoGoStatus: t.goNoGoStatus || "MAYBE",
    qualificationStatus: t.qualificationStatus || "",
    remarks1: t.remarks1 || "",
    remarks2: t.remarks2 || "",
    remarks3: t.remarks3 || "",
    remarks4: t.remarks4 || "",
  };
}


function formatDate(d?: Date | string | null) {
  if (!d) return "-";

  const date = typeof d === "string" ? new Date(d) : d;
  if (isNaN(date.getTime())) return "-";

  return date.toLocaleDateString();
}

function formatForInputDate(d?: Date | string | null) {
  if (!d) return "";

  const date = typeof d === "string" ? new Date(d) : d;
  if (isNaN(date.getTime())) return "";

  // format as yyyy-mm-dd for <input type="date" />
  return date.toISOString().split("T")[0];
}
