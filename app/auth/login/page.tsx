"use client";

import { signIn } from "next-auth/react";
import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const sp = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (sp.get("registered")) {
      setMsg("Account created successfully. Please sign in.");
    }
    if (sp.get("reset")) {
      setMsg("Password reset successful. Please sign in.");
    }
  }, [sp]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    const result = await signIn("credentials", {
      redirect: false,
      email,
      password,
    });

    if (!result) {
      setMsg("Login failed");
      return;
    }

    if (result.error) {
      setMsg("Invalid email or password");
      return;
    }

    router.push("/dashboard");
  }

  async function handleForgotPassword() {
    if (!email) {
      setMsg("Please enter your email to reset password.");
      return;
    }

    try {
      await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      setMsg("If an account exists, a reset email has been sent.");
    } catch {
      setMsg("Failed to send reset email.");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-xl shadow-md w-[420px]">
        <h1 className="text-xl font-semibold mb-4">Tender Management Login</h1>

        {msg && (
          <div className="mb-3 text-sm text-center text-gray-700 bg-gray-100 p-2 rounded">
            {msg}
          </div>
        )}

        <form onSubmit={handleSignIn} className="space-y-3">
          <div>
            <label className="block text-sm">Email</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
            />
          </div>

          <div>
            <label className="block text-sm">Password</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              required
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="submit"
              className="w-full px-4 py-2 bg-indigo-600 text-white rounded"
            >
              Login
            </button>
          </div>

          <div className="flex justify-between text-sm mt-2">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-blue-600 hover:underline"
            >
              Forgot password?
            </button>

            <a
              href="/auth/register"
              className="text-blue-600 hover:underline"
            >
              Create account
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}
