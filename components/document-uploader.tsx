// src/components/document-uploader.tsx
"use client";
import React, { useRef, useState } from "react";
import { loadGooglePicker } from "@/lib/google-picker"; // keep if exists

type Props = {
  tenderId: string;
  onUploaded?: () => void;
};

export default function DocumentUploader({ tenderId, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [source, setSource] = useState<"DEVICE" | "DRIVE" | "LINK">("DEVICE");
  const [file, setFile] = useState<File | null>(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkName, setLinkName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_API_KEY;
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  function openFilePicker() {
    inputRef.current?.click();
  }

  async function uploadFile() {
    if (!file) {
      setError("Please select a file first");
      return;
    }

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
        return;
      }

      setFile(null);
      onUploaded?.();
    } catch (err) {
      console.error(err);
      setError("Upload failed");
    } finally {
      setLoading(false);
    }
  }

  async function addExternalLink() {
    if (!linkUrl) {
      setError("Please enter a link URL");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/tenders/${tenderId}/documents/link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          fileName: linkName || linkUrl.split("/").pop() || "external-link",
          fileUrl: linkUrl,
        }),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j?.error || "Add link failed");
        return;
      }

      setLinkUrl("");
      setLinkName("");
      onUploaded?.();
    } catch (err) {
      console.error(err);
      setError("Add link failed");
    } finally {
      setLoading(false);
    }
  }

  async function openDrivePicker() {
    if (!apiKey || !clientId) {
      setError("Google Drive integration is not configured yet.");
      return;
    }

    try {
      setError(null);
      await loadGooglePicker(apiKey, clientId);

      const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "https://www.googleapis.com/auth/drive.readonly",
        callback: async (tokenResponse: any) => {
          const accessToken = tokenResponse.access_token;

          const picker = new (window as any).google.picker.PickerBuilder()
            .addView((window as any).google.picker.ViewId.DOCS)
            .setOAuthToken(accessToken)
            .setDeveloperKey(apiKey)
            .setCallback(async (data: any) => {
              if (data.action === (window as any).google.picker.Action.PICKED) {
                const picked = data.docs[0];

                await fetch(`/api/tenders/${tenderId}/documents/link`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  credentials: "same-origin",
                  body: JSON.stringify({
                    fileName: picked.name,
                    fileUrl: `https://drive.google.com/file/d/${picked.id}/view`,
                  }),
                });

                onUploaded?.();
              }
            })
            .build();

          picker.setVisible(true);
        },
      });

      tokenClient.requestAccessToken();
    } catch (err) {
      console.error(err);
      setError("Failed to open Google Drive picker");
    }
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium">Document source</label>

      <div className="flex gap-2">
        <button type="button" onClick={() => setSource("DEVICE")} className={`px-3 py-1 border rounded ${source === "DEVICE" ? "bg-blue-600 text-white" : "bg-white"}`}>Device</button>
        <button type="button" onClick={() => setSource("DRIVE")} className={`px-3 py-1 border rounded ${source === "DRIVE" ? "bg-blue-600 text-white" : "bg-white"}`}>Google Drive</button>
        <button type="button" onClick={() => setSource("LINK")} className={`px-3 py-1 border rounded ${source === "LINK" ? "bg-blue-600 text-white" : "bg-white"}`}>External Link</button>
      </div>

      {/* DEVICE UPLOAD */}
      {source === "DEVICE" && (
        <div className="space-y-2">
          <input ref={inputRef} type="file" className="hidden" onChange={(e) => { if (e.target.files && e.target.files.length > 0) { setFile(e.target.files[0]); setError(null); } }} />

          <div className="flex items-center gap-2">
            <button type="button" onClick={openFilePicker} className="px-3 py-1 border rounded hover:bg-gray-50">Browse file</button>
            {file && <div className="text-sm text-gray-700 truncate max-w-[300px]">{file.name}</div>}
          </div>

          <button type="button" onClick={uploadFile} disabled={loading} className="px-3 py-1 bg-indigo-600 text-white rounded">
            {loading ? "Uploading..." : "Upload"}
          </button>
        </div>
      )}

      {/* DRIVE */}
      {source === "DRIVE" && (
        <div className="space-y-2">
          <button type="button" onClick={openDrivePicker} className="px-4 py-2 bg-green-600 text-white rounded">Select from Google Drive</button>
          <div className="text-sm text-gray-500">A Google Drive window will open to select a file (if configured).</div>
        </div>
      )}

      {/* EXTERNAL LINK */}
      {source === "LINK" && (
        <div className="space-y-2">
          <label className="block text-sm">Link URL</label>
          <input className="w-full border rounded p-2" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://..." />
          <label className="block text-sm">Display name (optional)</label>
          <input className="w-full border rounded p-2" value={linkName} onChange={(e) => setLinkName(e.target.value)} placeholder="Tender_Details.pdf" />
          <button type="button" onClick={addExternalLink} disabled={loading} className="px-3 py-1 bg-indigo-600 text-white rounded">{loading ? "Adding..." : "Add link"}</button>
        </div>
      )}

      {error && <div className="text-sm text-red-600">{error}</div>}
    </div>
  );
}
