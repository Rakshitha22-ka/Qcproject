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
            href="/quizzes"
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-navy-700"
          >
            Back
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading questions...</div>
      ) : questions.length === 0 ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-navy-800 dark:bg-navy-900">
          <p className="text-sm text-slate-500">No questions match this difficulty filter. Try &ldquo;All Difficulties&rdquo;.</p>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Progress Header */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <span className="font-mono text-sky-500">
                {answeredCount}/{questions.length} answered ({progressPct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
              <div className="h-full bg-sky-500 transition-all" style={{ width: `${progressPct}%` }} />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {questions.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-7 w-7 rounded-lg font-mono text-xs font-bold transition ${
                    idx === currentIdx
                      ? "bg-sky-600 text-white"
                      : answers[q.id] !== undefined
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "border border-slate-200 text-slate-500 dark:border-navy-700"
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Question Card */}
          {currentQ && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 font-semibold text-violet-400 uppercase">
                  {currentQ.difficulty}
                </span>
              </div>
              <h2 className="text-base font-bold leading-relaxed">{currentQ.question_text}</h2>

              <div className="space-y-2.5">
                {currentQ.options.map((opt, optIdx) => {
                  const chosen = answers[currentQ.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }))}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                        chosen
                          ? "border-sky-500 bg-sky-500/15 font-semibold text-sky-400"
                          : "border-slate-200 hover:border-sky-400 dark:border-navy-800 dark:hover:border-sky-500/60"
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
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-500">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-navy-800">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold disabled:opacity-40 dark:border-navy-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Previous
                </button>

                <div className="flex gap-2">
                  {currentIdx + 1 < questions.length ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                    >
                      Next <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting || answeredCount < questions.length}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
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
