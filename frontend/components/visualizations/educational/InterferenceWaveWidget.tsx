"use client";

import React, { useState } from "react";
import { RefreshCw } from "lucide-react";

export function InterferenceWaveWidget() {
  const [phiDeg, setPhiDeg] = useState<number>(180); // pi phase -> HZH = X!

  const phiRad = (phiDeg * Math.PI) / 180;
  // Circuit: |0> -> H -> P(phi) -> H
  // Probabilities: P(0) = cos^2(phi/2), P(1) = sin^2(phi/2)
  const p0 = Math.cos(phiRad / 2) ** 2;
  const p1 = Math.sin(phiRad / 2) ** 2;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold">Quantum Interference Simulator (H → P(φ) → H)</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Slide the relative phase φ between two Hadamards to watch constructive & destructive interference steer outcomes!
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPhiDeg(180)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-navy-700"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset φ=π
        </button>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between font-semibold">
          <span>Phase Shift φ inside Interferometer</span>
          <span className="font-mono text-sky-400">
            {phiDeg}° ({(phiRad / Math.PI).toFixed(2)}π rad)
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={360}
          value={phiDeg}
          onChange={(e) => setPhiDeg(Number(e.target.value))}
          className="w-full accent-cyan-400"
        />
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: "φ = 0 (Constructive on |0⟩)", deg: 0 },
            { label: "φ = π/2 (50/50)", deg: 90 },
            { label: "φ = π / Z gate (Constructive on |1⟩)", deg: 180 },
          ].map((p) => (
            <button
              key={p.deg}
              type="button"
              onClick={() => setPhiDeg(p.deg)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium hover:border-sky-500 dark:border-navy-700 dark:bg-navy-850"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 text-xs">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-800 dark:bg-navy-950 space-y-2">
          <div className="font-bold">Amplitude Path Cancellation</div>
          <p className="text-slate-600 dark:text-slate-300">
            Path A contributes <code className="font-mono">+0.5</code> toward |0⟩; Path B contributes{" "}
            <code className="font-mono">+0.5·e^(iφ)</code>. When φ = 180°, <code className="font-mono">+0.5 + (-0.5) = 0</code>!
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-800 dark:bg-navy-950 space-y-2">
          <div className="flex justify-between">
            <span>P(|0⟩) = cos²(φ/2)</span>
            <span className="font-mono font-bold text-sky-400">{(p0 * 100).toFixed(1)}%</span>
          </div>
          <div className="h-3 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
            <div className="h-full bg-sky-500 transition-all" style={{ width: `${p0 * 100}%` }} />
          </div>
          <div className="flex justify-between">
            <span>P(|1⟩) = sin²(φ/2)</span>
            <span className="font-mono font-bold text-violet-400">{(p1 * 100).toFixed(1)}%</span>
          </div>
          <div className="h-3 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
            <div className="h-full bg-violet-500 transition-all" style={{ width: `${p1 * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
