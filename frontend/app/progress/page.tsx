"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronDown, RefreshCw, TrendingUp } from "lucide-react";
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
import { DashboardData, RecommendationItem, TopicMasteryItem } from "@/types/quantum";

interface ProgressSummaryResponse {
  stats: {
    overall_progress_pct: number;
    completed_lessons: number;
    total_lessons: number;
    avg_quiz_score: number;
    completed_challenges: number;
    total_challenges: number;
    saved_circuits: number;
    total_simulations: number;
  };
  topic_mastery: TopicMasteryItem[];
  weak_topics: TopicMasteryItem[];
  strong_topics: TopicMasteryItem[];
  unexplored_topics: TopicMasteryItem[];
  recommendations: RecommendationItem[];
  achievements: { id: string; title: string; description: string; unlocked: boolean }[];
}

export default function ProgressPage() {
  const { user, loading: authLoading } = useAuth();
  const [summary, setSummary] = useState<ProgressSummaryResponse | null>(null);
  const [dash, setDash] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiRequest<ProgressSummaryResponse>("/progress/summary"),
      apiRequest<DashboardData>("/progress/dashboard"),
    ])
      .then(([sumRes, dashRes]) => {
        setSummary(sumRes);
        setDash(dashRes);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  const handleRefresh = async () => {
    await apiRequest("/progress/recommendations/refresh", { method: "POST" });
    load();
  };

  return (
    <AppShell
      title="My Progress"
      subtitle="Real statistics across your lessons, quizzes, challenges, and Qiskit circuits"
      actions={
        user ? (
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Stats
          </button>
        ) : undefined
      }
    >
      {!authLoading && !user ? (
        <div className="mx-auto max-w-lg rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <TrendingUp className="mx-auto h-10 w-10 text-[#4F46E5]" />
          <h2 className="mt-3 text-[20px] font-semibold">Sign In to Track Progress</h2>
          <p className="mt-1 text-[14px] text-[#64748B]">
            Your completed lessons, quiz averages, challenges, and saved circuits sync automatically.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex rounded-lg bg-[#4F46E5] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700"
          >
            Sign In
          </Link>
        </div>
      ) : loading || !summary ? (
        <div className="py-12 text-center text-[15px] text-[#64748B]">Loading your progress...</div>
      ) : (
        <div className="space-y-6">
          {/* 4 Summary Numbers */}
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="text-[13px] text-[#64748B]">Overall Progress</div>
              <div className="mt-1 text-[24px] font-bold text-[#4F46E5]">{summary.stats.overall_progress_pct}%</div>
            </div>
            <div>
              <div className="text-[13px] text-[#64748B]">Lessons Completed</div>
              <div className="mt-1 text-[24px] font-bold text-[#0F172A] dark:text-white">
                {summary.stats.completed_lessons} / {summary.stats.total_lessons}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-[#64748B]">Quiz Average</div>
              <div className="mt-1 text-[24px] font-bold text-[#0F172A] dark:text-white">
                {dash && dash.stats.quiz_attempts_count > 0 ? `${summary.stats.avg_quiz_score}%` : "—"}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-[#64748B]">Challenges Solved</div>
              <div className="mt-1 text-[24px] font-bold text-[#16A34A]">
                {summary.stats.completed_challenges} / {summary.stats.total_challenges}
              </div>
            </div>
          </div>

          {/* Topic Mastery */}
          <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="text-[20px] font-semibold text-[#0F172A] dark:text-white">Topic Mastery</h2>
            <div className="space-y-3">
              {summary.topic_mastery.map((m) => (
                <div key={m.topic_id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="font-medium text-[#0F172A] dark:text-white">{m.topic_title}</span>
                    <span className="font-mono font-semibold text-[#4F46E5] dark:text-indigo-400">
                      {m.mastery_score}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#4F46E5] transition-all"
                      style={{ width: `${m.mastery_score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <details className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 mt-4">
              <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-[14px] font-semibold text-[#0F172A] dark:text-white">
                <span>Detailed Analytics & Breakdown</span>
                <ChevronDown className="h-4 w-4 text-[#64748B]" />
              </summary>
              <div className="border-t border-[#E2E8F0] p-4 space-y-5 dark:border-slate-800">
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary.topic_mastery.map((m) => ({
                        topic: m.topic_title.split("&")[0].trim(),
                        mastery: m.mastery_score,
                      }))}
                      margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                      <XAxis dataKey="topic" tick={{ fontSize: 11, fill: "#64748B" }} interval={0} angle={-10} textAnchor="end" height={45} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748B" }} unit="%" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0F172A",
                          borderColor: "#334155",
                          borderRadius: "8px",
                          fontSize: "12px",
                          color: "#f8fafc",
                        }}
                      />
                      <Bar dataKey="mastery" name="Mastery (%)" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 text-[13px]">
                  <div className="rounded-lg bg-[#F8FAFC] p-3 dark:bg-slate-800/50">
                    <div className="font-semibold text-[#16A34A]">Strong</div>
                    <div className="mt-1 text-[#64748B]">
                      {summary.strong_topics.length ? summary.strong_topics.map((t) => t.topic_title).join(", ") : "Keep practicing"}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#F8FAFC] p-3 dark:bg-slate-800/50">
                    <div className="font-semibold text-[#DC2626]">Needs Review</div>
                    <div className="mt-1 text-[#64748B]">
                      {summary.weak_topics.length ? summary.weak_topics.map((t) => t.topic_title).join(", ") : "None"}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#F8FAFC] p-3 dark:bg-slate-800/50">
                    <div className="font-semibold text-[#0F172A] dark:text-white">Simulations & Saved Circuits</div>
                    <div className="mt-1 text-[#64748B]">
                      {summary.stats.total_simulations} runs • {summary.stats.saved_circuits} circuits saved
                    </div>
                  </div>
                </div>
              </div>
            </details>
          </section>

          {/* Achievements, Activity, Recommendations */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
              <h2 className="text-[18px] font-semibold">Achievements</h2>
              <div className="space-y-2.5">
                {summary.achievements.map((a) => (
                  <div key={a.id} className="flex items-start gap-2.5 text-[13px]">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 mt-0.5 ${a.unlocked ? "text-[#16A34A]" : "text-slate-300 dark:text-slate-600"}`}
                    />
                    <div>
                      <div className={a.unlocked ? "font-semibold text-[#0F172A] dark:text-white" : "text-[#64748B]"}>
                        {a.title}
                      </div>
                      <div className="text-[12px] text-[#64748B]">{a.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
              <h2 className="text-[18px] font-semibold">Recent Activity</h2>
              {!dash || dash.recent_activities.length === 0 ? (
                <p className="text-[14px] text-[#64748B]">No recent activity recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {dash.recent_activities.map((a, i) => (
                    <Link
                      key={i}
                      href={a.url}
                      className="block rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[13px] hover:border-[#4F46E5] dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div className="font-medium text-[#0F172A] dark:text-white truncate">{a.title}</div>
                      {a.timestamp && (
                        <div className="mt-0.5 text-[11px] text-[#64748B]">
                          {new Date(a.timestamp).toLocaleString()}
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
              <h2 className="text-[18px] font-semibold">Recommended Next Steps</h2>
              <div className="space-y-2.5">
                {summary.recommendations.map((rec, i) => (
                  <Link
                    key={i}
                    href={rec.target_url}
                    className="block rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 hover:border-[#4F46E5] dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between text-[13px] font-semibold text-[#4F46E5] dark:text-indigo-400">
                      <span>{rec.title}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </div>
                    <p className="mt-1 text-[13px] text-[#0F172A] dark:text-slate-200">{rec.message}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
