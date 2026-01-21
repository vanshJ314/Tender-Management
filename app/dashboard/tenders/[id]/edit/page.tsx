"use client";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

export default function EditTenderPage() {
  const { id } = useParams();
  const router = useRouter();

  const [form, setForm] = useState<any>({
    companyName: "",
    tenderSubject: "",
    tenderPublishDate: "",
    tenderNumber: "",
    searchDate: "",
    submissionDeadline: "",
    categories: [],
    allottedDirectorCode: "",
    searchById: "",
    qualificationStatus: "",
    remarks1: "",
    goNoGoStatus: "",
  });

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/tenders/${id}`, { credentials: "same-origin" });
      if (!res.ok) return;
      const j = await res.json();
      
      setForm({
        companyName: j.companyName || "",
        tenderSubject: j.tenderSubject || "",
        tenderPublishDate: j.tenderPublishDate ? j.tenderPublishDate.substring(0, 10) : "",
        tenderNumber: j.tenderNumber || "",
        searchDate: j.searchDate ? j.searchDate.substring(0, 10) : "",
        submissionDeadline: j.submissionDeadline ? j.submissionDeadline.substring(0, 10) : "",
        categories: j.categories || [],
        searchById: j.searchBy?.id || "",
        remarks1: j.remarks1 || "",
        allottedDirectorCode: j.allottedDirectorCode ?? "",
        qualificationStatus: j.qualificationStatus ?? "",
        goNoGoStatus: j.goNoGoStatus ?? "",
      });
    }
    load();
  }, [id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      ...form,

      // convert UI empty values → DB null
      allottedDirectorCode: form.allottedDirectorCode || null,
      qualificationStatus: form.qualificationStatus || null,
      goNoGoStatus: form.goNoGoStatus || null,
    };



    const res = await fetch(`/api/tenders/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin",
    });

    if (!res.ok) {
      const j = await res.json();
      alert("Error: " + (j?.error?.message || JSON.stringify(j)));
      return;
    }

    router.push(`/dashboard/tenders/${id}`);
  }

  function toggleCategory(value: string) {
    setForm((s: any) => ({
      ...s,
      categories: s.categories.includes(value)
        ? s.categories.filter((x: string) => x !== value)
        : [...s.categories, value],
    }));
  }

  return (
    <div className="p-6 max-w-3xl">
      <h1 className="text-2xl font-semibold mb-4">Edit Tender</h1>

      <form onSubmit={submit} className="space-y-4">

        {/* Company */}
        <div>
          <label className="block text-sm font-medium">Company</label>
          <input
            className="border rounded p-2 w-full"
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
          />
        </div>

        {/* Subject */}
        <div>
          <label className="block text-sm font-medium">Subject</label>
          <input
            className="border rounded p-2 w-full"
            value={form.tenderSubject}
            onChange={(e) => setForm({ ...form, tenderSubject: e.target.value })}
          />
        </div>

        {/* Publish Date, Tender No, Search Date */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-sm font-medium">Publish Date</label>
            <input
              type="date"
              className="border rounded p-2 w-full"
              value={form.tenderPublishDate}
              onChange={(e) =>
                setForm({ ...form, tenderPublishDate: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Tender Number</label>
            <input
              className="border rounded p-2 w-full"
              value={form.tenderNumber}
              onChange={(e) =>
                setForm({ ...form, tenderNumber: e.target.value })
              }
            />
          </div>

          {/* GO / NO-GO Status */}
          <div>
            <label className="block text-sm font-medium">
              GO / NO-GO Status
            </label>

            <select
              className="border rounded p-2 w-full"
              value={form.goNoGoStatus}
              onChange={(e) =>
                setForm({ ...form, goNoGoStatus: e.target.value })
              }
            >
              <option value="">Select Status</option>
              <option value="GO">GO</option>
              <option value="NO_GO">NO-GO</option>
              <option value="MAYBE">MAYBE</option>
              <option value="EVALUATE">EVALUATE</option>
              <option value="BIDDING">BIDDING</option>
              <option value="SUBMITTED">SUBMITTED</option>
            </select>
          </div>


          <div>
            <label className="block text-sm font-medium">Search Date</label>
            <input
              type="date"
              className="border rounded p-2 w-full"
              value={form.searchDate}
              onChange={(e) =>
                setForm({ ...form, searchDate: e.target.value })
              }
            />
          </div>
        </div>

        {/* Submission Deadline */}
        <div>
          <label className="block text-sm font-medium">Submission Deadline</label>
          <input
            type="date"
            className="border rounded p-2 w-full"
            value={form.submissionDeadline}
            onChange={(e) =>
              setForm({ ...form, submissionDeadline: e.target.value })
            }
          />
        </div>

        {/* Categories */}
        <div>
          <label className="block text-sm font-medium">Categories</label>
          <div className="flex gap-2 flex-wrap mt-2">
            {[
              "PORT",
              "OIL_GAS",
              "SHIPYARD",
              "MARITIME_BOARD",
              "EPC",
              "RESEARCH_OCEAN_TECH",
              "SHIPPING_COMPANY",
              "GOVT_DEFENCE",
              "INSURANCE",
            ].map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => toggleCategory(c)}
                className={`px-2 py-1 border rounded ${
                  form.categories?.includes(c)
                    ? "bg-blue-600 text-white"
                    : "bg-white"
                }`}
              >
                {c.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            className="px-4 py-2 bg-indigo-600 text-white rounded"
            type="submit"
          >
            Save
          </button>
          <button
            type="button"
            className="px-4 py-2 border rounded"
            onClick={() => window.history.back()}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
