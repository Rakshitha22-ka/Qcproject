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
  color: string;
}

const GATE_DEMOS: GateDemo[] = [
  { gate: "X", title: "Pauli-X (Bit Flip)", inputLabel: "|0⟩", outputLabel: "|1⟩", effectText: "Swaps |0⟩ ↔ |1⟩ (180° X-axis rotation).", matrix: "[[0, 1], [1, 0]]", probsBefore: [100, 0], probsAfter: [0, 100], color: "bg-blue-600" },
  { gate: "Y", title: "Pauli-Y", inputLabel: "|0⟩", outputLabel: "i|1⟩", effectText: "Bit flip + imaginary phase (180° Y-axis rotation).", matrix: "[[0, -i], [i, 0]]", probsBefore: [100, 0], probsAfter: [0, 100], color: "bg-blue-600" },
  { gate: "Z", title: "Pauli-Z (Phase Flip)", inputLabel: "|+⟩", outputLabel: "|-⟩", effectText: "Flips relative phase of |1⟩ without altering 0/1 odds.", matrix: "[[1, 0], [0, -1]]", probsBefore: [50, 50], probsAfter: [50, 50], color: "bg-indigo-600" },
  { gate: "H", title: "Hadamard (H)", inputLabel: "|0⟩", outputLabel: "|+⟩", effectText: "Splits pure |0⟩ into equal 50/50 superposition.", matrix: "(1/√2)[[1, 1], [1, -1]]", probsBefore: [100, 0], probsAfter: [50, 50], color: "bg-cyan-600" },
  { gate: "S", title: "S Gate (π/2 Phase)", inputLabel: "|+⟩", outputLabel: "|+i⟩", effectText: "Rotates relative phase 90° around the Bloch equator.", matrix: "[[1, 0], [0, i]]", probsBefore: [50, 50], probsAfter: [50, 50], color: "bg-violet-600" },
  { gate: "T", title: "T Gate (π/4 Phase)", inputLabel: "|+⟩", outputLabel: "(|0⟩+e^(iπ/4)|1⟩)/√2", effectText: "Rotates relative phase 45° around Z (T² = S).", matrix: "[[1, 0], [0, e^(iπ/4)]]", probsBefore: [50, 50], probsAfter: [50, 50], color: "bg-purple-600" },
  { gate: "RX", title: "RX(π/2)", inputLabel: "|0⟩", outputLabel: "|-i⟩", effectText: "Rotates 90° around X-axis into Y-equator superposition.", matrix: "cos(θ/2)I - i sin(θ/2)X", probsBefore: [100, 0], probsAfter: [50, 50], color: "bg-amber-600" },
  { gate: "RY", title: "RY(π/3)", inputLabel: "|0⟩", outputLabel: "0.87|0⟩ + 0.50|1⟩", effectText: "Tilts smoothly around Y-axis to P(0)=75%, P(1)=25%.", matrix: "cos(θ/2)I - i sin(θ/2)Y", probsBefore: [100, 0], probsAfter: [75, 25], color: "bg-amber-600" },
  { gate: "RZ", title: "RZ(π/2)", inputLabel: "|+⟩", outputLabel: "e^(-iπ/4)(|0⟩+i|1⟩)/√2", effectText: "Twists phase φ continuously around Z-axis.", matrix: "diag(e^(-iθ/2), e^(iθ/2))", probsBefore: [50, 50], probsAfter: [50, 50], color: "bg-amber-600" },
  { gate: "CNOT", title: "CNOT (CX)", inputLabel: "|+⟩|0⟩", outputLabel: "(|00⟩+|11⟩)/√2", effectText: "Flips target iff control=1; entangles superposed controls.", matrix: "diag(I, X)", probsBefore: [50, 50], probsAfter: [50, 50], color: "bg-emerald-600" },
  { gate: "CZ", title: "Controlled-Z (CZ)", inputLabel: "|11⟩", outputLabel: "-|11⟩", effectText: "Flips sign only when BOTH qubits equal |1⟩.", matrix: "diag(1, 1, 1, -1)", probsBefore: [0, 100], probsAfter: [0, 100], color: "bg-emerald-600" },
  { gate: "SWAP", title: "SWAP", inputLabel: "|10⟩", outputLabel: "|01⟩", effectText: "Exchanges states of q0 and q1 completely.", matrix: "Swaps |01⟩ ↔ |10⟩", probsBefore: [100, 0], probsAfter: [0, 100], color: "bg-teal-600" },
  { gate: "Toffoli", title: "Toffoli (CCX)", inputLabel: "|110⟩", outputLabel: "|111⟩", effectText: "Flips target qubit ONLY when both control qubits are |1⟩.", matrix: "8×8 flips |110⟩ ↔ |111⟩", probsBefore: [100, 0], probsAfter: [0, 100], color: "bg-teal-600" },
];

export function QuantumGatesAnimator() {
  const [selected, setSelected] = useState<GateDemo>(GATE_DEMOS[3]); // Default H
  const [applied, setApplied] = useState(true);
  const [showMatrix, setShowMatrix] = useState(false);

  const probs = applied ? selected.probsAfter : selected.probsBefore;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
      <div>
        <h4 className="text-sm font-bold">Interactive Quantum Gate Explorer (All 13 Core Gates)</h4>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Pick any single- or multi-qubit gate to watch input → gate → output transformations.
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
            className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold transition ${
              selected.gate === g.gate
                ? `${g.color} text-white shadow`
                : "border border-slate-200 bg-slate-50 hover:border-sky-400 dark:border-navy-700 dark:bg-navy-850"
            }`}
          >
            {g.gate}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-800 dark:bg-navy-950 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold">{selected.title}</div>
            <div className="text-xs text-slate-500 dark:text-slate-300">{selected.effectText}</div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setApplied((a) => !a)}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
            >
              <Play className="h-3.5 w-3.5" /> {applied ? "Show Before Gate" : "Animate Gate"}
            </button>
            <button
              type="button"
              onClick={() => setShowMatrix((m) => !m)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-navy-700"
            >
              {showMatrix ? "Hide Matrix" : "Show Matrix"}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 py-3 font-mono text-sm">
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 dark:border-navy-700 dark:bg-navy-900">
            In: <strong className="text-sky-400">{selected.inputLabel}</strong>
          </div>
          <span className="text-slate-400">→</span>
          <div className={`rounded-xl px-4 py-2 font-bold text-white shadow transition-transform ${selected.color} ${applied ? "scale-105" : "opacity-70"}`}>
            {selected.gate}
          </div>
          <span className="text-slate-400">→</span>
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 font-bold text-emerald-400">
            Out: {applied ? selected.outputLabel : selected.inputLabel}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span>Primary / 0 State Odds</span>
              <span className="font-mono">{probs[0]}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
              <div className="h-full bg-sky-500 transition-all" style={{ width: `${probs[0]}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span>Secondary / 1 State Odds</span>
              <span className="font-mono">{probs[1]}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
              <div className="h-full bg-violet-500 transition-all" style={{ width: `${probs[1]}%` }} />
            </div>
          </div>
        </div>

        {showMatrix && (
          <div className="rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-xs text-cyan-400 dark:border-navy-800 dark:bg-navy-900">
            Matrix Representation: {selected.matrix}
          </div>
        )}
      </div>
    </div>
  );
}
