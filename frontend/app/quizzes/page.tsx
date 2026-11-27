"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, HelpCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiRequest } from "@/lib/api";
import { QuizTopicSummary } from "@/types/quantum";

interface AttemptSummary {
  id: string;
  topic_slug: string;
  topic_title: string;
  score: number;
  total_questions: number;
  percentage: number;
  completed_at: string;
}

export default function QuizzesHubPage() {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizTopicSummary[]>([]);
  const [history, setHistory] = useState<AttemptSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<{ quizzes: QuizTopicSummary[] }>("/quizzes"),
      user ? apiRequest<{ attempts: AttemptSummary[] }>("/quizzes/attempts/history") : Promise.resolve({ attempts: [] }),
    ])
      .then(([qRes, hRes]) => {
        setQuizzes(qRes.quizzes);
        setHistory(hRes.attempts);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <AppShell
      title="Quantum Quizzes"
      subtitle="Test conceptual mastery across every module and update your personalized recommendations"
    >
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading quizzes...</div>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {quizzes.map((q) => (
              <div
                key={q.topic_id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 font-semibold text-violet-400 uppercase">
                      {q.difficulty}
                    </span>
                    <span className="font-mono text-slate-400">{q.question_count} questions</span>
                  </div>
                  <h2 className="mt-3 text-base font-bold">{q.title}</h2>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{q.description}</p>
                </div>

                <div className="mt-4 space-y-3 border-t border-slate-200 pt-3 dark:border-navy-800">
                  {q.best_percentage !== null && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Best: {q.best_percentage}%
                      </span>
                      <span className="text-slate-400">{q.attempts_count} attempt(s)</span>
                    </div>
                  )}
                  <Link
                    href={`/quizzes/${q.topic_slug}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                  >
                    {q.attempts_count > 0 ? "Retake Quiz" : "Start Quiz"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {user && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="h-4 w-4 text-sky-500" />
                <h2 className="text-base font-bold">Attempt History</h2>
              </div>
              {history.length === 0 ? (
                <p className="text-xs text-slate-500">No quiz attempts recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-500 dark:border-navy-800">
                      <tr>
                        <th className="py-2 pr-4">Topic</th>
                        <th className="py-2 pr-4">Score</th>
                        <th className="py-2 pr-4">Percentage</th>
                        <th className="py-2 pr-4">Date</th>
                        <th className="py-2">Review</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-navy-800">
                      {history.map((h) => (
                        <tr key={h.id}>
                          <td className="py-2.5 pr-4 font-semibold">{h.topic_title}</td>
                          <td className="py-2.5 pr-4 font-mono">
                            {h.score}/{h.total_questions}
                          </td>
                          <td className="py-2.5 pr-4 font-mono font-bold text-sky-500">{h.percentage}%</td>
                          <td className="py-2.5 pr-4 text-slate-400">
                            {new Date(h.completed_at).toLocaleString()}
                          </td>
                          <td className="py-2.5">
                            <Link
                              href={`/quizzes/results/${h.id}`}
                              className="font-semibold text-sky-500 hover:underline"
                            >
                              View Answers
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {!user && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-300 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 shrink-0" />
              Sign in before submitting a quiz so your results persist and update your personalized recommendations.
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
