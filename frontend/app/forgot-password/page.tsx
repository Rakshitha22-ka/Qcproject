"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound, Mail } from "lucide-react";
import { QCTutorLogo } from "@/components/ui/QCTutorLogo";
import { apiRequest } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string; dev_reset_token?: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      if (res.dev_reset_token) {
        setToken(res.dev_reset_token);
        setInfo(`Local Dev Mode reset token issued: ${res.dev_reset_token}`);
      } else {
        setInfo(res.message);
      }
      setStep("reset");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, token, new_password: newPassword }),
      });
      setInfo(res.message);
      setStep("done");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-navy-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl dark:border-navy-800 dark:bg-navy-900">
        <div className="flex flex-col items-center text-center">
          <Link href="/">
            <QCTutorLogo size={36} />
          </Link>
          <h1 className="mt-5 text-xl font-bold">Reset Your Password</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Verify your email and issue a password reset token
          </p>
        </div>

        {info && (
          <div className="mt-4 rounded-xl border border-sky-500/40 bg-sky-500/10 p-3 text-xs text-sky-600 dark:text-sky-300 break-all">
            {info}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-500">
            {error}
          </div>
        )}

        {step === "request" && (
          <form onSubmit={handleRequestToken} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Registered Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-navy-700 dark:bg-navy-950"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
            >
              Request Reset Token
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Reset Token</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 font-mono text-xs dark:border-navy-700 dark:bg-navy-950"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">New Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
            >
              Update Password
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="inline-flex rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
            >
              Return to Sign In
            </Link>
          </div>
        )}

        <p className="mt-5 text-center text-xs text-slate-500">
          <Link href="/login" className="text-sky-500 hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
