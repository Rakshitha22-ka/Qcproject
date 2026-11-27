"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, RefreshCw, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiRequest } from "@/lib/api";
import { RecommendationItem, TopicMasteryItem } from "@/types/quantum";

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

const STATUS_BADGE: Record<string, string> = {
  unexplored: "bg-slate-500/20 text-slate-400",
  needs_revision: "bg-rose-500/20 text-rose-400",
  developing: "bg-amber-500/20 text-amber-400",
  proficient: "bg-sky-500/20 text-sky-400",
  mastered: "bg-emerald-500/20 text-emerald-400",
};

export default function ProgressPage() {
  const { user, loading: authLoading } = useAuth();
  const [summary, setSummary] = useState<ProgressSummaryResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    apiRequest<ProgressSummaryResponse>("/progress/summary")
      .then(setSummary)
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
      title="My Learning Progress"
      subtitle="Transparent rule-based mastery tracking and personalized recommendations"
      actions={
        user ? (
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Recalculate Mastery
          </button>
        ) : undefined
      }
    >
      {!authLoading && !user ? (
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-navy-800 dark:bg-navy-900">
          <TrendingUp className="mx-auto h-10 w-10 text-sky-500" />
          <h2 className="mt-3 text-lg font-bold">Sign In to Track Mastery</h2>
          <Link href="/login" className="mt-4 inline-flex rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white">
            Sign In
          </Link>
        </div>
      ) : loading || !summary ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading mastery analytics...</div>
      ) : (
        <div className="space-y-6">
          {/* Topic Mastery Table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
            <h2 className="text-base font-bold mb-4">Topic Mastery Breakdown</h2>
            <div className="space-y-3">
              {summary.topic_mastery.map((m) => (
                <div
                  key={m.topic_id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-navy-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold">{m.topic_title}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          STATUS_BADGE[m.status] || STATUS_BADGE.unexplored
                        }`}
                      >
                        {m.status.replace("_", " ")}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-bold text-sky-500">{m.mastery_score}%</span>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-violet-500 transition-all"
                      style={{ width: `${m.mastery_score}%` }}
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Lessons: {m.lesson_completion_pct}%</span>
                    <span>Quiz Avg: {m.quiz_avg_pct}%</span>
                    <span>Challenges: {m.challenge_pass_pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Weak vs Strong Topics + Recommendations */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
              <h2 className="text-base font-bold">Topic Classification</h2>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-rose-400">Needs Revision: </span>
                  {summary.weak_topics.length
                    ? summary.weak_topics.map((t) => t.topic_title).join(", ")
                    : "None"}
                </div>
                <div>
                  <span className="font-semibold text-emerald-400">Strong / Proficient: </span>
                  {summary.strong_topics.length
                    ? summary.strong_topics.map((t) => t.topic_title).join(", ")
                    : "None yet"}
                </div>
                <div>
                  <span className="font-semibold text-slate-400">Unexplored: </span>
                  {summary.unexplored_topics.length
                    ? summary.unexplored_topics.map((t) => t.topic_title).join(", ")
                    : "All topics started!"}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 dark:border-navy-800">
                <h3 className="text-sm font-bold mb-2">Achievements</h3>
                <div className="space-y-1.5">
                  {summary.achievements.map((a) => (
                    <div key={a.id} className="flex items-center gap-2 text-xs">
                      <CheckCircle2 className={`h-4 w-4 ${a.unlocked ? "text-emerald-400" : "text-slate-500"}`} />
                      <span className={a.unlocked ? "font-semibold" : "text-slate-400"}>{a.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-3">
              <h2 className="text-base font-bold">Personalized Recommendations</h2>
              {summary.recommendations.map((rec, i) => (
                <Link
                  key={i}
                  href={rec.target_url}
                  className="block rounded-xl border border-slate-200 p-3 hover:border-sky-500 dark:border-navy-800"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-sky-500">
                    <span>{rec.title}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-1 text-xs">{rec.message}</p>
                  <p className="mt-1 text-[10px] text-slate-400">Reason: {rec.reason}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
