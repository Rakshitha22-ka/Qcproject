"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

type AlgoKey = "grover" | "dj" | "teleportation" | "qft";

interface AlgoStep {
  title: string;
  caption: string;
  bars: { label: string; amp: number }[];
}

const ALGO_DATA: Record<AlgoKey, { name: string; subtitle: string; steps: AlgoStep[] }> = {
  grover: {
    name: "Grover's Search (Target |11⟩)",
    subtitle: "Watch amplitudes flip and amplify the target state in one step.",
    steps: [
      { title: "1. Equal Start (H on both qubits)", caption: "Every item begins with equal amplitude +0.50 (25% chance each).", bars: [{ label: "|00⟩", amp: 0.5 }, { label: "|01⟩", amp: 0.5 }, { label: "|10⟩", amp: 0.5 }, { label: "|11⟩", amp: 0.5 }] },
      { title: "2. Mark the Target (Oracle)", caption: "The oracle flips ONLY target |11⟩ negative (-0.50).", bars: [{ label: "|00⟩", amp: 0.5 }, { label: "|01⟩", amp: 0.5 }, { label: "|10⟩", amp: 0.5 }, { label: "|11⟩", amp: -0.5 }] },
      { title: "3. Amplify (Diffusion)", caption: "Reflecting around the average boosts |11⟩ to 100% while canceling the rest!", bars: [{ label: "|00⟩", amp: 0.0 }, { label: "|01⟩", amp: 0.0 }, { label: "|10⟩", amp: 0.0 }, { label: "|11⟩", amp: 1.0 }] },
    ],
  },
  dj: {
    name: "Deutsch–Jozsa Algorithm",
    subtitle: "Tell a constant rule apart from a balanced rule in one query.",
    steps: [
      { title: "1. Start at |00⟩", caption: "Input qubits begin cleanly in |00⟩.", bars: [{ label: "|00⟩", amp: 1.0 }, { label: "|01⟩", amp: 0.0 }, { label: "|10⟩", amp: 0.0 }, { label: "|11⟩", amp: 0.0 }] },
      { title: "2. Query the Oracle", caption: "Balanced outputs stamp negative signs onto half of the superposition.", bars: [{ label: "|00⟩", amp: 0.5 }, { label: "|01⟩", amp: -0.5 }, { label: "|10⟩", amp: -0.5 }, { label: "|11⟩", amp: 0.5 }] },
      { title: "3. Recombine", caption: "Destructive interference clears |00⟩ completely—confirming a balanced rule in one shot!", bars: [{ label: "|00⟩", amp: 0.0 }, { label: "|01⟩", amp: 0.0 }, { label: "|10⟩", amp: 0.0 }, { label: "|11⟩", amp: 1.0 }] },
    ],
  },
  teleportation: {
    name: "Quantum Teleportation",
    subtitle: "Recreates Alice's qubit on Bob's wire using entanglement and 2 classical bits.",
    steps: [
      { title: "1. Share Entangled Pair", caption: "Alice holds the message qubit and shares an entangled pair with Bob.", bars: [{ label: "P(0)", amp: 0.71 }, { label: "P(1)", amp: 0.71 }] },
      { title: "2. Alice Measures & Calls Bob", caption: "Alice measures her qubits and sends 2 regular bits over a classical line.", bars: [{ label: "00", amp: 0.5 }, { label: "01", amp: 0.5 }, { label: "10", amp: 0.5 }, { label: "11", amp: 0.5 }] },
      { title: "3. Bob Applies Fix", caption: "After applying X/Z based on those 2 bits, Bob's qubit matches the original state!", bars: [{ label: "|0⟩ (75%)", amp: 0.87 }, { label: "|1⟩ (25%)", amp: 0.5 }] },
    ],
  },
  qft: {
    name: "Quantum Fourier Transform",
    subtitle: "Reveals hidden periodic rhythms using interference.",
    steps: [
      { title: "1. Input State |101⟩", caption: "A single computational state enters.", bars: [{ label: "|000⟩", amp: 0 }, { label: "|101⟩", amp: 1.0 }, { label: "|111⟩", amp: 0 }] },
      { title: "2. Phase Shifts", caption: "Rotations encode binary patterns into phase angles.", bars: [{ label: "|000⟩", amp: 0.35 }, { label: "|010⟩", amp: 0.35 }, { label: "|101⟩", amp: -0.35 }, { label: "|111⟩", amp: 0.35 }] },
      { title: "3. Uniform Frequency Spectrum", caption: "Every output state holds equal amplitude with a distinct phase angle.", bars: [{ label: "|000⟩", amp: 0.35 }, { label: "|001⟩", amp: 0.35 }, { label: "|010⟩", amp: 0.35 }, { label: "|011⟩", amp: 0.35 }] },
    ],
  },
};

export function AlgorithmsStepperWidget() {
  const [algo, setAlgo] = useState<AlgoKey>("grover");
  const [stepIdx, setStepIdx] = useState(0);

  const info = ALGO_DATA[algo];
  const current = info.steps[stepIdx];

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
            Step-by-Step Algorithm Visualizer
          </h4>
          <p className="text-[13px] text-[#64748B] dark:text-slate-400">{info.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["grover", "dj", "teleportation", "qft"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setAlgo(k);
                setStepIdx(0);
              }}
              className={`rounded-lg px-2.5 py-1.5 text-[12px] font-semibold uppercase ${
                algo === k
                  ? "bg-[#4F46E5] text-white"
                  : "border border-[#E2E8F0] text-[#64748B] dark:border-slate-700"
              }`}
            >
              {k === "dj" ? "Deutsch–Jozsa" : k}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-[15px] font-semibold text-[#4F46E5] dark:text-indigo-400">{current.title}</div>
          <span className="font-mono text-[12px] text-[#64748B]">
            Step {stepIdx + 1} / {info.steps.length}
          </span>
        </div>
        <p className="text-[14px] text-[#0F172A] dark:text-slate-300">{current.caption}</p>

        <div className="flex items-center justify-around gap-3 py-4 h-36 border-y border-[#E2E8F0] dark:border-slate-700">
          {current.bars.map((b) => {
            const heightPct = Math.min(100, Math.abs(b.amp) * 90);
            const isNeg = b.amp < 0;
            return (
              <div key={b.label} className="flex flex-col items-center justify-center h-full flex-1">
                <div className="text-[11px] font-mono mb-1">{b.amp.toFixed(2)}</div>
                <div className="flex-1 w-full max-w-[44px] flex flex-col justify-center">
                  <div
                    className={`w-full rounded-md transition-all ${
                      isNeg ? "bg-[#DC2626]" : "bg-[#4F46E5]"
                    }`}
                    style={{ height: `${Math.max(4, heightPct)}%` }}
                  />
                </div>
                <div className="mt-1 font-mono text-[12px] font-semibold">{b.label}</div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => setStepIdx(0)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-medium dark:border-slate-700 dark:bg-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-medium disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={stepIdx === info.steps.length - 1}
              onClick={() => setStepIdx((i) => Math.min(info.steps.length - 1, i + 1))}
              className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-3.5 py-1.5 text-[13px] font-semibold text-white disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
