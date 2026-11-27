"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Atom,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  FolderKanban,
  Lightbulb,
  PlayCircle,
  Sparkles,
  Trophy,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiRequest } from "@/lib/api";
import { DashboardData } from "@/types/quantum";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiRequest<DashboardData>("/progress/dashboard")
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (!authLoading && !user) {
    return (
      <AppShell title="Student Overview" subtitle="Sign in to track real Qiskit activity and mastery">
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-navy-800 dark:bg-navy-900">
          <Atom className="mx-auto h-12 w-12 text-sky-500" />
          <h2 className="mt-4 text-xl font-bold">Welcome to QCTutor</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Sign in or create a free student account to save quantum circuits, record Qiskit simulations, earn quiz mastery scores, and unlock personalized study recommendations.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
            >
              Create Account
            </Link>
            <Link
              href="/studio"
              className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-5 py-2.5 text-sm font-semibold text-sky-500"
            >
              Try Simulator Without Signing In
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const stats = data?.stats;

  return (
    <AppShell
      title={user ? `Welcome back, ${user.full_name}` : "Student Dashboard"}
      subtitle="Live metrics computed strictly from your completed lessons, quizzes, challenges, and simulations"
      actions={
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
        >
          <Atom className="h-4 w-4" /> Open Circuit Studio
        </Link>
      }
    >
      {loading || !data || !stats ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading your learning analytics...</div>
      ) : (
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/studio"
              className="flex items-center gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 hover:bg-sky-500/15 transition"
            >
              <Atom className="h-6 w-6 text-sky-400 shrink-0" />
              <div>
                <div className="text-sm font-bold">Quantum Circuit Studio</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Build & simulate with Qiskit</div>
              </div>
            </Link>
            <Link
              href="/tutor"
              className="flex items-center gap-3 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 hover:bg-violet-500/15 transition"
            >
              <Bot className="h-6 w-6 text-violet-400 shrink-0" />
              <div>
                <div className="text-sm font-bold">AI Quantum Tutor</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">RAG-grounded explanations</div>
              </div>
            </Link>
            <Link
              href={data.recommended_next_lesson ? `/learning/${data.recommended_next_lesson.slug}` : "/learning"}
              className="flex items-center gap-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 hover:bg-cyan-500/15 transition"
            >
              <BookOpen className="h-6 w-6 text-cyan-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-bold">Continue Learning</div>
                <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {data.recommended_next_lesson ? data.recommended_next_lesson.title : "All lessons explored!"}
                </div>
              </div>
            </Link>
            <Link
              href="/challenges"
              className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 hover:bg-emerald-500/15 transition"
            >
              <Trophy className="h-6 w-6 text-emerald-400 shrink-0" />
              <div>
                <div className="text-sm font-bold">Start Challenge</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Fidelity-graded puzzles</div>
              </div>
            </Link>
          </div>

          {/* Real KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {[
              { label: "Overall Progress", val: `${stats.overall_progress_pct}%`, color: "text-sky-500" },
              {
                label: "Completed Lessons",
                val: `${stats.completed_lessons}/${stats.total_lessons}`,
                color: "text-cyan-400",
              },
              {
                label: "Avg Quiz Score",
                val: stats.quiz_attempts_count > 0 ? `${stats.avg_quiz_score}%` : "0%",
                color: "text-violet-400",
              },
              {
                label: "Challenges Solved",
                val: `${stats.completed_challenges}/${stats.total_challenges}`,
                color: "text-emerald-400",
              },
              { label: "Saved Circuits", val: String(stats.saved_circuits), color: "text-amber-400" },
              { label: "Simulations Run", val: String(stats.total_simulations), color: "text-rose-400" },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-navy-800 dark:bg-navy-900"
              >
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{kpi.label}</div>
                <div className={`mt-1 font-mono text-2xl font-bold ${kpi.color}`}>{kpi.val}</div>
              </div>
            ))}
          </div>

          {/* Topic Mastery Chart + Personalized Recommendations */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold">Topic Mastery Breakdown</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Computed from lesson completion (35%), quiz accuracy (40%), and challenges (25%)
                  </p>
                </div>
                <Link href="/progress" className="text-xs font-semibold text-sky-500 hover:underline">
                  Full Report
                </Link>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.topic_mastery.map((m) => ({
                      topic: m.topic_title.split("&")[0].trim(),
                      mastery: m.mastery_score,
                    }))}
                    margin={{ top: 10, right: 12, left: -16, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                    <XAxis dataKey="topic" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#091024",
                        borderColor: "#1b2e5e",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "#f8fafc",
                      }}
                    />
                    <Bar dataKey="mastery" name="Mastery (%)" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="h-4 w-4 text-amber-400" />
                <h2 className="text-base font-bold">Personalized Recommendations</h2>
              </div>
              <div className="space-y-2.5">
                {data.recommendations.map((rec, i) => (
                  <Link
                    key={i}
                    href={rec.target_url}
                    className="block rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-sky-500 transition dark:border-navy-800 dark:bg-navy-950"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-sky-500">{rec.title}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    </div>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-200">{rec.message}</p>
                    <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                      Why: {rec.reason}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Circuits, Activities, Achievements */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FolderKanban className="h-4 w-4 text-sky-500" />
                  <h2 className="text-sm font-bold">Recent Saved Circuits</h2>
                </div>
                <Link href="/circuits" className="text-xs text-sky-500 hover:underline">
                  View all
                </Link>
              </div>
              {data.recent_circuits.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No saved circuits yet. Build one in Circuit Studio!</p>
              ) : (
                <div className="space-y-2">
                  {data.recent_circuits.map((c) => (
                    <Link
                      key={c.id}
                      href={`/studio?circuitId=${c.id}`}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 text-xs hover:border-sky-500 dark:border-navy-800"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{c.name}</div>
                        <div className="text-[11px] text-slate-500">{c.num_qubits} qubits</div>
                      </div>
                      <PlayCircle className="h-4 w-4 text-sky-500 shrink-0" />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-bold">Recent Activity</h2>
              </div>
              {data.recent_activities.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No activity recorded yet. Complete a lesson, quiz, or simulation!
                </p>
              ) : (
                <div className="space-y-2">
                  {data.recent_activities.map((a, i) => (
                    <Link
                      key={i}
                      href={a.url}
                      className="block rounded-xl border border-slate-200 p-2.5 text-xs hover:border-sky-500 dark:border-navy-800"
                    >
                      <div className="font-medium truncate">{a.title}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {a.timestamp ? new Date(a.timestamp).toLocaleString() : ""}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center gap-2 mb-3">
                <Award className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-bold">Achievements</h2>
              </div>
              <div className="space-y-2">
                {data.achievements.map((ach) => (
                  <div
                    key={ach.id}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-xs ${
                      ach.unlocked
                        ? "border-emerald-500/40 bg-emerald-500/10"
                        : "border-slate-200 opacity-60 dark:border-navy-800"
                    }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        ach.unlocked ? "text-emerald-400" : "text-slate-400"
                      }`}
                    />
                    <div>
                      <div className="font-semibold">{ach.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {ach.description}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
