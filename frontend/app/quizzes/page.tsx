"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, HelpCircle, Trophy } from "lucide-react";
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
      title="Practice — Quizzes"
      subtitle="Short multiple-choice checks to reinforce each topic"
      actions={
        <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 dark:border-slate-700 dark:bg-slate-800">
          <Link href="/quizzes" className="inline-flex items-center gap-1.5 rounded-md bg-[#4F46E5] px-3 py-1.5 text-[13px] font-semibold text-white">
            <HelpCircle className="h-3.5 w-3.5" /> Quizzes
          </Link>
          <Link href="/challenges" className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium text-[#64748B] hover:text-[#0F172A] dark:text-slate-300">
            <Trophy className="h-3.5 w-3.5" /> Circuit Challenges
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="py-12 text-center text-[15px] text-[#64748B]">Loading quizzes...</div>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {quizzes.map((q) => (
              <div
                key={q.topic_id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 font-semibold capitalize text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300">
                      {q.difficulty}
                    </span>
                    <span className="font-mono text-[#64748B]">{q.question_count} questions</span>
                  </div>
                  <h2 className="mt-3 text-[18px] font-semibold text-[#0F172A] dark:text-white">{q.title}</h2>
                  {q.best_percentage !== null && (
                    <div className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-[#16A34A]">
                      <CheckCircle2 className="h-4 w-4" /> Best: {q.best_percentage}%
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-[#E2E8F0] pt-3 dark:border-slate-800">
                  <Link
                    href={`/quizzes/${q.topic_slug}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] py-2 text-[14px] font-semibold text-white hover:bg-indigo-700"
                  >
                    {q.attempts_count > 0 ? "Retake Quiz" : "Start Quiz"}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {user && history.length > 0 && (
            <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="h-4 w-4 text-[#4F46E5]" />
                <h2 className="text-[18px] font-semibold">Recent Attempts</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[#E2E8F0] text-[12px] uppercase text-[#64748B] dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-4">Topic</th>
                      <th className="py-2 pr-4">Score</th>
                      <th className="py-2 pr-4">Percentage</th>
                      <th className="py-2">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {history.map((h) => (
                      <tr key={h.id}>
                        <td className="py-2.5 pr-4 font-medium">{h.topic_title}</td>
                        <td className="py-2.5 pr-4 font-mono">{h.score}/{h.total_questions}</td>
                        <td className="py-2.5 pr-4 font-mono font-semibold text-[#4F46E5]">{h.percentage}%</td>
                        <td className="py-2.5">
                          <Link href={`/quizzes/results/${h.id}`} className="font-semibold text-[#4F46E5] hover:underline">
                            View Answers
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </AppShell>
  );
}
