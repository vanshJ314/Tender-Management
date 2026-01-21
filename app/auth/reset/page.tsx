// src/app/auth/reset/page.tsx
"use client";
import React, { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";

export default function ResetPage() {
  const sp = useSearchParams();
  const router = useRouter();

  const initialToken = sp.get("token") || "";
  const initialEmail = sp.get("email") || "";

  const [token, setToken] = useState(initialToken);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setToken(initialToken);
    setEmail(initialEmail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, newPassword: password }),
      });

      const j = await res.json();
      if (!res.ok) {
        setError(j?.error || "Reset failed");
        setLoading(false);
        return;
      }

      setMessage("Password reset successfully. Redirecting to login...");
      setTimeout(() => router.push("/auth/login"), 2000);
    } catch (err) {
      setError("Reset failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-xl shadow-md w-[420px]">
        <h1 className="text-xl font-semibold mb-4">Reset password</h1>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="block text-sm">Email</label>
            <input className="w-full border rounded px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div>
            <label className="block text-sm">Reset token</label>
            <input className="w-full border rounded px-3 py-2" value={token} onChange={(e) => setToken(e.target.value)} required />
            <div className="text-xs text-gray-400 mt-1">This token was sent to your email. You can also use the reset link.</div>
          </div>

          <div>
            <label className="block text-sm">New password</label>
            <input className="w-full border rounded px-3 py-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>

          <div>
            <label className="block text-sm">Confirm password</label>
            <input className="w-full border rounded px-3 py-2" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </div>

          {error && <div className="text-sm text-red-600">{error}</div>}
          {message && <div className="text-sm text-green-600">{message}</div>}

          <div>
            <button disabled={loading} className="w-full px-4 py-2 bg-indigo-600 text-white rounded">
              {loading ? "Saving..." : "Reset password"}
            </button>
          </div>

          <div className="text-sm text-gray-500">
            Back to <a href="/auth/login" className="text-blue-600">Sign in</a>
          </div>
        </form>
      </div>
    </div>
  );
}
