"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, ChevronDown, HelpCircle, Trophy } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiRequest } from "@/lib/api";
import { ChallengeItem, QuizTopicSummary } from "@/types/quantum";

interface AttemptSummary {
  id: string;
  topic_slug: string;
  topic_title: string;
  score: number;
  total_questions: number;
  percentage: number;
  completed_at: string;
}

function PracticeContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const initialTab = searchParams.get("tab") === "challenges" ? "challenges" : "quizzes";

  const [tab, setTab] = useState<"quizzes" | "challenges">(initialTab);
  const [quizzes, setQuizzes] = useState<QuizTopicSummary[]>([]);
  const [challenges, setChallenges] = useState<ChallengeItem[]>([]);
  const [history, setHistory] = useState<AttemptSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<{ quizzes: QuizTopicSummary[] }>("/quizzes"),
      apiRequest<{ challenges: ChallengeItem[] }>("/challenges"),
      user ? apiRequest<{ attempts: AttemptSummary[] }>("/quizzes/attempts/history") : Promise.resolve({ attempts: [] }),
    ])
      .then(([qRes, cRes, hRes]) => {
        setQuizzes(qRes.quizzes);
        setChallenges(cRes.challenges);
        setHistory(hRes.attempts);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <AppShell
      title="Practice"
      subtitle="Test your understanding with topic quizzes or build circuits in interactive challenges"
      actions={
        <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab("quizzes")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-semibold transition-colors ${
              tab === "quizzes" ? "bg-[#4F46E5] text-white" : "text-[#64748B] hover:text-[#0F172A] dark:text-slate-300"
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" /> Quizzes
          </button>
          <button
            type="button"
            onClick={() => setTab("challenges")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-semibold transition-colors ${
              tab === "challenges"
                ? "bg-[#4F46E5] text-white"
                : "text-[#64748B] hover:text-[#0F172A] dark:text-slate-300"
            }`}
          >
            <Trophy className="h-3.5 w-3.5" /> Circuit Challenges
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="py-12 text-center text-[15px] text-[#64748B]">Loading practice activities...</div>
      ) : tab === "quizzes" ? (
        <div className="space-y-6">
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
                      <CheckCircle2 className="h-4 w-4" /> Best score: {q.best_percentage}%
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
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
            <details className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] dark:border-slate-800 dark:bg-slate-900">
              <summary className="flex cursor-pointer items-center justify-between p-5 text-[15px] font-semibold text-[#0F172A] dark:text-white">
                <span>Past Quiz Attempts ({history.length})</span>
                <ChevronDown className="h-4 w-4 text-[#64748B]" />
              </summary>
              <div className="overflow-x-auto border-t border-[#E2E8F0] p-5 dark:border-slate-800">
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
                        <td className="py-2.5 pr-4 font-mono">
                          {h.score}/{h.total_questions}
                        </td>
                        <td className="py-2.5 pr-4 font-mono font-semibold text-[#4F46E5]">{h.percentage}%</td>
                        <td className="py-2.5">
                          <Link href={`/quizzes/results/${h.id}`} className="font-semibold text-[#4F46E5] hover:underline">
                            Review Answers
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {challenges.map((ch) => (
            <div
              key={ch.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 font-semibold capitalize text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300">
                    {ch.difficulty} • {ch.num_qubits} qubit{ch.num_qubits > 1 ? "s" : ""}
                  </span>
                  {ch.passed && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#16A34A]">
                      <CheckCircle2 className="h-4 w-4" /> Completed ({ch.best_score} pts)
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-[18px] font-semibold text-[#0F172A] dark:text-white">{ch.title}</h2>
                <p className="mt-1.5 text-[14px] text-[#64748B] dark:text-slate-400 leading-relaxed">
                  {ch.learning_objective || ch.problem_statement}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                <Link
                  href={`/challenges/${ch.slug}`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] py-2 text-[14px] font-semibold text-white hover:bg-indigo-700"
                >
                  {ch.passed ? "Practice Again" : "Start Challenge"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-[14px] text-[#64748B]">Loading Practice...</div>}>
      <PracticeContent />
    </Suspense>
  );
}
