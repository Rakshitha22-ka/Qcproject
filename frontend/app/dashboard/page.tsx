"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Atom, BookOpen, CheckCircle2, Circle, Compass } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  AITutorIllustration,
  CircuitBuilderIllustration,
  LearnQuantumIllustration,
  PracticeIllustration,
} from "@/components/ui/QuantumIllustrations";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiRequest } from "@/lib/api";
import { DashboardData, LessonSummary } from "@/types/quantum";

const SIMPLE_ROADMAP = [
  { num: 1, title: "What Is Quantum Computing?", slug: "intro-to-quantum-computing" },
  { num: 2, title: "Meet Your First Qubit", slug: "classical-bits-vs-qubits" },
  { num: 3, title: "Understanding Superposition", slug: "quantum-superposition" },
  { num: 4, title: "Measuring a Qubit", slug: "quantum-measurement" },
  { num: 5, title: "Quantum Gates", slug: "single-qubit-gates" },
  { num: 6, title: "Building Quantum Circuits", slug: "quantum-circuits" },
  { num: 7, title: "Understanding Entanglement", slug: "quantum-entanglement" },
  { num: 8, title: "Your First Quantum Algorithm", slug: "deutsch-jozsa-algorithm" },
];

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest<{ lessons: LessonSummary[] }>("/learning/lessons")
      .then((res) => setLessons(res.lessons))
      .catch(() => {});

    if (!user) {
      setData(null);
      return;
    }
    setLoading(true);
    apiRequest<DashboardData>("/progress/dashboard")
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const stats = data?.stats;
  const completedSlugs = new Set(lessons.filter((l) => l.completed).map((l) => l.slug));
  const continueHref = data?.recommended_next_lesson
    ? `/learning/${data.recommended_next_lesson.slug}`
    : "/learning/intro-to-quantum-computing";

  const recommendations = data?.recommendations?.slice(0, 2) || [];

  const activities = [
    {
      title: "Learn Quantum Computing",
      description: "Follow step-by-step lessons and visual experiments from scratch.",
      href: "/learning",
      cta: "Open Lessons",
      illustration: <LearnQuantumIllustration className="w-full h-24" />,
    },
    {
      title: "Build a Quantum Circuit",
      description: "Place quantum gates on wires and run genuine Qiskit simulations.",
      href: "/studio",
      cta: "Open Studio",
      illustration: <CircuitBuilderIllustration className="w-full h-24" />,
    },
    {
      title: "Ask AI Tutor",
      description: "Ask any question in plain English and get guided explanations.",
      href: "/tutor",
      cta: "Start Chat",
      illustration: <AITutorIllustration className="w-full h-24" />,
    },
    {
      title: "Practice and Challenges",
      description: "Check your understanding with short quizzes and circuit puzzles.",
      href: "/practice",
      cta: "Start Practice",
      illustration: <PracticeIllustration className="w-full h-24" />,
    },
  ];

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Welcome Header */}
        <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="max-w-2xl space-y-3">
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[#0F172A] dark:text-white leading-tight">
              {user ? `Welcome back, ${user.full_name}` : "Welcome to QCTutor"}
            </h1>
            <p className="text-[15px] sm:text-[16px] text-[#64748B] dark:text-slate-300 leading-relaxed">
              {user && stats && stats.completed_lessons > 0
                ? `You have completed ${stats.completed_lessons} of ${stats.total_lessons} lessons. Pick up right where you left off or experiment in the simulator.`
                : "No quantum background needed. Learn core ideas visually, test real circuits, and ask questions whenever you get stuck."}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={continueHref}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                <BookOpen className="h-4 w-4" />
                Continue Learning
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-5 py-2.5 text-[14px] font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700 transition-colors"
              >
                <Atom className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" />
                Open Circuit Studio
              </Link>
            </div>
          </div>

          {/* Three Essential Real Progress Statistics */}
          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-5 sm:grid-cols-3 dark:border-slate-800">
            <div>
              <div className="text-[13px] font-medium text-[#64748B] dark:text-slate-400">
                Lessons Completed
              </div>
              <div className="mt-0.5 text-[22px] font-bold text-[#0F172A] dark:text-white">
                {loading
                  ? "..."
                  : stats
                  ? `${stats.completed_lessons} of ${stats.total_lessons}`
                  : `0 of ${lessons.length || 18}`}
              </div>
            </div>
            <div>
              <div className="text-[13px] font-medium text-[#64748B] dark:text-slate-400">
                Quiz Average
              </div>
              <div className="mt-0.5 text-[22px] font-bold text-[#0F172A] dark:text-white">
                {loading
                  ? "..."
                  : stats && stats.quiz_attempts_count > 0
                  ? `${stats.avg_quiz_score}%`
                  : "—"}
              </div>
            </div>
            <div>
              <div className="text-[13px] font-medium text-[#64748B] dark:text-slate-400">
                Challenges Solved
              </div>
              <div className="mt-0.5 text-[22px] font-bold text-[#0F172A] dark:text-white">
                {loading
                  ? "..."
                  : stats
                  ? `${stats.completed_challenges} of ${stats.total_challenges}`
                  : "0 of 8"}
              </div>
            </div>
          </div>

          {!authLoading && !user && (
            <p className="mt-4 text-[13px] text-[#64748B] dark:text-slate-400">
              <Link href="/login" className="font-semibold text-[#4F46E5] hover:underline">
                Sign in
              </Link>{" "}
              to save your lessons, circuits, and quiz scores across sessions.
            </p>
          )}
        </section>

        {/* Four Main Learning Activity Cards */}
        <section className="space-y-4">
          <h2 className="text-[20px] sm:text-[22px] font-semibold text-[#0F172A] dark:text-white">
            What Would You Like to Do?
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {activities.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 hover:border-[#4F46E5] transition-colors dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500"
              >
                <div>
                  <div className="mb-4 overflow-hidden rounded-lg">{item.illustration}</div>
                  <h3 className="text-[18px] font-semibold text-[#0F172A] group-hover:text-[#4F46E5] dark:text-white dark:group-hover:text-indigo-400 transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] text-[#64748B] dark:text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#4F46E5] dark:text-indigo-400">
                  {item.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Simple Learning Roadmap + 1-2 Recommendations */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-[#4F46E5] dark:text-indigo-400" />
                <h2 className="text-[20px] font-semibold text-[#0F172A] dark:text-white">
                  Learning Path
                </h2>
              </div>
              <Link href="/learning" className="text-[13px] font-semibold text-[#4F46E5] hover:underline dark:text-indigo-400">
                View all lessons
              </Link>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {SIMPLE_ROADMAP.map((step) => {
                const done = completedSlugs.has(step.slug);
                const isNext = data?.recommended_next_lesson?.slug === step.slug;
                return (
                  <Link
                    key={step.slug}
                    href={`/learning/${step.slug}`}
                    className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-[14px] transition-colors ${
                      done
                        ? "border-[#16A34A]/35 bg-[#16A34A]/5 text-[#0F172A] dark:text-white"
                        : isNext
                        ? "border-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] font-medium dark:bg-indigo-500/15 dark:text-white"
                        : "border-[#E2E8F0] hover:border-[#4F46E5]/60 text-[#0F172A] dark:border-slate-800 dark:text-slate-200"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                    ) : (
                      <Circle
                        className={`h-4 w-4 shrink-0 ${
                          isNext ? "text-[#4F46E5]" : "text-[#64748B]"
                        }`}
                      />
                    )}
                    <span className="truncate">
                      {step.num}. {step.title}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="text-[20px] font-semibold text-[#0F172A] dark:text-white">
              Suggested Next Steps
            </h2>
            {recommendations.length > 0 ? (
              <div className="space-y-3">
                {recommendations.map((rec, i) => (
                  <Link
                    key={i}
                    href={rec.target_url}
                    className="block rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 hover:border-[#4F46E5] transition-colors dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div className="flex items-center justify-between gap-2 text-[14px] font-semibold text-[#4F46E5] dark:text-indigo-400">
                      <span>{rec.title}</span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </div>
                    <p className="mt-1 text-[14px] text-[#0F172A] dark:text-slate-200 leading-relaxed">
                      {rec.message}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <Link
                  href="/learning/intro-to-quantum-computing"
                  className="block rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 hover:border-[#4F46E5] transition-colors dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between text-[14px] font-semibold text-[#4F46E5] dark:text-indigo-400">
                    <span>Start Lesson 1: What Is Quantum Computing?</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </div>
                  <p className="mt-1 text-[14px] text-[#64748B] dark:text-slate-300">
                    Learn how quantum computers work in 5 simple steps with zero prior physics needed.
                  </p>
                </Link>
                <Link
                  href="/playground"
                  className="block rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 hover:border-[#4F46E5] transition-colors dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between text-[14px] font-semibold text-[#4F46E5] dark:text-indigo-400">
                    <span>Try the Quantum Playground</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </div>
                  <p className="mt-1 text-[14px] text-[#64748B] dark:text-slate-300">
                    Flip and measure your first qubit visually with guided controls.
                  </p>
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
