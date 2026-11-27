"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, HelpCircle, Trophy } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiRequest } from "@/lib/api";
import { ChallengeItem } from "@/types/quantum";

export default function ChallengeArenaPage() {
  const [challenges, setChallenges] = useState<ChallengeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ challenges: ChallengeItem[] }>("/challenges")
      .then((res) => setChallenges(res.challenges))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="Practice — Circuit Challenges"
      subtitle="Build circuits to reach target quantum states verified with Qiskit"
      actions={
        <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 dark:border-slate-700 dark:bg-slate-800">
          <Link href="/quizzes" className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium text-[#64748B] hover:text-[#0F172A] dark:text-slate-300">
            <HelpCircle className="h-3.5 w-3.5" /> Quizzes
          </Link>
          <Link href="/challenges" className="inline-flex items-center gap-1.5 rounded-md bg-[#4F46E5] px-3 py-1.5 text-[13px] font-semibold text-white">
            <Trophy className="h-3.5 w-3.5" /> Circuit Challenges
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="py-12 text-center text-[15px] text-[#64748B]">Loading challenges...</div>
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

              <div className="mt-5 border-t border-[#E2E8F0] pt-3 dark:border-slate-800">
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
