"use client";

import React, { useState } from "react";
import { Play } from "lucide-react";

interface GateDemo {
  gate: string;
  title: string;
  inputLabel: string;
  outputLabel: string;
  effectText: string;
  matrix: string;
  probsBefore: [number, number];
  probsAfter: [number, number];
}

const GATE_DEMOS: GateDemo[] = [
  { gate: "X", title: "X Gate (Bit Flip)", inputLabel: "|0⟩", outputLabel: "|1⟩", effectText: "Flips |0⟩ to |1⟩ and |1⟩ to |0⟩.", matrix: "[[0, 1], [1, 0]]", probsBefore: [100, 0], probsAfter: [0, 100] },
  { gate: "H", title: "Hadamard (H)", inputLabel: "|0⟩", outputLabel: "|+⟩", effectText: "Puts a pure state into an equal 50/50 superposition.", matrix: "(1/√2)[[1, 1], [1, -1]]", probsBefore: [100, 0], probsAfter: [50, 50] },
  { gate: "Z", title: "Z Gate (Phase Flip)", inputLabel: "|+⟩", outputLabel: "|-⟩", effectText: "Flips the sign of |1⟩ without changing 0 vs 1 odds directly.", matrix: "[[1, 0], [0, -1]]", probsBefore: [50, 50], probsAfter: [50, 50] },
  { gate: "Y", title: "Pauli-Y", inputLabel: "|0⟩", outputLabel: "i|1⟩", effectText: "Combines a bit flip and a phase twist.", matrix: "[[0, -i], [i, 0]]", probsBefore: [100, 0], probsAfter: [0, 100] },
  { gate: "S", title: "S Gate (Quarter Turn)", inputLabel: "|+⟩", outputLabel: "|+i⟩", effectText: "Turns relative phase 90° around the equator.", matrix: "[[1, 0], [0, i]]", probsBefore: [50, 50], probsAfter: [50, 50] },
  { gate: "T", title: "T Gate (Eighth Turn)", inputLabel: "|+⟩", outputLabel: "(|0⟩+e^(iπ/4)|1⟩)/√2", effectText: "Turns relative phase 45° around Z.", matrix: "[[1, 0], [0, e^(iπ/4)]]", probsBefore: [50, 50], probsAfter: [50, 50] },
  { gate: "RY", title: "RY(π/3)", inputLabel: "|0⟩", outputLabel: "0.87|0⟩ + 0.50|1⟩", effectText: "Rotates smoothly to P(0)=75%, P(1)=25%.", matrix: "cos(θ/2)I - i sin(θ/2)Y", probsBefore: [100, 0], probsAfter: [75, 25] },
  { gate: "CNOT", title: "CNOT (Controlled Flip)", inputLabel: "|+⟩|0⟩", outputLabel: "(|00⟩+|11⟩)/√2", effectText: "Flips target qubit only when control qubit is |1⟩.", matrix: "diag(I, X)", probsBefore: [50, 50], probsAfter: [50, 50] },
  { gate: "CZ", title: "CZ (Controlled-Z)", inputLabel: "|11⟩", outputLabel: "-|11⟩", effectText: "Adds a minus sign only when both qubits are |1⟩.", matrix: "diag(1, 1, 1, -1)", probsBefore: [0, 100], probsAfter: [0, 100] },
  { gate: "SWAP", title: "SWAP", inputLabel: "|10⟩", outputLabel: "|01⟩", effectText: "Exchanges the states of two qubits.", matrix: "Swaps |01⟩ ↔ |10⟩", probsBefore: [100, 0], probsAfter: [0, 100] },
  { gate: "Toffoli", title: "Toffoli (CCX)", inputLabel: "|110⟩", outputLabel: "|111⟩", effectText: "Flips target qubit only when two controls are both |1⟩.", matrix: "Flips |110⟩ ↔ |111⟩", probsBefore: [100, 0], probsAfter: [0, 100] },
];

export function QuantumGatesAnimator() {
  const [selected, setSelected] = useState<GateDemo>(GATE_DEMOS[1]);
  const [applied, setApplied] = useState(true);
  const [showMatrix, setShowMatrix] = useState(false);

  const probs = applied ? selected.probsAfter : selected.probsBefore;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div>
        <h4 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
          Explore What Each Gate Does
        </h4>
        <p className="text-[13px] text-[#64748B] dark:text-slate-400">
          Pick any gate to see the input state, transformation, and output odds.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {GATE_DEMOS.map((g) => (
          <button
            key={g.gate}
            type="button"
            onClick={() => {
              setSelected(g);
              setApplied(false);
              setTimeout(() => setApplied(true), 120);
            }}
            className={`rounded-lg px-3 py-1.5 font-mono text-[13px] font-semibold transition-colors ${
              selected.gate === g.gate
                ? "bg-[#4F46E5] text-white"
                : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            {g.gate}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[15px] font-semibold text-[#0F172A] dark:text-white">{selected.title}</div>
            <div className="text-[13px] text-[#64748B] dark:text-slate-300">{selected.effectText}</div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setApplied((a) => !a)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-indigo-700"
            >
              <Play className="h-3.5 w-3.5" /> {applied ? "Show Before" : "Apply Gate"}
            </button>
            <button
              type="button"
              onClick={() => setShowMatrix((m) => !m)}
              className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {showMatrix ? "Hide Math" : "Show Matrix"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 py-2 font-mono text-[14px]">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2 dark:border-slate-700 dark:bg-slate-900">
            In: <strong className="text-[#4F46E5]">{selected.inputLabel}</strong>
          </div>
          <span className="text-[#64748B]">→</span>
          <div
            className={`rounded-lg px-4 py-2 font-bold text-white bg-[#4F46E5] transition-opacity ${
              applied ? "opacity-100" : "opacity-60"
            }`}
          >
            {selected.gate}
          </div>
          <span className="text-[#64748B]">→</span>
          <div className="rounded-lg border border-[#16A34A]/35 bg-[#16A34A]/10 px-4 py-2 font-bold text-[#16A34A]">
            Out: {applied ? selected.outputLabel : selected.inputLabel}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-[13px]">
          <div>
            <div className="flex justify-between mb-1">
              <span>Primary Outcome Odds</span>
              <span className="font-mono">{probs[0]}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className="h-full bg-[#4F46E5] transition-all" style={{ width: `${probs[0]}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span>Secondary Outcome Odds</span>
              <span className="font-mono">{probs[1]}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className="h-full bg-[#16A34A] transition-all" style={{ width: `${probs[1]}%` }} />
            </div>
          </div>
        </div>

        {showMatrix && (
          <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-3 font-mono text-[13px] text-[#4F46E5] dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-300">
            Matrix: {selected.matrix}
          </div>
        )}
      </div>
    </div>
  );
}
