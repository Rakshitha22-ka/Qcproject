"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Bot, CheckCircle2, Lightbulb, Trophy, XCircle } from "lucide-react";
import { CircuitStudioWorkspace } from "@/components/circuit-composer/CircuitStudioWorkspace";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiRequest } from "@/lib/api";
import { ChallengeItem, CircuitDefinition } from "@/types/quantum";

export default function ChallengeDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [challenge, setChallenge] = useState<ChallengeItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [revealedHints, setRevealedHints] = useState(0);
  const [feedback, setFeedback] = useState<{
    passed: boolean;
    score: number;
    fidelity: number;
    feedback: string;
    solution_explanation?: string | null;
  } | null>(null);

  const loadChallenge = useCallback(() => {
    if (!params?.slug) return;
    apiRequest<{ challenge: ChallengeItem }>(`/challenges/${params.slug}`)
      .then((res) => setChallenge(res.challenge))
      .catch(() => setChallenge(null))
      .finally(() => setLoading(false));
  }, [params?.slug]);

  useEffect(() => {
    loadChallenge();
  }, [loadChallenge]);

  const handleSubmitSolution = async (circuit: CircuitDefinition) => {
    if (!challenge) return;
    if (!user) {
      router.push("/login");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        passed: boolean;
        score: number;
        fidelity: number;
        feedback: string;
        solution_explanation?: string | null;
      }>(`/challenges/${challenge.slug}/submit`, {
        method: "POST",
        body: JSON.stringify(circuit),
      });
      setFeedback(res);
      loadChallenge();
    } catch (err) {
      setFeedback({
        passed: false,
        score: 0,
        fidelity: 0,
        feedback: (err as Error).message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title={challenge?.title || "Challenge Arena"}
      subtitle={challenge ? `${challenge.topic_title} • ${challenge.difficulty} • ${challenge.num_qubits} qubit(s)` : ""}
      actions={
        <div className="flex items-center gap-2">
          {challenge && (
            <Link
              href={`/tutor?challenge=${encodeURIComponent(challenge.title)}&prompt=${encodeURIComponent(`Give me a gentle hint without spoiling the full solution for ${challenge.title}: ${challenge.problem_statement}`)}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EEF2FF] px-3 py-1.5 text-[13px] font-semibold text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              <Bot className="h-3.5 w-3.5" /> Ask AI Tutor
            </Link>
          )}
          <Link
            href="/practice?tab=challenges"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[13px] font-medium dark:border-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All Challenges
          </Link>
        </div>
      }
      fullBleed
    >
      {loading ? (
        <div className="p-10 text-center text-[15px] text-[#64748B]">Loading challenge workspace...</div>
      ) : !challenge ? (
        <div className="p-10 text-center text-[15px] text-[#64748B]">Challenge not found.</div>
      ) : (
        <div className="p-4 sm:p-6 space-y-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#4F46E5]">
                  <Trophy className="h-4 w-4" />
                  <span>{challenge.difficulty} Challenge</span>
                  {challenge.passed && (
                    <span className="rounded-full bg-[#16A34A]/15 px-2.5 py-0.5 text-[#16A34A]">
                      Solved
                    </span>
                  )}
                </div>
                <p className="text-[15px] text-[#0F172A] dark:text-slate-200 leading-relaxed">
                  {challenge.problem_statement}
                </p>
                <p className="text-[13px] text-[#64748B] dark:text-slate-400">
                  <strong>Goal:</strong> {challenge.learning_objective} • <strong>Target:</strong>{" "}
                  {challenge.expected_result_description}
                </p>
              </div>

              <div className="flex gap-2">
                {revealedHints < challenge.hints.length && (
                  <button
                    type="button"
                    onClick={() => setRevealedHints((h) => h + 1)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[13px] font-semibold text-[#4F46E5] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    Show Hint {revealedHints + 1}/{challenge.hints.length}
                  </button>
                )}
              </div>
            </div>

            {revealedHints > 0 && (
              <div className="rounded-lg border border-[#E2E8F0] bg-[#EEF2FF]/60 p-3 text-[13px] text-[#0F172A] dark:border-slate-700 dark:bg-indigo-500/10 dark:text-slate-200 space-y-1">
                {challenge.hints.slice(0, revealedHints).map((h, i) => (
                  <div key={i}>
                    <strong>Hint {i + 1}:</strong> {h}
                  </div>
                ))}
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-lg border p-4 text-[13px] space-y-1.5 ${
                  feedback.passed
                    ? "border-[#16A34A]/40 bg-[#16A34A]/10 text-[#16A34A]"
                    : "border-[#DC2626]/40 bg-[#DC2626]/5 text-[#DC2626]"
                }`}
              >
                <div className="flex items-center gap-2 text-[15px] font-semibold">
                  {feedback.passed ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  {feedback.passed
                    ? `Challenge Passed! Score: ${feedback.score}/100 (Fidelity ${(feedback.fidelity * 100).toFixed(1)}%)`
                    : `Not Solved Yet — Score: ${feedback.score}/100`}
                </div>
                <p>{feedback.feedback}</p>
                {feedback.solution_explanation && (
                  <p className="pt-1 text-[#0F172A] dark:text-slate-200">
                    <strong>Explanation:</strong> {feedback.solution_explanation}
                  </p>
                )}
              </div>
            )}
          </div>

          <CircuitStudioWorkspace
            initialCircuit={challenge.starter_circuit}
            mode="challenge"
            lockedQubits
            onSubmitChallenge={handleSubmitSolution}
            challengeSubmitting={submitting}
          />

          {challenge.attempts && challenge.attempts.length > 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-[15px] font-semibold mb-3">Submission History</h3>
              <div className="space-y-2">
                {challenge.attempts.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] p-3 text-[13px] dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${a.passed ? "text-[#16A34A]" : "text-[#DC2626]"}`}>
                        {a.passed ? "PASS" : "RETRY"}
                      </span>
                      <span className="font-mono">Score: {a.score}</span>
                      <span className="font-mono text-[#64748B]">Fidelity: {(a.fidelity * 100).toFixed(1)}%</span>
                    </div>
                    <span className="text-[#64748B]">{new Date(a.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
