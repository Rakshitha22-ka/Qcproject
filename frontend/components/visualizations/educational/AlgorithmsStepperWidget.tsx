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
    subtitle: "Watch amplitudes invert and jump to 100% in one iteration.",
    steps: [
      { title: "1. Uniform Superposition (H⊗2)", caption: "Every item starts with equal amplitude +0.50 (25% chance each).", bars: [{ label: "|00⟩", amp: 0.5 }, { label: "|01⟩", amp: 0.5 }, { label: "|10⟩", amp: 0.5 }, { label: "|11⟩", amp: 0.5 }] },
      { title: "2. Phase Oracle (CZ)", caption: "Oracle flips ONLY target |11⟩ negative (-0.50). Mean drops to +0.25!", bars: [{ label: "|00⟩", amp: 0.5 }, { label: "|01⟩", amp: 0.5 }, { label: "|10⟩", amp: 0.5 }, { label: "|11⟩", amp: -0.5 }] },
      { title: "3. Diffusion Reflection", caption: "Reflect every bar over the +0.25 mean: unmarked bars drop to 0, while |11⟩ rockets to +1.00 (100% probability)!", bars: [{ label: "|00⟩", amp: 0.0 }, { label: "|01⟩", amp: 0.0 }, { label: "|10⟩", amp: 0.0 }, { label: "|11⟩", amp: 1.0 }] },
    ],
  },
  dj: {
    name: "Deutsch–Jozsa (Balanced Oracle)",
    subtitle: "One oracle query determines constant vs. balanced.",
    steps: [
      { title: "1. Input |00⟩ + Ancilla |1⟩", caption: "Ancilla prepares |-⟩ so oracle values kick back as signs.", bars: [{ label: "|00⟩", amp: 1.0 }, { label: "|01⟩", amp: 0.0 }, { label: "|10⟩", amp: 0.0 }, { label: "|11⟩", amp: 0.0 }] },
      { title: "2. Hadamard + Balanced Oracle", caption: "Half the input amplitudes turn negative via phase kickback.", bars: [{ label: "|00⟩", amp: 0.5 }, { label: "|01⟩", amp: -0.5 }, { label: "|10⟩", amp: -0.5 }, { label: "|11⟩", amp: 0.5 }] },
      { title: "3. Final Input Hadamards", caption: "Destructive interference kills |00⟩ completely—guaranteeing non-zero output in 1 query!", bars: [{ label: "|00⟩", amp: 0.0 }, { label: "|01⟩", amp: 0.0 }, { label: "|10⟩", amp: 0.0 }, { label: "|11⟩", amp: 1.0 }] },
    ],
  },
  teleportation: {
    name: "Quantum Teleportation",
    subtitle: "Reconstructs |ψ⟩ on Bob's qubit using 1 Bell pair + 2 classical bits.",
    steps: [
      { title: "1. Prepare Message + Bell Pair", caption: "Alice holds q0 (RY π/3) and shares entangled q1–q2 with Bob.", bars: [{ label: "P(q2=0)", amp: 0.71 }, { label: "P(q2=1)", amp: 0.71 }] },
      { title: "2. Alice Bell Measurement (c0, c1)", caption: "Alice measures q0, q1 and sends 2 classical bits over an ordinary channel.", bars: [{ label: "c0,c1=00", amp: 0.5 }, { label: "01", amp: 0.5 }, { label: "10", amp: 0.5 }, { label: "11", amp: 0.5 }] },
      { title: "3. Bob Applies Conditional X / Z", caption: "After classical correction, Bob's q2 holds exact RY(π/3)|0⟩ (75% |0⟩, 25% |1⟩)!", bars: [{ label: "|0⟩ (75%)", amp: 0.87 }, { label: "|1⟩ (25%)", amp: 0.5 }] },
    ],
  },
  qft: {
    name: "Quantum Fourier Transform (QFT)",
    subtitle: "Maps binary states into uniform magnitudes with periodic phase twists.",
    steps: [
      { title: "1. Input Integer |101⟩ (5)", caption: "Single computational basis state at 100% amplitude.", bars: [{ label: "|000⟩", amp: 0 }, { label: "|101⟩", amp: 1.0 }, { label: "|111⟩", amp: 0 }] },
      { title: "2. Hadamards + Controlled Phase Shifts", caption: "Encodes binary value 5 into halving relative rotation angles.", bars: [{ label: "|000⟩", amp: 0.35 }, { label: "|010⟩", amp: 0.35 }, { label: "|101⟩", amp: -0.35 }, { label: "|111⟩", amp: 0.35 }] },
      { title: "3. Final SWAP Bit-Reversal", caption: "All 8 Fourier states have equal |α|=1/√8 magnitude with distinct phase angles.", bars: [{ label: "|000⟩", amp: 0.35 }, { label: "|001⟩", amp: 0.35 }, { label: "|010⟩", amp: 0.35 }, { label: "|011⟩", amp: 0.35 }] },
    ],
  },
};

export function AlgorithmsStepperWidget() {
  const [algo, setAlgo] = useState<AlgoKey>("grover");
  const [stepIdx, setStepIdx] = useState(0);

  const info = ALGO_DATA[algo];
  const current = info.steps[stepIdx];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold">Visual Algorithm Step-Through</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">{info.subtitle}</p>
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
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase ${
                algo === k
                  ? "bg-sky-600 text-white"
                  : "border border-slate-200 dark:border-navy-700"
              }`}
            >
              {k === "dj" ? "Deutsch–Jozsa" : k}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-800 dark:bg-navy-950 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-sm font-bold text-sky-400">{current.title}</div>
          <span className="font-mono text-xs text-slate-400">
            Step {stepIdx + 1} / {info.steps.length}
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300">{current.caption}</p>

        {/* Signed Amplitude Bar Chart */}
        <div className="flex items-center justify-around gap-3 py-4 h-36 border-y border-slate-200 dark:border-navy-800">
          {current.bars.map((b) => {
            const heightPct = Math.min(100, Math.abs(b.amp) * 90);
            const isNeg = b.amp < 0;
            return (
              <div key={b.label} className="flex flex-col items-center justify-center h-full flex-1">
                <div className="text-[10px] font-mono mb-1">{b.amp.toFixed(2)}</div>
                <div className="flex-1 w-full max-w-[44px] flex flex-col justify-center">
                  <div
                    className={`w-full rounded-md transition-all ${
                      isNeg ? "bg-rose-500" : "bg-sky-500"
                    }`}
                    style={{ height: `${Math.max(4, heightPct)}%` }}
                  />
                </div>
                <div className="mt-1 font-mono text-[11px] font-bold">{b.label}</div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => setStepIdx(0)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-navy-700"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold disabled:opacity-40 dark:border-navy-700"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={stepIdx === info.steps.length - 1}
              onClick={() => setStepIdx((i) => Math.min(info.steps.length - 1, i + 1))}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
