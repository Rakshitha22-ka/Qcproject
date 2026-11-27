"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Moon, Settings as SettingsIcon, Sun } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { useTheme } from "@/components/ui/ThemeProvider";
import { apiRequest } from "@/lib/api";
import { UserProfile } from "@/types/quantum";

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const [fullName, setFullName] = useState("");
  const [skillLevel, setSkillLevel] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [learningGoal, setLearningGoal] = useState("");
  const [tutorMode, setTutorMode] = useState<UserProfile["preferred_tutor_mode"]>("simply");
  const [savedBanner, setSavedBanner] = useState(false);
  const [health, setHealth] = useState<{
    qiskit_version: string;
    qiskit_aer_version: string;
    database_mode: string;
    llm_configured: boolean;
    llm_provider?: string;
    llm_model?: string;
    llm_status_detail?: string | null;
    embedding_model?: string;
    vector_store?: string;
    rag_chunks_indexed: number;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setSkillLevel(user.skill_level);
      setLearningGoal(user.learning_goal);
      setTutorMode(user.preferred_tutor_mode);
    }
  }, [user]);

  useEffect(() => {
    apiRequest<typeof health>("/health")
      .then(setHealth)
      .catch(() => { });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/auth/me", {
      method: "PATCH",
      body: JSON.stringify({
        full_name: fullName,
        skill_level: skillLevel,
        learning_goal: learningGoal,
        preferred_tutor_mode: tutorMode,
      }),
    });
    await refreshUser();
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  return (
    <AppShell title="Settings" subtitle="Manage your account preferences, theme, and system status">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Theme Card */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-[16px] font-semibold mb-3">Theme Preference</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-[13px] font-semibold ${theme === "light"
                ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]"
                : "border-[#E2E8F0] text-[#64748B] dark:border-slate-700 dark:text-slate-300"
                }`}
            >
              <Sun className="h-4 w-4" /> Light Theme (Default)
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-[13px] font-semibold ${theme === "dark"
                ? "border-[#4F46E5] bg-indigo-500/15 text-indigo-300"
                : "border-[#E2E8F0] text-[#64748B] dark:border-slate-700 dark:text-slate-300"
                }`}
            >
              <Moon className="h-4 w-4" /> Dark Theme
            </button>
          </div>
        </div>

        {/* Profile Form */}
        {user ? (
          <form
            onSubmit={handleSave}
            className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">Student Profile</h2>
              {savedBanner && (
                <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#16A34A]">
                  <Check className="h-4 w-4" /> Saved
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Email</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500 dark:border-navy-800 dark:bg-navy-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Skill Level</label>
                <select
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value as "beginner" | "intermediate" | "advanced")}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Preferred AI Tutor Mode</label>
                <select
                  value={tutorMode}
                  onChange={(e) =>
                    setTutorMode(e.target.value as UserProfile["preferred_tutor_mode"])
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
                >
                  <option value="simply">Explain Simply (Beginner Default)</option>
                  <option value="step_by_step">Step by Step</option>
                  <option value="example">Show an Example</option>
                  <option value="mathematics">Show the Mathematics</option>
                  <option value="circuit">Generate a Circuit</option>
                  <option value="practice_question">Quiz Me</option>
                  <option value="beginner">Beginner (Legacy)</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="mathematical">Mathematical</option>
                  <option value="examples">Explain with Examples</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Learning Goal</label>
              <input
                type="text"
                value={learningGoal}
                onChange={(e) => setLearningGoal(e.target.value)}
                placeholder="e.g. Build Grover's algorithm and understand quantum error correction"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
              />
            </div>

            <button
              type="submit"
              className="rounded-lg bg-[#4F46E5] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-indigo-700"
            >
              Save Settings
            </button>
          </form>
        ) : (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 text-center dark:border-slate-800 dark:bg-slate-900">
            <SettingsIcon className="mx-auto h-8 w-8 text-[#4F46E5]" />
            <p className="mt-2 text-[14px]">Sign in to edit your profile preferences.</p>
            <Link href="/login" className="mt-3 inline-flex rounded-lg bg-[#4F46E5] px-4 py-2 text-[13px] font-semibold text-white">
              Sign In
            </Link>
          </div>
        )}

        {/* System Diagnostics */}
        {health && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 text-xs space-y-2">
            <h2 className="text-base font-bold mb-2">System & Engine Status</h2>
            <div className="flex justify-between">
              <span className="text-slate-500">Quantum Simulation Backend</span>
              <span className="font-mono font-semibold text-emerald-400">
                Qiskit {health.qiskit_version} / Aer {health.qiskit_aer_version}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Database & Auth Mode</span>
              <span className="font-mono font-semibold text-sky-400">
                {health.database_mode === "supabase" ? "Supabase PostgreSQL (Cloud)" : "SQLite Local Dev Mode"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">AI Tutor LLM Status</span>
              <span className="font-mono font-semibold">
                {health.llm_configured && health.llm_model
                  ? `${health.llm_provider}: ${health.llm_model}`
                  : health.llm_status_detail || "Retrieval-Only Mode (Add GEMINI_API_KEY to backend/.env)"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">RAG Vector Index</span>
              <span className="font-mono font-semibold">
                {health.rag_chunks_indexed} chunks ({health.vector_store || "FAISS"} / {health.embedding_model || "BAAI/bge-small-en-v1.5"})
              </span>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
