"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  BookOpen,
  Bot,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  HelpCircle,
  Lightbulb,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WatchAndLearnCard } from "@/components/learning/WatchAndLearnCard";
import { useAuth } from "@/components/ui/AuthProvider";
import { KatexMath, RichMarkdown } from "@/components/ui/MathRenderer";
import { LessonVisualDispatcher } from "@/components/visualizations/educational/LessonVisualDispatcher";
import { apiRequest } from "@/lib/api";
import { LessonDetail } from "@/types/quantum";

export default function LessonDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingComplete, setSavingComplete] = useState(false);
  const [level, setLevel] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [mathOpen, setMathOpen] = useState(false);
  const [selectedChecks, setSelectedChecks] = useState<Record<number, number>>({});

  useEffect(() => {
    if (!params?.slug) return;
    setLoading(true);
    setLevel("beginner");
    setMathOpen(false);
    setSelectedChecks({});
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

  const activeExplanation =
    level === "beginner"
      ? lesson?.beginner_explanation
      : level === "intermediate"
      ? lesson?.intermediate_explanation
      : lesson?.advanced_explanation;

  return (
    <AppShell
      title={lesson?.title || "Quantum Lesson"}
      subtitle={lesson ? `${lesson.topic_title} • ${lesson.difficulty} • ${lesson.estimated_minutes} min` : ""}
      actions={
        <Link
          href="/learning"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Learning Center
        </Link>
      }
    >
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading interactive lesson...</div>
      ) : !lesson ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-navy-800 dark:bg-navy-900">
          Lesson not found.
        </div>
      ) : (
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Header Banner */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-500">
                  {lesson.topic_title}
                </span>
                <h2 className="mt-2 text-2xl font-extrabold">{lesson.title}</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{lesson.summary}</p>
              </div>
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
                {lesson.completed ? "Lesson Completed" : "Mark as Complete"}
              </button>
            </div>
          </div>

          {/* Section 1: What You Will Learn */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-500">
              1. What You Will Learn
            </h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 text-sm text-slate-700 dark:text-slate-200">
              {lesson.objectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <Sparkles className="h-4 w-4 text-sky-400 mt-0.5 shrink-0" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Section 2: Simple Explanation with Beginner / Intermediate / Advanced Levels */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-500">
                2. Explanation by Level (Default: Beginner)
              </h3>
              <div className="flex gap-1.5">
                {(
                  [
                    { id: "beginner", label: "Beginner (Intuition)" },
                    { id: "intermediate", label: "Intermediate" },
                    { id: "advanced", label: "Advanced (Math)" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLevel(tab.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      level === tab.id
                        ? "bg-sky-600 text-white"
                        : "border border-slate-200 text-slate-600 hover:border-sky-400 dark:border-navy-700 dark:text-slate-300"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <RichMarkdown content={activeExplanation || lesson.content_markdown} />
          </section>

          {/* Section 3: Real-Life Analogy (With Clear Limitations) */}
          {lesson.analogy?.title && (
            <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                <Lightbulb className="h-4 w-4" /> 3. Real-Life Analogy: {lesson.analogy.title}
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {lesson.analogy.story}
              </p>
              <div className="grid gap-3 sm:grid-cols-2 pt-1 text-xs">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <strong className="text-emerald-400">Where it helps:</strong>{" "}
                  <span className="text-slate-600 dark:text-slate-300">{lesson.analogy.where_it_works}</span>
                </div>
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
                  <strong className="text-rose-400">Where the analogy breaks down:</strong>{" "}
                  <span className="text-slate-600 dark:text-slate-300">{lesson.analogy.where_it_breaks}</span>
                </div>
              </div>
            </section>
          )}

          {/* Sections 4 & 5: Visual Explanation & Interactive Experiment */}
          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 px-1">
              4 & 5. Visual Explanation & Interactive Experiment
            </h3>
            <LessonVisualDispatcher type={lesson.visual_widget_type} />
          </section>

          {/* Section 6: Try in Circuit Studio */}
          {lesson.sample_circuit && (
            <section className="rounded-2xl border border-sky-500/35 bg-sky-500/10 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-sky-400">
                  6. Try in Circuit Studio: {lesson.sample_circuit.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {lesson.sample_circuit.description} ({lesson.sample_circuit.num_qubits} qubit(s),{" "}
                  {lesson.sample_circuit.operations.length} operations)
                </p>
              </div>
              <button
                type="button"
                onClick={handleTryInStudio}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow hover:bg-sky-500"
              >
                <Atom className="h-4 w-4" /> Open & Simulate in Circuit Studio
              </button>
            </section>
          )}

          {/* Section 7: Watch and Learn */}
          <WatchAndLearnCard video={lesson.video} />

          {/* Section 8: Mathematics Made Easy (Collapsible) */}
          <section className="rounded-2xl border border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-900 overflow-hidden">
            <button
              type="button"
              onClick={() => setMathOpen((o) => !o)}
              className="flex w-full items-center justify-between p-5 text-left hover:bg-slate-50 dark:hover:bg-navy-850"
            >
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-violet-400" />
                <span className="text-sm font-bold">8. Mathematics Made Easy (Optional Collapsible Equations)</span>
              </div>
              {mathOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {mathOpen && (
              <div className="border-t border-slate-200 p-5 space-y-3 dark:border-navy-800">
                <div className="grid gap-3 sm:grid-cols-2">
                  {lesson.equations.map((eq, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 overflow-x-auto dark:border-navy-800 dark:bg-navy-950">
                      <KatexMath tex={eq} displayMode />
                    </div>
                  ))}
                </div>
                <div className="pt-2">
                  <RichMarkdown content={lesson.intermediate_explanation} />
                </div>
              </div>
            )}
          </section>

          {/* Section 9: Interactive Quick Knowledge Check */}
          {lesson.quick_check.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                9. Quick Knowledge Check (Instant Feedback)
              </h3>
              <div className="space-y-4">
                {lesson.quick_check.map((qc, qIdx) => {
                  const chosen = selectedChecks[qIdx];
                  const answered = chosen !== undefined;
                  const isCorrect = chosen === qc.correct_index;
                  return (
                    <div key={qIdx} className="rounded-xl border border-slate-200 p-4 dark:border-navy-800 space-y-2.5">
                      <div className="text-sm font-semibold">
                        {qIdx + 1}. {qc.question}
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {qc.options.map((opt, optIdx) => (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => setSelectedChecks((s) => ({ ...s, [qIdx]: optIdx }))}
                            className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                              chosen === optIdx
                                ? optIdx === qc.correct_index
                                  ? "border-emerald-500 bg-emerald-500/15 font-semibold text-emerald-400"
                                  : "border-rose-500 bg-rose-500/15 font-semibold text-rose-400"
                                : "border-slate-200 hover:border-sky-400 dark:border-navy-700"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                      {answered && (
                        <div
                          className={`flex items-start gap-2 rounded-xl p-2.5 text-xs ${
                            isCorrect ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-300"
                          }`}
                        >
                          {isCorrect ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <XCircle className="h-4 w-4 shrink-0 mt-0.5" />}
                          <div>
                            {isCorrect ? (
                              <span>
                                <strong>Nice work!</strong> {qc.explanation}
                              </span>
                            ) : (
                              <span>
                                <strong>Not quite — keep going!</strong> {qc.wrong_hint || qc.explanation}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 10: Summary & Key Definitions */}
          <section className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                10. Key Takeaways to Remember
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-200">
                {lesson.takeaways.map((t, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-500">
                Key Definitions
              </h3>
              <div className="mt-3 space-y-2 text-xs">
                {lesson.key_definitions.map((d, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-navy-800 dark:bg-navy-950">
                    <strong className="text-sky-400">{d.term}:</strong> {d.meaning}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Section 11: Complete and Continue */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleToggleComplete}
                disabled={savingComplete}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold ${
                  lesson.completed
                    ? "bg-emerald-600 text-white"
                    : "bg-sky-600 text-white hover:bg-sky-500"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {lesson.completed ? "Completed!" : "Mark Lesson Complete"}
              </button>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/quizzes/${lesson.topic_slug}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-400"
                >
                  <HelpCircle className="h-3.5 w-3.5" /> Topic Quiz
                </Link>
                {lesson.related_challenge_slug && (
                  <Link
                    href={`/challenges/${lesson.related_challenge_slug}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-400"
                  >
                    <Trophy className="h-3.5 w-3.5" /> Related Challenge
                  </Link>
                )}
                <Link
                  href={`/tutor?lesson=${encodeURIComponent(lesson.title)}&prompt=${encodeURIComponent(`Help me understand ${lesson.title} with a simple example`)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-400"
                >
                  <Bot className="h-3.5 w-3.5" /> Ask AI Tutor
                </Link>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-xs dark:border-navy-800">
              {lesson.prev_lesson ? (
                <Link
                  href={`/learning/${lesson.prev_lesson.slug}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-sky-500 dark:text-slate-300"
                >
                  <ArrowLeft className="h-4 w-4" /> {lesson.prev_lesson.title}
                </Link>
              ) : (
                <span />
              )}
              {lesson.next_lesson ? (
                <Link
                  href={`/learning/${lesson.next_lesson.slug}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-sky-500 hover:underline"
                >
                  Next: {lesson.next_lesson.title} <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link href="/learning" className="inline-flex items-center gap-1 font-semibold text-sky-500">
                  <BookOpen className="h-4 w-4" /> Back to Curriculum
                </Link>
              )}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
