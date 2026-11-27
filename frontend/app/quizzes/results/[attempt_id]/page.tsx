"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiRequest } from "@/lib/api";

interface AttemptDetail {
  attempt: {
    id: string;
    topic_slug: string;
    topic_title: string;
    score: number;
    total_questions: number;
    percentage: number;
    completed_at: string;
  };
  answers: {
    question_id: string;
    question_text: string;
    options: string[];
    selected_option_index: number;
    correct_option_index: number;
    is_correct: boolean;
    explanation: string;
  }[];
}

const TOPIC_REVISION_LESSON: Record<string, string> = {
  "quantum-foundations": "classical-bits-vs-qubits",
  "superposition-measurement": "quantum-superposition",
  "quantum-gates-circuits": "single-qubit-gates",
  "entanglement-protocols": "bell-states",
  "interference-oracles": "quantum-interference",
  "advanced-algorithms-apps": "grovers-algorithm",
};

export default function QuizResultsPage() {
  const params = useParams<{ attempt_id: string }>();
  const [detail, setDetail] = useState<AttemptDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.attempt_id) return;
    apiRequest<AttemptDetail>(`/quizzes/attempts/${params.attempt_id}`)
      .then(setDetail)
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [params?.attempt_id]);

  const revisionSlug = detail ? TOPIC_REVISION_LESSON[detail.attempt.topic_slug] || "intro-to-quantum-computing" : "";

  return (
    <AppShell
      title={detail ? `${detail.attempt.topic_title} — Results` : "Quiz Results"}
      subtitle="Detailed feedback, score breakdown, and recommended revision"
      actions={
        detail ? (
          <Link
            href={`/quizzes/${detail.attempt.topic_slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Retake Quiz
          </Link>
        ) : undefined
      }
    >
      {loading ? (
        <div className="py-12 text-center text-[15px] text-[#64748B]">Loading quiz results...</div>
      ) : !detail ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          Quiz attempt not found.
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <span className="text-[12px] uppercase tracking-wider text-[#64748B]">Final Score</span>
              <div className="mt-1 font-mono text-[28px] font-bold text-[#4F46E5]">
                {detail.attempt.percentage}% ({detail.attempt.score}/{detail.attempt.total_questions})
              </div>
              <p className="mt-1 text-[14px] text-[#64748B] dark:text-slate-300">
                {detail.attempt.percentage >= 80
                  ? "Great job! Your mastery and progress have been updated."
                  : "Good effort! Review the clear explanations below and revisit the lesson."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/learning/${revisionSlug}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EEF2FF] px-3.5 py-2 text-[13px] font-semibold text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                <BookOpen className="h-3.5 w-3.5" /> Review Lesson
              </Link>
              <Link
                href="/progress"
                className="rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-[13px] font-medium dark:border-slate-700"
              >
                My Progress
              </Link>
              <Link
                href="/practice"
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-[13px] font-medium dark:border-slate-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Practice
              </Link>
            </div>
          </div>

          <div className="space-y-4">
            {detail.answers.map((a, idx) => (
              <div
                key={a.question_id}
                className={`rounded-xl border p-5 ${
                  a.is_correct
                    ? "border-[#16A34A]/35 bg-[#16A34A]/5"
                    : "border-[#DC2626]/35 bg-[#DC2626]/5"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                    {idx + 1}. {a.question_text}
                  </h3>
                  {a.is_correct ? (
                    <CheckCircle2 className="h-5 w-5 text-[#16A34A] shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-[#DC2626] shrink-0" />
                  )}
                </div>

                <div className="mt-3 space-y-1 text-[13px]">
                  <div>
                    <span className="text-[#64748B]">Your answer: </span>
                    <span className={a.is_correct ? "font-semibold text-[#16A34A]" : "font-semibold text-[#DC2626]"}>
                      {a.options[a.selected_option_index]}
                    </span>
                  </div>
                  {!a.is_correct && (
                    <div>
                      <span className="text-[#64748B]">Correct answer: </span>
                      <span className="font-semibold text-[#16A34A]">
                        {a.options[a.correct_option_index]}
                      </span>
                    </div>
                  )}
                </div>

                <p className="mt-3 rounded-lg bg-[#FFFFFF] p-3 text-[13px] text-[#0F172A] border border-[#E2E8F0] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  <strong>Why:</strong> {a.explanation}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
