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
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-12 dark:bg-[#0B1120]">
      <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-center text-center">
          <Link href="/">
            <QCTutorLogo size={36} />
          </Link>
          <h1 className="mt-5 text-[22px] font-semibold">Reset Your Password</h1>
          <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
            Verify your email and issue a password reset token
          </p>
        </div>

        {info && (
          <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#EEF2FF] p-3 text-xs text-[#4F46E5] dark:border-slate-700 dark:bg-indigo-500/15 dark:text-indigo-200 break-all">
            {info}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/5 p-3 text-xs text-[#DC2626]">
            {error}
          </div>
        )}

        {step === "request" && (
          <form onSubmit={handleRequestToken} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Registered Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] py-2 pl-9 pr-3 text-[14px] dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#4F46E5] py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700"
            >
              Request Reset Token
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-[13px] font-medium">Reset Token</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] py-2 pl-9 pr-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium">New Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-[14px] dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#4F46E5] py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700"
            >
              Update Password
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="inline-flex rounded-lg bg-[#4F46E5] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700"
            >
              Return to Sign In
            </Link>
          </div>
        )}

        <p className="mt-5 text-center text-[13px] text-[#64748B]">
          <Link href="/login" className="text-[#4F46E5] hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
