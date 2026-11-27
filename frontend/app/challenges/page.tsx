"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Trophy } from "lucide-react";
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
      title="Quantum Challenge Arena"
      subtitle="Solve quantum circuit challenges verified via genuine Qiskit state fidelity & probability distributions"
    >
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading challenges...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {challenges.map((ch) => (
            <Link
              key={ch.id}
              href={`/challenges/${ch.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:border-sky-500 transition dark:border-navy-800 dark:bg-navy-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-400 uppercase">
                    {ch.difficulty} • {ch.num_qubits} qubit{ch.num_qubits > 1 ? "s" : ""}
                  </span>
                  {ch.passed ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" /> Solved ({ch.best_score} pts)
                    </span>
                  ) : (
                    <span className="text-slate-400 font-mono">{ch.attempts_count || 0} attempts</span>
                  )}
                </div>

                <h2 className="mt-3 text-base font-bold group-hover:text-sky-500 transition flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
                  {ch.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {ch.problem_statement}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-xs dark:border-navy-800">
                <span className="text-slate-400">{ch.topic_title}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-sky-500">
                  Open Arena <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
