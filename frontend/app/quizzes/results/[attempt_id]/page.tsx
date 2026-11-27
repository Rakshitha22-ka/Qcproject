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
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Retake Quiz
          </Link>
        ) : undefined
      }
    >
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading quiz results...</div>
      ) : !detail ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-navy-800 dark:bg-navy-900">
          Quiz attempt not found.
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900">
            <div>
              <span className="text-xs uppercase tracking-wider text-slate-400">Final Score</span>
              <div className="mt-1 font-mono text-3xl font-extrabold text-sky-500">
                {detail.attempt.percentage}% ({detail.attempt.score}/{detail.attempt.total_questions})
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {detail.attempt.percentage >= 80
                  ? "Strong grasp! Your topic mastery and dashboard achievements have been updated."
                  : "Great practice! Review the explanations below and revisit the interactive lesson."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/learning/${revisionSlug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-400"
              >
                <BookOpen className="h-3.5 w-3.5" /> Review Topic Lesson
              </Link>
              <Link
                href="/dashboard"
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold dark:border-navy-700"
              >
                Dashboard
              </Link>
              <Link
                href="/quizzes"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold dark:border-navy-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> All Quizzes
              </Link>
            </div>
          </div>

          <div className="space-y-4">
            {detail.answers.map((a, idx) => (
              <div
                key={a.question_id}
                className={`rounded-2xl border p-5 ${
                  a.is_correct
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : "border-rose-500/40 bg-rose-500/5"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold">
                    {idx + 1}. {a.question_text}
                  </h3>
                  {a.is_correct ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-rose-400 shrink-0" />
                  )}
                </div>

                <div className="mt-3 space-y-1 text-xs">
                  <div>
                    <span className="text-slate-400">Your answer: </span>
                    <span className={a.is_correct ? "font-semibold text-emerald-400" : "font-semibold text-rose-400"}>
                      {a.options[a.selected_option_index]}
                    </span>
                  </div>
                  {!a.is_correct && (
                    <div>
                      <span className="text-slate-400">Correct answer: </span>
                      <span className="font-semibold text-emerald-400">
                        {a.options[a.correct_option_index]}
                      </span>
                    </div>
                  )}
                </div>

                <p className="mt-3 rounded-xl bg-white/80 p-3 text-xs text-slate-700 dark:bg-navy-900/90 dark:text-slate-200">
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
