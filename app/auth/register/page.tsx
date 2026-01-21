// src/app/auth/register/page.tsx
"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const j = await res.json();
      if (!res.ok) {
        setError(j?.error || "Registration failed");
        setLoading(false);
        return;
      }

      // Auto-sign-in after registration: redirect to login page with success message
      router.push("/auth/login?registered=1");
    } catch (err) {
      setError("Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-xl shadow-md w-[420px]">
        <h1 className="text-xl font-semibold mb-4">Create account</h1>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="block text-sm">Full name</label>
            <input className="w-full border rounded px-3 py-2" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div>
            <label className="block text-sm">Email</label>
            <input className="w-full border rounded px-3 py-2" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div>
            <label className="block text-sm">Password</label>
            <input className="w-full border rounded px-3 py-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            <div className="text-xs text-gray-400 mt-1">Use a strong password (at least 8 characters)</div>
          </div>

          {error && <div className="text-sm text-red-600">{error}</div>}

          <div>
            <button disabled={loading} className="w-full px-4 py-2 bg-indigo-600 text-white rounded">
              {loading ? "Creating..." : "Create account"}
            </button>
          </div>

          <div className="text-sm text-gray-500">
            Already have an account? <a href="/auth/login" className="text-blue-600">Sign in</a>
          </div>
        </form>
      </div>
    </div>
  );
}
