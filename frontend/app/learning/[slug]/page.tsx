"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  CheckCircle2,
  Circle,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { KatexMath, RichMarkdown } from "@/components/ui/MathRenderer";
import { apiRequest } from "@/lib/api";
import { LessonDetail } from "@/types/quantum";

export default function LessonDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingComplete, setSavingComplete] = useState(false);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!params?.slug) return;
    setLoading(true);
    apiRequest<{ lesson: LessonDetail }>(`/learning/lessons/${params.slug}`)
      .then((res) => setLesson(res.lesson))
      .catch(() => setLesson(null))
      .finally(() => setLoading(false));
  }, [params?.slug]);

  const handleToggleComplete = async () => {
    if (!lesson) return;
    if (!user) {
      router.push("/login");
      return;
    }
    setSavingComplete(true);
    try {
      const nextCompleted = !lesson.completed;
      await apiRequest(`/learning/lessons/${lesson.slug}/complete`, {
        method: "POST",
        body: JSON.stringify({ completed: nextCompleted }),
      });
      setLesson({ ...lesson, completed: nextCompleted });
    } finally {
      setSavingComplete(false);
    }
  };

  const handleTryInStudio = () => {
    if (!lesson?.sample_circuit) return;
    window.sessionStorage.setItem("qctutor_studio_circuit", JSON.stringify(lesson.sample_circuit));
    router.push("/studio?loadSession=1");
  };

  return (
    <AppShell
      title={lesson?.title || "Quantum Lesson"}
      subtitle={lesson ? `${lesson.topic_title} • ${lesson.difficulty} • ${lesson.estimated_minutes} min` : ""}
      actions={
        <Link
          href="/learning"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All Lessons
        </Link>
      }
    >
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading lesson...</div>
      ) : !lesson ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-navy-800 dark:bg-navy-900">
          Lesson not found.
        </div>
      ) : (
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Top Action Card */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-sky-500">
                {lesson.topic_title}
              </span>
              <p className="text-sm text-slate-600 dark:text-slate-300">{lesson.summary}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              {lesson.sample_circuit && (
                <button
                  type="button"
                  onClick={handleTryInStudio}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2 text-xs font-bold text-white shadow hover:opacity-95"
                >
                  <Atom className="h-4 w-4" /> Try in Circuit Studio
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleComplete}
                disabled={savingComplete}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  lesson.completed
                    ? "bg-emerald-600 text-white hover:bg-emerald-500"
                    : "border border-slate-300 hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
                }`}
              >
                {lesson.completed ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                {lesson.completed ? "Completed" : "Mark as Complete"}
              </button>
            </div>
          </div>

          {/* Learning Objectives & Key Equations */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <h2 className="text-sm font-bold text-sky-500 uppercase tracking-wider">Learning Objectives</h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-200">
                {lesson.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-sky-400 mt-0.5 shrink-0" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <h2 className="text-sm font-bold text-violet-400 uppercase tracking-wider">Core Equations</h2>
              <div className="mt-3 space-y-2.5 overflow-x-auto">
                {lesson.equations.map((eq, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-navy-800 dark:bg-navy-950"
                  >
                    <KatexMath tex={eq} displayMode />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Main Theoretical Content */}
          <article className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900">
            <RichMarkdown content={lesson.content_markdown} />
          </article>

          {/* Interactive Sample Circuit Preview */}
          {lesson.sample_circuit && (
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-sky-400">
                    Interactive Example: {lesson.sample_circuit.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                    {lesson.sample_circuit.description} ({lesson.sample_circuit.num_qubits} qubits,{" "}
                    {lesson.sample_circuit.operations.length} operations)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleTryInStudio}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  <Atom className="h-4 w-4" /> Open & Simulate in Studio
                </button>
              </div>
            </div>
          )}

          {/* Key Takeaways & Practice Questions */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider">Key Takeaways</h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-200">
                {lesson.takeaways.map((t, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 mt-0.5 shrink-0" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider">Practice Check</h3>
              <div className="mt-3 space-y-3">
                {lesson.practice_questions.map((pq, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-navy-800">
                    <div className="font-semibold">{pq.q}</div>
                    {revealedAnswers[i] ? (
                      <div className="mt-2 text-emerald-500">{pq.a}</div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRevealedAnswers((r) => ({ ...r, [i]: true }))}
                        className="mt-2 text-[11px] font-semibold text-sky-500 hover:underline"
                      >
                        Reveal Answer
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quiz Link & Prev / Next Lesson Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
            {lesson.prev_lesson ? (
              <Link
                href={`/learning/${lesson.prev_lesson.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-sky-500 dark:text-slate-300"
              >
                <ArrowLeft className="h-4 w-4" /> {lesson.prev_lesson.title}
              </Link>
            ) : (
              <span />
            )}

            <Link
              href={`/quizzes/${lesson.topic_slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-400 hover:bg-violet-500/20"
            >
              <HelpCircle className="h-3.5 w-3.5" /> Take {lesson.topic_title} Quiz
            </Link>

            {lesson.next_lesson ? (
              <Link
                href={`/learning/${lesson.next_lesson.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-500 hover:underline"
              >
                {lesson.next_lesson.title} <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <span />
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
