"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  Calculator,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  Video,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WatchAndLearnCard } from "@/components/learning/WatchAndLearnCard";
import { useAuth } from "@/components/ui/AuthProvider";
import { KatexMath, RichMarkdown } from "@/components/ui/MathRenderer";
import { TopicIllustration } from "@/components/ui/QuantumIllustrations";
import { LessonVisualDispatcher } from "@/components/visualizations/educational/LessonVisualDispatcher";
import { apiRequest } from "@/lib/api";
import { getSimpleLessonTitle } from "@/lib/lessonDisplay";
import { LessonDetail } from "@/types/quantum";

const STEPS = [
  { id: 1, label: "Understand" },
  { id: 2, label: "See" },
  { id: 3, label: "Try" },
  { id: 4, label: "Practice" },
  { id: 5, label: "Remember" },
] as const;

export default function LessonDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<number>(1);
  const [savingComplete, setSavingComplete] = useState(false);
  const [selectedChecks, setSelectedChecks] = useState<Record<number, number>>({});

  useEffect(() => {
    if (!params?.slug) return;
    setLoading(true);
    setStep(1);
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

  const displayTitle = lesson ? getSimpleLessonTitle(lesson.slug, lesson.title) : "Lesson";

  return (
    <AppShell
      title={displayTitle}
      subtitle={lesson ? `Lesson ${lesson.order_index} • ${lesson.estimated_minutes} min • ${lesson.difficulty}` : ""}
      actions={
        <Link
          href="/learning"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[13px] font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> All Lessons
        </Link>
      }
    >
      {loading ? (
        <div className="py-12 text-center text-[15px] text-[#64748B]">Loading lesson...</div>
      ) : !lesson ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          Lesson not found.
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          {/* Guided 5-Step Progress Bar */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <div className="flex items-center justify-between text-[13px] text-[#64748B] dark:text-slate-400">
              <span>
                Step {step} of {STEPS.length}: <strong className="text-[#0F172A] dark:text-white">{STEPS[step - 1].label}</strong>
              </span>
              <span>{Math.round((step / STEPS.length) * 100)}% through lesson</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {STEPS.map((s) => {
                const active = step === s.id;
                const passed = step > s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStep(s.id)}
                    className={`rounded-lg px-2 py-2 text-center text-[12px] sm:text-[13px] font-semibold transition-colors ${
                      active
                        ? "bg-[#4F46E5] text-white"
                        : passed
                        ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300"
                        : "bg-[#F8FAFC] text-[#64748B] hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    <span className="hidden sm:inline">{s.id}. </span>
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 1: Understand */}
          {step === 1 && (
            <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900 space-y-5">
              <div>
                <h2 className="text-[22px] sm:text-[24px] font-semibold text-[#0F172A] dark:text-white">
                  1. Understand the Idea
                </h2>
                <p className="mt-1 text-[14px] text-[#64748B] dark:text-slate-400">
                  {lesson.summary}
                </p>
              </div>

              <RichMarkdown content={lesson.beginner_explanation || lesson.content_markdown} />

              {lesson.key_definitions.length > 0 && (
                <div className="rounded-lg bg-[#F8FAFC] p-4 border border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-800/50 space-y-2">
                  <div className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
                    Simple Terms to Know
                  </div>
                  <ul className="space-y-1.5 text-[14px] text-[#0F172A] dark:text-slate-200">
                    {lesson.key_definitions.map((d, idx) => (
                      <li key={idx}>
                        <strong className="text-[#4F46E5] dark:text-indigo-400">{d.term}:</strong>{" "}
                        {d.meaning}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {lesson.analogy?.title && (
                <div className="rounded-lg border border-[#E2E8F0] bg-[#EEF2FF]/60 p-4 dark:border-slate-700 dark:bg-indigo-500/10 space-y-2">
                  <div className="flex items-center gap-2 text-[14px] font-semibold text-[#4F46E5] dark:text-indigo-300">
                    <Lightbulb className="h-4 w-4" />
                    Everyday Analogy: {lesson.analogy.title}
                  </div>
                  <p className="text-[15px] leading-relaxed text-[#0F172A] dark:text-slate-200">
                    {lesson.analogy.story}
                  </p>
                  <p className="text-[13px] text-[#64748B] dark:text-slate-400">
                    <strong>Note:</strong> {lesson.analogy.where_it_breaks}
                  </p>
                </div>
              )}

              {/* Optional Expandable Deep Dive & Math */}
              <div className="space-y-2.5 pt-2">
                {(lesson.intermediate_explanation || lesson.advanced_explanation) && (
                  <details className="rounded-lg border border-[#E2E8F0] dark:border-slate-800">
                    <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-[14px] font-semibold text-[#0F172A] dark:text-white">
                      <span>Go Deeper (Intermediate & Advanced Notes)</span>
                      <ChevronDown className="h-4 w-4 text-[#64748B]" />
                    </summary>
                    <div className="border-t border-[#E2E8F0] p-4 space-y-4 dark:border-slate-800">
                      {lesson.intermediate_explanation && (
                        <div>
                          <div className="mb-1 text-[13px] font-semibold text-[#4F46E5]">Intermediate</div>
                          <RichMarkdown content={lesson.intermediate_explanation} />
                        </div>
                      )}
                      {lesson.advanced_explanation && (
                        <div>
                          <div className="mb-1 text-[13px] font-semibold text-[#4F46E5]">Advanced</div>
                          <RichMarkdown content={lesson.advanced_explanation} />
                        </div>
                      )}
                    </div>
                  </details>
                )}

                {lesson.equations.length > 0 && (
                  <details className="rounded-lg border border-[#E2E8F0] dark:border-slate-800">
                    <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-[14px] font-semibold text-[#0F172A] dark:text-white">
                      <span className="inline-flex items-center gap-2">
                        <Calculator className="h-4 w-4 text-[#4F46E5]" /> Learn the Mathematics (Optional)
                      </span>
                      <ChevronDown className="h-4 w-4 text-[#64748B]" />
                    </summary>
                    <div className="border-t border-[#E2E8F0] p-4 grid gap-3 sm:grid-cols-2 dark:border-slate-800">
                      {lesson.equations.map((eq, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 overflow-x-auto dark:border-slate-800 dark:bg-slate-950"
                        >
                          <KatexMath tex={eq} displayMode />
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            </section>
          )}

          {/* Step 2: See */}
          {step === 2 && (
            <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900 space-y-5">
              <div>
                <h2 className="text-[22px] sm:text-[24px] font-semibold text-[#0F172A] dark:text-white">
                  2. See How It Looks
                </h2>
                <p className="mt-1 text-[15px] text-[#64748B] dark:text-slate-300">
                  Visualizing {displayTitle.toLowerCase()} makes the behavior intuitive before writing any equations.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-slate-950 space-y-4">
                <TopicIllustration topicSlug={lesson.topic_slug} className="w-full h-36" />
                {lesson.analogy?.where_it_works && (
                  <p className="text-[14px] text-[#0F172A] dark:text-slate-200 leading-relaxed">
                    <strong>Key Visual Takeaway:</strong> {lesson.analogy.where_it_works}
                  </p>
                )}
                {lesson.objectives.length > 0 && (
                  <ul className="space-y-1.5 text-[14px] text-[#64748B] dark:text-slate-300">
                    {lesson.objectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#16A34A] mt-0.5 shrink-0" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {lesson.video && (
                <details className="rounded-lg border border-[#E2E8F0] dark:border-slate-800">
                  <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-[14px] font-semibold text-[#0F172A] dark:text-white">
                    <span className="inline-flex items-center gap-2">
                      <Video className="h-4 w-4 text-[#4F46E5]" /> Watch & Learn (Optional Video)
                    </span>
                    <ChevronDown className="h-4 w-4 text-[#64748B]" />
                  </summary>
                  <div className="border-t border-[#E2E8F0] p-4 dark:border-slate-800">
                    <WatchAndLearnCard video={lesson.video} />
                  </div>
                </details>
              )}
            </section>
          )}

          {/* Step 3: Try */}
          {step === 3 && (
            <section className="space-y-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[22px] sm:text-[24px] font-semibold text-[#0F172A] dark:text-white">
                      3. Try It Yourself
                    </h2>
                    <p className="text-[14px] text-[#64748B] dark:text-slate-400">
                      Experiment below and watch the measurement odds update live.
                    </p>
                  </div>
                  {lesson.sample_circuit && (
                    <button
                      type="button"
                      onClick={handleTryInStudio}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-[13px] font-semibold text-[#4F46E5] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400"
                    >
                      <Atom className="h-4 w-4" /> Open in Circuit Studio
                    </button>
                  )}
                </div>
              </div>

              <LessonVisualDispatcher type={lesson.visual_widget_type} />
            </section>
          )}

          {/* Step 4: Practice */}
          {step === 4 && (
            <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900 space-y-5">
              <div>
                <h2 className="text-[22px] sm:text-[24px] font-semibold text-[#0F172A] dark:text-white">
                  4. Quick Practice Check
                </h2>
                <p className="mt-1 text-[14px] text-[#64748B] dark:text-slate-400">
                  Answer these quick questions to check your intuition.
                </p>
              </div>

              {lesson.quick_check.length === 0 ? (
                <p className="text-[15px] text-[#64748B]">No check questions for this lesson—continue to Step 5!</p>
              ) : (
                <div className="space-y-4">
                  {lesson.quick_check.map((qc, qIdx) => {
                    const chosen = selectedChecks[qIdx];
                    const answered = chosen !== undefined;
                    const isCorrect = chosen === qc.correct_index;
                    return (
                      <div
                        key={qIdx}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/40 space-y-3"
                      >
                        <div className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                          {qIdx + 1}. {qc.question}
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {qc.options.map((opt, optIdx) => {
                            const selectedThis = chosen === optIdx;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => setSelectedChecks((s) => ({ ...s, [qIdx]: optIdx }))}
                                className={`rounded-lg border px-3.5 py-2.5 text-left text-[14px] transition-colors ${
                                  selectedThis
                                    ? optIdx === qc.correct_index
                                      ? "border-[#16A34A] bg-[#16A34A]/10 font-semibold text-[#16A34A]"
                                      : "border-[#DC2626] bg-[#DC2626]/10 font-semibold text-[#DC2626]"
                                    : "border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {answered && (
                          <div
                            className={`flex items-start gap-2 rounded-lg p-3 text-[13px] ${
                              isCorrect
                                ? "bg-[#16A34A]/10 text-[#16A34A]"
                                : "bg-[#DC2626]/10 text-[#DC2626]"
                            }`}
                          >
                            {isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                            )}
                            <div>
                              {isCorrect ? (
                                <span>
                                  <strong>Nice work!</strong> {qc.explanation}
                                </span>
                              ) : (
                                <span>
                                  <strong>Not quite.</strong> {qc.wrong_hint || qc.explanation}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Step 5: Remember */}
          {step === 5 && (
            <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900 space-y-6">
              <div>
                <h2 className="text-[22px] sm:text-[24px] font-semibold text-[#0F172A] dark:text-white">
                  5. Remember What You Learned
                </h2>
                <p className="mt-1 text-[14px] text-[#64748B] dark:text-slate-400">
                  Quick summary before moving on to your next step.
                </p>
              </div>

              <ul className="space-y-2.5 text-[15px] text-[#0F172A] dark:text-slate-200">
                {lesson.takeaways.map((t, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleToggleComplete}
                  disabled={savingComplete}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-[14px] font-semibold transition-colors ${
                    lesson.completed
                      ? "bg-[#16A34A] text-white"
                      : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#16A34A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {lesson.completed ? "Completed" : "Mark Lesson Complete"}
                </button>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/quizzes/${lesson.topic_slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-[13px] font-medium text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:text-slate-200"
                  >
                    <HelpCircle className="h-4 w-4 text-[#4F46E5]" /> Practice Quiz
                  </Link>
                  <Link
                    href={`/tutor?lesson=${encodeURIComponent(displayTitle)}&prompt=${encodeURIComponent(
                      `Explain ${displayTitle} simply with an everyday example`
                    )}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-[13px] font-medium text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:text-slate-200"
                  >
                    <MessageSquare className="h-4 w-4 text-[#4F46E5]" /> Ask AI Tutor
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* Step Navigation Controls */}
          <div className="flex items-center justify-between gap-4 pt-1">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5 text-[14px] font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <ArrowLeft className="h-4 w-4" /> Back to {STEPS[step - 2].label}
              </button>
            ) : lesson.prev_lesson ? (
              <Link
                href={`/learning/${lesson.prev_lesson.slug}`}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5 text-[14px] font-medium text-[#64748B] hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <ArrowLeft className="h-4 w-4" /> Previous Lesson
              </Link>
            ) : (
              <span />
            )}

            {step < STEPS.length ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length, s + 1))}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700"
              >
                Next: {STEPS[step].label}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : lesson.next_lesson ? (
              <Link
                href={`/learning/${lesson.next_lesson.slug}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700"
              >
                Next Lesson: {getSimpleLessonTitle(lesson.next_lesson.slug, lesson.next_lesson.title)}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                href="/learning"
                className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700"
              >
                Finish & Return to Learn
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
