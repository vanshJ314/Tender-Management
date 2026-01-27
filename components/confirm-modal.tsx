// src/components/confirm-modal.tsx
"use client";
import React, { useEffect } from "react";

type Props = {
  open: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => Promise<void> | void;
  onCancel: () => void;
  loading?: boolean;
  // optional: allow closing by clicking backdrop
  closeOnBackdrop?: boolean;
};

export default function ConfirmModal({
  open,
  title = "Confirm",
  description = "Are you sure?",
  confirmLabel = "Yes",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  loading = false,
  closeOnBackdrop = true,
}: Props) {
  // prevent background scroll when modal open
  useEffect(() => {
    if (open) {
      const original = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={() => {
          if (!loading && closeOnBackdrop) onCancel();
        }}
        aria-hidden
      />

      {/* panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        className="relative bg-white rounded-lg shadow-lg max-w-xl w-full p-6 z-10"
      >
        <h3 id="confirm-modal-title" className="text-lg font-semibold">
          {title}
        </h3>

        <p className="mt-2 text-sm text-gray-600">{description}</p>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            className="px-3 py-2 rounded border bg-white text-sm"
            onClick={() => {
              if (!loading) onCancel();
            }}
            disabled={loading}
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            className="px-3 py-2 rounded bg-red-600 text-white text-sm disabled:opacity-60"
            onClick={() => {
              if (!loading) {
                const result = onConfirm();
                // allow onConfirm to return a promise — caller handles loading state
                return result;
              }
            }}
            disabled={loading}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
