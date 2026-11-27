"use client";

import React, { useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";

const PRESETS = [
  { label: "50% / 50% (|+⟩)", thetaDeg: 90 },
  { label: "75% / 25% (RY π/3)", thetaDeg: 60 },
  { label: "85% / 15% (RY 45°)", thetaDeg: 45 },
  { label: "100% |1⟩ (X|0⟩)", thetaDeg: 180 },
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
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold">Measurement & Shot Convergence Lab</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pick a prepared quantum state, fire individual or batched measurements, and compare sampled frequency to exact theory!
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setC0(0);
            setC1(0);
            setHistory([]);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-navy-700"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Clear Counts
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
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold border ${
              thetaDeg === p.thetaDeg
                ? "border-sky-500 bg-sky-500/15 text-sky-400"
                : "border-slate-200 dark:border-navy-700"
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
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-500"
        >
          <Sparkles className="h-3.5 w-3.5" /> Measure 1 Shot
        </button>
        <button
          type="button"
          onClick={() => runShots(10)}
          className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500"
        >
          +10 Shots
        </button>
        <button
          type="button"
          onClick={() => runShots(500)}
          className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
        >
          +500 Shots
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 text-xs">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-800 dark:bg-navy-950 space-y-2">
          <div className="font-bold">Theoretical Born Rule vs. Sampled ({total} shots)</div>
          <div>
            <div className="flex justify-between mb-1">
              <span>Outcome 0 (Theory {(p0 * 100).toFixed(0)}%)</span>
              <span className="font-mono text-sky-400">{c0} ({f0.toFixed(1)}%)</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
              <div className="h-full bg-sky-500 transition-all" style={{ width: `${f0}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span>Outcome 1 (Theory {(p1 * 100).toFixed(0)}%)</span>
              <span className="font-mono text-violet-400">{c1} ({f1.toFixed(1)}%)</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
              <div className="h-full bg-violet-500 transition-all" style={{ width: `${f1}%` }} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-800 dark:bg-navy-950 space-y-2">
          <div className="font-bold">Recent Individual Shot Outcomes</div>
          {history.length === 0 ? (
            <p className="text-slate-400">Click &ldquo;Measure 1 Shot&rdquo; to observe random collapse events.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {history.map((b, idx) => (
                <span
                  key={idx}
                  className={`flex h-6 w-6 items-center justify-center rounded-md font-mono text-xs font-bold ${
                    b === 0 ? "bg-sky-500/20 text-sky-400" : "bg-violet-500/20 text-violet-400"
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
