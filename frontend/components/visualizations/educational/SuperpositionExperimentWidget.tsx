"use client";

import React, { useState } from "react";
import { RefreshCw, Sparkles, Zap } from "lucide-react";

export function SuperpositionExperimentWidget() {
  // Exact 1-qubit pure state amplitudes [amp0, amp1]
  const [amps, setAmps] = useState<[number, number]>([1, 0]);
  const [stepLog, setStepLog] = useState<string>("Started at pure |0⟩ (100% chance of measuring 0).");
  const [counts, setCounts] = useState<{ "0": number; "1": number }>({ "0": 0, "1": 0 });
  const [lastShot, setLastShot] = useState<0 | 1 | null>(null);

  const p0 = amps[0] * amps[0];
  const p1 = amps[1] * amps[1];

  const applyHadamard = () => {
    const s = 1 / Math.SQRT2;
    const next0 = s * (amps[0] + amps[1]);
    const next1 = s * (amps[0] - amps[1]);
    setAmps([next0, next1]);
    setLastShot(null);
    if (Math.abs(next0 - s) < 0.01 && Math.abs(next1 - s) < 0.01) {
      setStepLog("Applied Hadamard (H): qubit entered equal superposition |+⟩ = (|0⟩ + |1⟩)/√2!");
    } else if (Math.abs(next0 - 1) < 0.01) {
      setStepLog("Applied second Hadamard (H): constructive interference brought the qubit back to 100% |0⟩!");
    } else {
      setStepLog("Applied Hadamard (H) to rotate amplitudes between Z and X bases.");
    }
  };

  const applyX = () => {
    setAmps([amps[1], amps[0]]);
    setLastShot(null);
    setStepLog("Applied Pauli-X: swapped |0⟩ and |1⟩ amplitudes.");
  };

  const applyZ = () => {
    setAmps([amps[0], -amps[1]]);
    setLastShot(null);
    setStepLog("Applied Pauli-Z: flipped the relative phase sign of |1⟩ without changing probabilities yet!");
  };

  const measureShots = (n: number) => {
    let c0 = 0;
    let c1 = 0;
    let latest: 0 | 1 = 0;
    for (let i = 0; i < n; i++) {
      latest = Math.random() < p0 ? 0 : 1;
      if (latest === 0) c0++;
      else c1++;
    }
    setCounts((prev) => ({ "0": prev["0"] + c0, "1": prev["1"] + c1 }));
    setLastShot(latest);
    if (n === 1) {
      setAmps(latest === 0 ? [1, 0] : [0, 1]);
      setStepLog(`Measured 1 shot: qubit collapsed to |${latest}⟩!`);
    } else {
      setStepLog(`Ran ${n} repeated experiments from the prepared state and added counts to the histogram.`);
    }
  };

  const totalShots = counts["0"] + counts["1"];
  const freq0 = totalShots ? (counts["0"] / totalShots) * 100 : 0;
  const freq1 = totalShots ? (counts["1"] / totalShots) * 100 : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold">Superposition & Interference Lab</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Notice what happens when you apply H once vs. twice (H → H) or insert Z in between!
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAmps([1, 0]);
            setCounts({ "0": 0, "1": 0 });
            setLastShot(null);
            setStepLog("Reset to pure |0⟩.");
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={applyHadamard}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-cyan-500"
        >
          <Zap className="h-3.5 w-3.5" /> Apply H (Hadamard)
        </button>
        <button
          type="button"
          onClick={applyX}
          className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-500"
        >
          Apply X (Bit Flip)
        </button>
        <button
          type="button"
          onClick={applyZ}
          className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500"
        >
          Apply Z (Phase Flip)
        </button>
        <button
          type="button"
          onClick={() => measureShots(1)}
          className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/20"
        >
          <Sparkles className="h-3.5 w-3.5" /> Measure 1 Shot
        </button>
        <button
          type="button"
          onClick={() => measureShots(100)}
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20"
        >
          Sample 100 Shots
        </button>
      </div>

      <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 px-3.5 py-2 text-xs text-sky-700 dark:text-sky-200">
        {stepLog}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-800 dark:bg-navy-950 space-y-2.5 text-xs">
          <div className="flex justify-between">
            <span className="font-bold">Theoretical State</span>
            <span className="font-mono text-sky-500">
              {amps[0].toFixed(3)}|0⟩ {amps[1] >= 0 ? "+" : "-"} {Math.abs(amps[1]).toFixed(3)}|1⟩
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">|0⟩</span>
              <div className="h-3 flex-1 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                <div className="h-full bg-sky-500 transition-all" style={{ width: `${p0 * 100}%` }} />
              </div>
              <span className="w-12 text-right font-mono">{(p0 * 100).toFixed(1)}%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">|1⟩</span>
              <div className="h-3 flex-1 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                <div className="h-full bg-violet-500 transition-all" style={{ width: `${p1 * 100}%` }} />
              </div>
              <span className="w-12 text-right font-mono">{(p1 * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-800 dark:bg-navy-950 space-y-2.5 text-xs">
          <div className="flex justify-between">
            <span className="font-bold">Measured Histogram</span>
            <span className="font-mono text-slate-400">{totalShots} shots</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">0</span>
              <div className="h-3 flex-1 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                <div className="h-full bg-cyan-400 transition-all" style={{ width: `${freq0}%` }} />
              </div>
              <span className="w-16 text-right font-mono">{counts["0"]} ({freq0.toFixed(0)}%)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">1</span>
              <div className="h-3 flex-1 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                <div className="h-full bg-emerald-400 transition-all" style={{ width: `${freq1}%` }} />
              </div>
              <span className="w-16 text-right font-mono">{counts["1"]} ({freq1.toFixed(0)}%)</span>
            </div>
          </div>
          {lastShot !== null && (
            <div className="text-[11px] font-semibold text-emerald-400">
              Latest single measurement: {lastShot}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
