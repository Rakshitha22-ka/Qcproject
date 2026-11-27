"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiRequest } from "@/lib/api";
import { QuizQuestionPublic } from "@/types/quantum";

export default function QuizRunnerPage() {
  const params = useParams<{ topic_slug: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [topicTitle, setTopicTitle] = useState("Topic Quiz");
  const [difficulty, setDifficulty] = useState("all");
  const [questions, setQuestions] = useState<QuizQuestionPublic[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.topic_slug) return;
    setLoading(true);
    apiRequest<{ topic: { title: string }; questions: QuizQuestionPublic[] }>(
      `/quizzes/${params.topic_slug}?difficulty=${difficulty}`
    )
      .then((res) => {
        setTopicTitle(res.topic.title);
        setQuestions(res.questions);
        setCurrentIdx(0);
        setAnswers({});
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [params?.topic_slug, difficulty]);

  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const progressPct = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0;

  const handleSubmit = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (answeredCount === 0) {
      setError("Answer at least one question before submitting.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        difficulty,
        answers: Object.entries(answers).map(([question_id, selected_option_index]) => ({
          question_id,
          selected_option_index,
        })),
      };
      const res = await apiRequest<{ attempt_id: string }>(`/quizzes/${params.topic_slug}/submit`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      router.push(`/quizzes/results/${res.attempt_id}`);
    } catch (err) {
      setError((err as Error).message || "Failed to submit quiz");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title={`${topicTitle} — Quiz`}
      subtitle="Select an answer for each question and submit to evaluate your score"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-navy-700 dark:bg-navy-900"
          >
            <option value="all">All Difficulties</option>
            <option value="beginner">Beginner Only</option>
            <option value="intermediate">Intermediate Only</option>
          </select>
          <Link
            href="/practice"
            className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[13px] font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            Back to Practice
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="py-12 text-center text-[15px] text-[#64748B]">Loading questions...</div>
      ) : questions.length === 0 ? (
        <div className="mx-auto max-w-xl rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[15px] text-[#64748B]">No questions match this difficulty filter. Try &ldquo;All Difficulties&rdquo;.</p>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Progress Header */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-[13px] mb-2">
              <span className="font-semibold text-[#0F172A] dark:text-white">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <span className="font-mono font-semibold text-[#4F46E5]">
                {answeredCount}/{questions.length} answered ({progressPct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div className="h-full bg-[#4F46E5] transition-all" style={{ width: `${progressPct}%` }} />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {questions.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-7 w-7 rounded-lg font-mono text-xs font-bold transition ${
                    idx === currentIdx
                      ? "bg-[#4F46E5] text-white"
                      : answers[q.id] !== undefined
                      ? "bg-[#16A34A]/15 text-[#16A34A] border border-[#16A34A]/40"
                      : "border border-[#E2E8F0] text-[#64748B] dark:border-slate-700"
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Question Card */}
          {currentQ && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 font-semibold text-[#4F46E5] uppercase dark:bg-indigo-500/15 dark:text-indigo-300">
                  {currentQ.difficulty}
                </span>
              </div>
              <h2 className="text-[18px] font-semibold leading-relaxed text-[#0F172A] dark:text-white">{currentQ.question_text}</h2>

              <div className="space-y-2.5">
                {currentQ.options.map((opt, optIdx) => {
                  const chosen = answers[currentQ.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }))}
                      className={`flex w-full items-center gap-3 rounded-lg border p-3.5 text-left text-[15px] transition ${
                        chosen
                          ? "border-[#4F46E5] bg-[#EEF2FF] font-semibold text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300"
                          : "border-[#E2E8F0] hover:border-[#4F46E5] dark:border-slate-800 dark:hover:border-indigo-500"
                      }`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current font-mono text-xs">
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {error && (
                <div className="rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/5 p-2.5 text-xs text-[#DC2626]">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-4 py-2 text-[13px] font-medium disabled:opacity-40 dark:border-slate-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Previous
                </button>

                <div className="flex gap-2">
                  {currentIdx + 1 < questions.length ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
                    >
                      Next <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting || answeredCount < questions.length}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-4 py-2 text-[13px] font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {submitting ? "Grading..." : "Submit Quiz"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
