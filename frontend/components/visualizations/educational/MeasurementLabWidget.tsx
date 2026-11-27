"use client";

import React, { useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";

const PRESETS = [
  { label: "50% / 50% (Equal Mix)", thetaDeg: 90 },
  { label: "75% / 25% Tilt", thetaDeg: 60 },
  { label: "85% / 15% Tilt", thetaDeg: 45 },
  { label: "100% |1⟩", thetaDeg: 180 },
];

export function MeasurementLabWidget() {
  const [thetaDeg, setThetaDeg] = useState(60);
  const [c0, setC0] = useState(0);
  const [c1, setC1] = useState(0);
  const [history, setHistory] = useState<number[]>([]);

  const p0 = Math.cos(((thetaDeg * Math.PI) / 180) / 2) ** 2;
  const p1 = 1 - p0;
  const total = c0 + c1;
  const f0 = total ? (c0 / total) * 100 : 0;
  const f1 = total ? (c1 / total) * 100 : 0;

  const runShots = (n: number) => {
    let add0 = 0;
    let add1 = 0;
    const latest: number[] = [];
    for (let i = 0; i < n; i++) {
      const bit = Math.random() < p0 ? 0 : 1;
      if (bit === 0) add0++;
      else add1++;
      if (i < 16) latest.push(bit);
    }
    setC0((v) => v + add0);
    setC1((v) => v + add1);
    setHistory((prev) => [...latest, ...prev].slice(0, 20));
  };

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
            Quantum Measurement Lab
          </h4>
          <p className="text-[13px] text-[#64748B] dark:text-slate-400">
            Choose a prepared qubit state, run single or multiple shots, and watch results match exact odds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setC0(0);
            setC1(0);
            setHistory([]);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[13px] font-medium hover:bg-slate-50 dark:border-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset Counts
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setThetaDeg(p.thetaDeg);
              setC0(0);
              setC1(0);
              setHistory([]);
            }}
            className={`rounded-lg px-3 py-1.5 text-[13px] font-medium border transition-colors ${
              thetaDeg === p.thetaDeg
                ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5] font-semibold dark:bg-indigo-500/15 dark:text-indigo-300"
                : "border-[#E2E8F0] bg-[#FFFFFF] text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => runShots(1)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
        >
          <Sparkles className="h-3.5 w-3.5" /> Measure 1 Shot
        </button>
        <button
          type="button"
          onClick={() => runShots(10)}
          className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-semibold text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          +10 Shots
        </button>
        <button
          type="button"
          onClick={() => runShots(500)}
          className="rounded-lg border border-[#16A34A]/40 bg-[#16A34A]/10 px-3.5 py-2 text-[13px] font-semibold text-[#16A34A]"
        >
          +500 Shots
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 text-[13px]">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-2.5">
          <div className="font-semibold text-[#0F172A] dark:text-white">
            Expected vs. Measured ({total} shots)
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span>Outcome 0 (Expected {(p0 * 100).toFixed(0)}%)</span>
              <span className="font-mono text-[#4F46E5]">
                {c0} ({f0.toFixed(1)}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className="h-full bg-[#4F46E5] transition-all" style={{ width: `${f0}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span>Outcome 1 (Expected {(p1 * 100).toFixed(0)}%)</span>
              <span className="font-mono text-[#16A34A]">
                {c1} ({f1.toFixed(1)}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className="h-full bg-[#16A34A] transition-all" style={{ width: `${f1}%` }} />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-2">
          <div className="font-semibold text-[#0F172A] dark:text-white">Recent Outcomes</div>
          {history.length === 0 ? (
            <p className="text-[#64748B]">Click &ldquo;Measure 1 Shot&rdquo; to see individual outcomes.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {history.map((b, idx) => (
                <span
                  key={idx}
                  className={`flex h-7 w-7 items-center justify-center rounded-md font-mono text-[13px] font-bold ${
                    b === 0
                      ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300"
                      : "bg-[#16A34A]/15 text-[#16A34A]"
                  }`}
                >
                  {b}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
