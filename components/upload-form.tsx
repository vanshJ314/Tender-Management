// src/components/upload-form.tsx
"use client";
import React, { useState } from "react";

type Props = {
  tenderId: string;
  onUploaded?: () => void;
};

export default function UploadForm({ tenderId, onUploaded }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return setError("Select a file");

    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch(`/api/tenders/${tenderId}/documents`, {
        method: "POST",
        body: fd,
        credentials: "same-origin",
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j?.error || "Upload failed");
        setLoading(false);
        return;
      }

      setFile(null);
      onUploaded?.();
    } catch (err: any) {
      setError("Upload failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <label className="block text-sm font-medium">Upload document</label>
      <input type="file" onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)} className="block" />
      {error && <div className="text-sm text-red-600">{error}</div>}
      <div>
        <button type="submit" className="mt-2 px-3 py-1 bg-blue-600 text-white rounded disabled:opacity-50" disabled={loading}>
          {loading ? "Uploading..." : "Upload"}
        </button>
      </div>
    </form>
  );
}
