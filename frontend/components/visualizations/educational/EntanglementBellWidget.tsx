"use client";

import React, { useState } from "react";
import { Play, Sparkles } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { SimulationResponse } from "@/types/quantum";

export function EntanglementBellWidget() {
  const [antiCorrelated, setAntiCorrelated] = useState(false);
  const [sim, setSim] = useState<SimulationResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const runRealBell = async (flipQ1: boolean) => {
    setAntiCorrelated(flipQ1);
    setLoading(true);
    try {
      const ops = [
        { id: "eb-h", gate: "H", column: 0, targets: [0], controls: [] },
        ...(flipQ1 ? [{ id: "eb-x", gate: "X", column: 0, targets: [1], controls: [] }] : []),
        { id: "eb-cx", gate: "CX", column: 1, targets: [1], controls: [0] },
        { id: "eb-m0", gate: "MEASURE", column: 2, targets: [0], controls: [], classical_bit: 0 },
        { id: "eb-m1", gate: "MEASURE", column: 2, targets: [1], controls: [], classical_bit: 1 },
      ];
      const res = await apiRequest<SimulationResponse>("/quantum/simulate", {
        method: "POST",
        body: JSON.stringify({
          circuit: { num_qubits: 2, num_clbits: 2, operations: ops },
          shots: 1024,
        }),
      });
      setSim(res);
    } finally {
      setLoading(false);
    }
  };

  const probs =
    sim?.theoretical_probabilities ||
    (antiCorrelated ? { "00": 0, "01": 0.5, "10": 0.5, "11": 0 } : { "00": 0.5, "01": 0, "10": 0, "11": 0.5 });

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
            Entangled Bell Pair Experiment (Live Qiskit)
          </h4>
          <p className="text-[13px] text-[#64748B] dark:text-slate-400">
            Run a real 2-qubit circuit and see how measuring one qubit determines the other.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => runRealBell(false)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
          >
            <Play className="h-3.5 w-3.5" /> Run Matching Pair (|00⟩ / |11⟩)
          </button>
          <button
            type="button"
            onClick={() => runRealBell(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-semibold text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#4F46E5]" /> Run Opposite Pair (|01⟩ / |10⟩)
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-950">
        <svg viewBox="0 0 360 110" className="w-full max-w-md mx-auto">
          <text x="10" y="34" fill="#64748B" fontSize="11" fontFamily="monospace">q0 |0⟩</text>
          <line x1="58" y1="30" x2="335" y2="30" stroke="#94A3B8" strokeWidth="2" />
          <text x="10" y="84" fill="#64748B" fontSize="11" fontFamily="monospace">q1 |0⟩</text>
          <line x1="58" y1="80" x2="335" y2="80" stroke="#94A3B8" strokeWidth="2" />

          <rect x="92" y="14" width="32" height="32" rx="6" fill="#4F46E5" />
          <text x="108" y="35" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">H</text>

          {antiCorrelated && (
            <>
              <rect x="92" y="64" width="32" height="32" rx="6" fill="#0F172A" />
              <text x="108" y="85" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">X</text>
            </>
          )}

          <line x1="185" y1="30" x2="185" y2="80" stroke="#4F46E5" strokeWidth="2.5" />
          <circle cx="185" cy="30" r="5" fill="#4F46E5" />
          <circle cx="185" cy="80" r="12" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="2" />
          <line x1="185" y1="72" x2="185" y2="88" stroke="#4F46E5" strokeWidth="2" />
          <line x1="177" y1="80" x2="193" y2="80" stroke="#4F46E5" strokeWidth="2" />

          <rect x="255" y="16" width="28" height="28" rx="6" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.5" />
          <text x="269" y="34" textAnchor="middle" fill="#4F46E5" fontSize="11" fontWeight="700">M</text>
          <rect x="255" y="66" width="28" height="28" rx="6" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.5" />
          <text x="269" y="84" textAnchor="middle" fill="#4F46E5" fontSize="11" fontWeight="700">M</text>
        </svg>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
        {(["00", "01", "10", "11"] as const).map((bs) => {
          const p = (probs[bs] || 0) * 100;
          const cnt = sim?.counts[bs];
          return (
            <div key={bs} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="font-mono text-[13px] font-semibold text-[#4F46E5]">|{bs}⟩</div>
              <div className="mt-0.5 font-mono text-[18px] font-bold text-[#0F172A] dark:text-white">{p.toFixed(0)}%</div>
              {cnt !== undefined && <div className="text-[12px] text-[#64748B]">{cnt} shots</div>}
            </div>
          );
        })}
      </div>

      {sim?.stats && (
        <div className="rounded-lg border border-[#16A34A]/30 bg-[#16A34A]/5 p-3.5 text-[14px] text-[#0F172A] dark:text-slate-200">
          {sim.beginner_explanation}
        </div>
      )}
    </div>
  );
}
