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

  const probs = sim?.theoretical_probabilities || (antiCorrelated
    ? { "00": 0, "01": 0.5, "10": 0.5, "11": 0 }
    : { "00": 0.5, "01": 0, "10": 0, "11": 0.5 });

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold">Live Qiskit Bell Entanglement Experiment</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Execute a real 2-qubit Bell circuit on Qiskit Aer and inspect why 01/10 vanish (or appear together!).
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => runRealBell(false)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-500"
          >
            <Play className="h-3.5 w-3.5" /> Run |Φ+⟩ (Same Pair)
          </button>
          <button
            type="button"
            onClick={() => runRealBell(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-500"
          >
            <Sparkles className="h-3.5 w-3.5" /> Run |Ψ+⟩ (Opposite Pair)
          </button>
        </div>
      </div>

      {/* Circuit Mini Visual */}
      <div className="rounded-xl border border-navy-800 bg-navy-950 p-3 text-white">
        <svg viewBox="0 0 360 110" className="w-full max-w-md mx-auto">
          <text x="10" y="34" fill="#94a3b8" fontSize="11" fontFamily="monospace">q0 |0⟩</text>
          <line x1="58" y1="30" x2="335" y2="30" stroke="#38bdf8" strokeOpacity="0.6" strokeWidth="2" />
          <text x="10" y="84" fill="#94a3b8" fontSize="11" fontFamily="monospace">q1 |0⟩</text>
          <line x1="58" y1="80" x2="335" y2="80" stroke="#38bdf8" strokeOpacity="0.6" strokeWidth="2" />

          <rect x="92" y="14" width="32" height="32" rx="6" fill="#0891b2" />
          <text x="108" y="35" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">H</text>

          {antiCorrelated && (
            <>
              <rect x="92" y="64" width="32" height="32" rx="6" fill="#2563eb" />
              <text x="108" y="85" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">X</text>
            </>
          )}

          <line x1="185" y1="30" x2="185" y2="80" stroke="#10b981" strokeWidth="2.5" />
          <circle cx="185" cy="30" r="5" fill="#34d399" />
          <circle cx="185" cy="80" r="12" fill="#091024" stroke="#34d399" strokeWidth="2" />
          <line x1="185" y1="72" x2="185" y2="88" stroke="#34d399" strokeWidth="2" />
          <line x1="177" y1="80" x2="193" y2="80" stroke="#34d399" strokeWidth="2" />

          <rect x="255" y="16" width="28" height="28" rx="6" fill="#e11d48" />
          <text x="269" y="34" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">M</text>
          <rect x="255" y="66" width="28" height="28" rx="6" fill="#e11d48" />
          <text x="269" y="84" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">M</text>
        </svg>
      </div>

      <div className="grid grid-cols-4 gap-2 text-center text-xs">
        {(["00", "01", "10", "11"] as const).map((bs) => {
          const p = (probs[bs] || 0) * 100;
          const cnt = sim?.counts[bs];
          return (
            <div key={bs} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-navy-800 dark:bg-navy-950">
              <div className="font-mono font-bold text-sky-400">|{bs}⟩</div>
              <div className="mt-1 font-mono text-base font-bold">{p.toFixed(0)}%</div>
              {cnt !== undefined && <div className="text-[10px] text-slate-400">{cnt} shots</div>}
            </div>
          );
        })}
      </div>

      {sim?.stats && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          {sim.beginner_explanation}
        </div>
      )}
    </div>
  );
}
