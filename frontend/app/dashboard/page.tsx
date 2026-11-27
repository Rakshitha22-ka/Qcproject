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
  Clock,
  FlaskConical,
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
import { DashboardData, LessonSummary } from "@/types/quantum";

const ROADMAP_STEPS = [
  { num: 1, title: "Quantum Foundations", topicSlug: "quantum-foundations", lessonSlug: "intro-to-quantum-computing" },
  { num: 2, title: "Qubits & Notation", topicSlug: "quantum-foundations", lessonSlug: "qubits-and-dirac-notation" },
  { num: 3, title: "Superposition", topicSlug: "superposition-measurement", lessonSlug: "quantum-superposition" },
  { num: 4, title: "Measurement", topicSlug: "superposition-measurement", lessonSlug: "quantum-measurement" },
  { num: 5, title: "Quantum Gates", topicSlug: "quantum-gates-circuits", lessonSlug: "single-qubit-gates" },
  { num: 6, title: "Quantum Circuits", topicSlug: "quantum-gates-circuits", lessonSlug: "quantum-circuits" },
  { num: 7, title: "Entanglement", topicSlug: "entanglement-protocols", lessonSlug: "quantum-entanglement" },
  { num: 8, title: "Quantum Algorithms", topicSlug: "advanced-algorithms-apps", lessonSlug: "grovers-algorithm" },
];

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([
      apiRequest<DashboardData>("/progress/dashboard"),
      apiRequest<{ lessons: LessonSummary[] }>("/learning/lessons"),
    ])
      .then(([dashRes, lesRes]) => {
        setData(dashRes);
        setLessons(lesRes.lessons);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (!authLoading && !user) {
    return (
      <AppShell title="Student Overview" subtitle="Sign in to track real Qiskit activity and personalized mastery">
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-navy-800 dark:bg-navy-900">
          <Atom className="mx-auto h-12 w-12 text-sky-500" />
          <h2 className="mt-4 text-xl font-bold">Welcome to QCTutor</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Learn quantum computing step by step with visual experiments, Qiskit circuit simulations, and a grounded AI tutor.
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
              href="/playground"
              className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-5 py-2.5 text-sm font-semibold text-sky-500"
            >
              Explore Quantum Playground
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const stats = data?.stats;
  const completedSlugs = new Set(lessons.filter((l) => l.completed).map((l) => l.slug));

  return (
    <AppShell
      title="Student Learning Home"
      subtitle="Live metrics computed from your actual completed lessons, quizzes, challenges, and simulations"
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
        <div className="py-12 text-center text-sm text-slate-500">Loading your learning homepage...</div>
      ) : (
        <div className="space-y-6">
          {/* Welcome Hero Banner */}
          <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-navy-900 via-navy-850 to-indigo-950 p-6 text-white shadow-lg dark:border-navy-700">
            <div className="grid gap-6 lg:grid-cols-12 items-center">
              <div className="lg:col-span-8 space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-3 py-1 text-xs font-semibold text-sky-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Understand → Visualize → Experiment → Master
                </div>
                <h2 className="text-2xl font-extrabold sm:text-3xl">
                  Welcome back, {user?.full_name}!
                </h2>
                <p className="max-w-2xl text-sm text-slate-300 leading-relaxed">
                  {stats.completed_lessons === 0
                    ? "Every quantum engineer starts with a single qubit. Begin with our beginner-friendly analogies or drop a Hadamard gate in Quantum Playground!"
                    : `You've completed ${stats.completed_lessons} of ${stats.total_lessons} lessons and solved ${stats.completed_challenges} challenge(s). Keep building intuition step by step!`}
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    href={data.recommended_next_lesson ? `/learning/${data.recommended_next_lesson.slug}` : "/learning"}
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400 transition"
                  >
                    <BookOpen className="h-4 w-4" />
                    Continue Learning
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/studio"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
                  >
                    <Atom className="h-4 w-4 text-cyan-300" />
                    Open Circuit Studio
                  </Link>
                  <Link
                    href="/playground"
                    className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-4 py-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20 transition"
                  >
                    <FlaskConical className="h-4 w-4" />
                    Quantum Playground
                  </Link>
                </div>
              </div>

              <div className="hidden lg:flex lg:col-span-4 justify-end">
                <svg viewBox="0 0 200 130" className="w-48 h-32" aria-hidden="true">
                  <circle cx="100" cy="65" r="46" fill="none" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1.5" />
                  <ellipse cx="100" cy="65" rx="46" ry="16" fill="none" stroke="#38bdf8" strokeOpacity="0.5" strokeDasharray="3 3" />
                  <ellipse cx="100" cy="65" rx="16" ry="46" fill="none" stroke="#8b5cf6" strokeOpacity="0.4" />
                  <line x1="100" y1="65" x2="132" y2="34" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="132" cy="34" r="5" fill="#22d3ee" stroke="#fff" strokeWidth="1.5" />
                  <circle cx="100" cy="65" r="3.5" fill="#94a3b8" />
                </svg>
              </div>
            </div>
          </section>

          {/* Real Learning Overview KPI Cards */}
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-6">
            {[
              { label: "Overall Progress", val: `${stats.overall_progress_pct}%`, desc: "Lessons + Challenges", color: "text-sky-500", icon: Sparkles },
              { label: "Lessons Done", val: `${stats.completed_lessons}/${stats.total_lessons}`, desc: "Guided modules", color: "text-cyan-400", icon: BookOpen },
              { label: "Quiz Average", val: stats.quiz_attempts_count > 0 ? `${stats.avg_quiz_score}%` : "—", desc: `${stats.quiz_attempts_count} attempt(s)`, color: "text-violet-400", icon: Award },
              { label: "Challenges", val: `${stats.completed_challenges}/${stats.total_challenges}`, desc: "Fidelity passed", color: "text-emerald-400", icon: Trophy },
              { label: "Saved Circuits", val: String(stats.saved_circuits), desc: "Personal library", color: "text-amber-400", icon: FolderKanban },
              { label: "Simulations", val: String(stats.total_simulations), desc: "Qiskit Aer runs", color: "text-rose-400", icon: Atom },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-navy-800 dark:bg-navy-900"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{kpi.label}</span>
                    <Icon className={`h-4 w-4 ${kpi.color}`} />
                  </div>
                  <div className={`mt-1.5 font-mono text-2xl font-extrabold ${kpi.color}`}>{kpi.val}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{kpi.desc}</div>
                </div>
              );
            })}
          </div>

          {/* Continue Learning + Visual 8-Step Learning Roadmap */}
          <div className="grid gap-6 lg:grid-cols-12">
            {data.recommended_next_lesson && (
              <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-sky-500/30 bg-white p-5 dark:bg-navy-900">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 font-bold text-sky-500">
                      Continue Learning
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock className="h-3.5 w-3.5" /> {data.recommended_next_lesson.estimated_minutes} min
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {data.recommended_next_lesson.topic_title}
                    </div>
                    <h3 className="mt-1 text-lg font-bold">{data.recommended_next_lesson.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {data.recommended_next_lesson.summary}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 dark:border-navy-800">
                  <span className="font-mono text-xs text-slate-400">
                    {stats.completed_lessons}/{stats.total_lessons} lessons completed
                  </span>
                  <Link
                    href={`/learning/${data.recommended_next_lesson.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500"
                  >
                    Start Lesson <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            <div className={`${data.recommended_next_lesson ? "lg:col-span-7" : "lg:col-span-12"} rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900`}>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-base font-bold">8-Step Quantum Learning Roadmap</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Your real curriculum progress from Foundations to Quantum Algorithms
                  </p>
                </div>
                <Link href="/learning" className="text-xs font-semibold text-sky-500 hover:underline">
                  Full Curriculum
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ROADMAP_STEPS.map((step) => {
                  const done = completedSlugs.has(step.lessonSlug);
                  const isCurrent = data.recommended_next_lesson?.slug === step.lessonSlug;
                  return (
                    <Link
                      key={step.num}
                      href={`/learning/${step.lessonSlug}`}
                      className={`rounded-xl border p-3 text-xs transition ${
                        done
                          ? "border-emerald-500/40 bg-emerald-500/10"
                          : isCurrent
                          ? "border-sky-500 bg-sky-500/15 ring-1 ring-sky-500/40"
                          : "border-slate-200 bg-slate-50 hover:border-sky-400 dark:border-navy-800 dark:bg-navy-950"
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className={done ? "text-emerald-400 font-bold" : isCurrent ? "text-sky-400 font-bold" : "text-slate-400"}>
                          Step {step.num}
                        </span>
                        {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                        {!done && isCurrent && <span className="text-[10px] text-sky-400 font-bold">NEXT</span>}
                      </div>
                      <div className="mt-1 font-semibold leading-snug">{step.title}</div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Topic Mastery Chart + Friendly Personalized Recommendations */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold">Topic Mastery Breakdown</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Weighted from completed lessons, quiz scores, and Arena challenges
                  </p>
                </div>
                <Link href="/progress" className="text-xs font-semibold text-sky-500 hover:underline">
                  Detailed Progress
                </Link>
              </div>
              {data.topic_mastery.every((m) => m.mastery_score === 0) ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-navy-700">
                  Complete your first lesson or quiz to watch your topic mastery chart grow!
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.topic_mastery.map((m) => ({
                        topic: m.topic_title.split("&")[0].trim(),
                        mastery: m.mastery_score,
                      }))}
                      margin={{ top: 10, right: 12, left: -12, bottom: 16 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                      <XAxis dataKey="topic" tick={{ fontSize: 11, fill: "#94a3b8" }} interval={0} angle={-10} textAnchor="end" height={45} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#94a3b8" }} unit="%" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0c142a",
                          borderColor: "#24386e",
                          borderRadius: "10px",
                          fontSize: "12px",
                          color: "#f8fafc",
                        }}
                      />
                      <Bar dataKey="mastery" name="Mastery (%)" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-amber-400" />
                  <h2 className="text-base font-bold">Personalized Next Steps</h2>
                </div>
                <Link href="/tutor" className="inline-flex items-center gap-1 text-xs font-semibold text-violet-400 hover:underline">
                  <Bot className="h-3.5 w-3.5" /> Ask AI Tutor
                </Link>
              </div>
              <div className="space-y-2.5">
                {data.recommendations.map((rec, i) => (
                  <Link
                    key={i}
                    href={rec.target_url}
                    className="block rounded-xl border border-slate-200 bg-slate-50 p-3.5 hover:border-sky-500 transition dark:border-navy-800 dark:bg-navy-950"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-sky-500">{rec.title}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    </div>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{rec.message}</p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <strong>Why:</strong> {rec.reason}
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
                <Link href="/circuits" className="text-xs text-sky-500 hover:underline">View all</Link>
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
                <p className="text-xs text-slate-500 py-4">No activity recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {data.recent_activities.map((a, i) => (
                    <Link
                      key={i}
                      href={a.url}
                      className="block rounded-xl border border-slate-200 p-2.5 text-xs hover:border-sky-500 dark:border-navy-800"
                    >
                      <div className="font-medium truncate">{a.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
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
                    <CheckCircle2 className={`h-4 w-4 shrink-0 ${ach.unlocked ? "text-emerald-400" : "text-slate-400"}`} />
                    <div>
                      <div className="font-semibold">{ach.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{ach.description}</div>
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
