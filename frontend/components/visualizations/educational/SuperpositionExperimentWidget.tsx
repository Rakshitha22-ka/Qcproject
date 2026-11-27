"use client";

import React, { useState } from "react";
import { RefreshCw, Sparkles, Zap } from "lucide-react";

export function SuperpositionExperimentWidget() {
  const [amps, setAmps] = useState<[number, number]>([1, 0]);
  const [stepLog, setStepLog] = useState<string>("Started at |0⟩ (100% chance of measuring 0).");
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
      setStepLog("Applied H gate: your qubit is now in a 50/50 superposition!");
    } else if (Math.abs(next0 - 1) < 0.01) {
      setStepLog("Applied H a second time: waves recombined cleanly back to 100% |0⟩!");
    } else {
      setStepLog("Applied H gate to mix |0⟩ and |1⟩ amplitudes.");
    }
  };

  const applyX = () => {
    setAmps([amps[1], amps[0]]);
    setLastShot(null);
    setStepLog("Applied X gate: swapped the |0⟩ and |1⟩ amplitudes.");
  };

  const applyZ = () => {
    setAmps([amps[0], -amps[1]]);
    setLastShot(null);
    setStepLog("Applied Z gate: flipped the hidden phase sign on |1⟩ without changing odds yet.");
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
      setStepLog(`Measured 1 shot: the qubit collapsed randomly to |${latest}⟩.`);
    } else {
      setStepLog(`Ran ${n} repeated measurements from this prepared state.`);
    }
  };

  const totalShots = counts["0"] + counts["1"];
  const freq0 = totalShots ? (counts["0"] / totalShots) * 100 : 0;
  const freq1 = totalShots ? (counts["1"] / totalShots) * 100 : 0;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
            Superposition Interactive Experiment
          </h4>
          <p className="text-[13px] text-[#64748B] dark:text-slate-400">
            Start at |0⟩, apply Hadamard (H) once to create a 50/50 mix, then measure repeatedly.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAmps([1, 0]);
            setCounts({ "0": 0, "1": 0 });
            setLastShot(null);
            setStepLog("Reset back to |0⟩.");
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[13px] font-medium hover:bg-slate-50 dark:border-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={applyHadamard}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
        >
          <Zap className="h-3.5 w-3.5" /> Apply H (Superposition)
        </button>
        <button
          type="button"
          onClick={applyX}
          className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-semibold text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          Apply X (Flip)
        </button>
        <button
          type="button"
          onClick={applyZ}
          className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-semibold text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          Apply Z (Phase)
        </button>
        <button
          type="button"
          onClick={() => measureShots(1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-[13px] font-semibold text-[#4F46E5] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800"
        >
          <Sparkles className="h-3.5 w-3.5" /> Measure 1 Shot
        </button>
        <button
          type="button"
          onClick={() => measureShots(100)}
          className="rounded-lg border border-[#16A34A]/40 bg-[#16A34A]/10 px-3.5 py-2 text-[13px] font-semibold text-[#16A34A] hover:bg-[#16A34A]/15"
        >
          Measure 100 Shots
        </button>
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-[#EEF2FF]/70 px-3.5 py-2.5 text-[14px] text-[#0F172A] dark:border-slate-700 dark:bg-indigo-500/10 dark:text-slate-200">
        {stepLog}
      </div>

      <div className="grid gap-4 md:grid-cols-2 text-[13px]">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-2.5">
          <div className="flex justify-between">
            <span className="font-semibold text-[#0F172A] dark:text-white">Theoretical Odds</span>
            <span className="font-mono text-[#64748B]">
              {amps[0].toFixed(2)}|0⟩ {amps[1] >= 0 ? "+" : "-"} {Math.abs(amps[1]).toFixed(2)}|1⟩
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">|0⟩</span>
              <div className="h-2.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-[#4F46E5] transition-all" style={{ width: `${p0 * 100}%` }} />
              </div>
              <span className="w-12 text-right font-mono">{(p0 * 100).toFixed(0)}%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">|1⟩</span>
              <div className="h-2.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-[#16A34A] transition-all" style={{ width: `${p1 * 100}%` }} />
              </div>
              <span className="w-12 text-right font-mono">{(p1 * 100).toFixed(0)}%</span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-2.5">
          <div className="flex justify-between">
            <span className="font-semibold text-[#0F172A] dark:text-white">Measured Counts</span>
            <span className="font-mono text-[#64748B]">{totalShots} shots</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">0</span>
              <div className="h-2.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-[#4F46E5] transition-all" style={{ width: `${freq0}%` }} />
              </div>
              <span className="w-16 text-right font-mono">
                {counts["0"]} ({freq0.toFixed(0)}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">1</span>
              <div className="h-2.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-[#16A34A] transition-all" style={{ width: `${freq1}%` }} />
              </div>
              <span className="w-16 text-right font-mono">
                {counts["1"]} ({freq1.toFixed(0)}%)
              </span>
            </div>
          </div>
          {lastShot !== null && (
            <div className="text-[12px] font-semibold text-[#16A34A]">
              Latest measurement outcome: |{lastShot}⟩
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
