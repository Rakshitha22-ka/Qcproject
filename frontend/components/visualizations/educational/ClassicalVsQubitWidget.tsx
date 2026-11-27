"use client";

import React, { useState } from "react";
import { RefreshCw, Sparkles, ToggleLeft, ToggleRight } from "lucide-react";

export function ClassicalVsQubitWidget() {
  const [classicalBit, setClassicalBit] = useState<0 | 1>(0);
  const [thetaDeg, setThetaDeg] = useState<number>(90);
  const [measuredQubit, setMeasuredQubit] = useState<0 | 1 | null>(null);

  const thetaRad = (thetaDeg * Math.PI) / 180;
  const amp0 = Math.cos(thetaRad / 2);
  const amp1 = Math.sin(thetaRad / 2);
  const p0 = amp0 * amp0;
  const p1 = amp1 * amp1;

  const measureOnce = () => {
    const r = Math.random();
    setMeasuredQubit(r < p0 ? 0 : 1);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Interactive Comparison: Classical Bit vs. Qubit
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Flip the classical switch or blend a qubit state between |0⟩ and |1⟩ and observe measurements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setClassicalBit(0);
            setThetaDeg(90);
            setMeasuredQubit(null);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Classical Bit Side */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-800 dark:bg-navy-950 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Classical Bit (Light Switch)</span>
            <span className="rounded-full bg-slate-200 px-2 py-0.5 font-mono text-xs font-bold dark:bg-navy-800">
              Value: {classicalBit}
            </span>
          </div>
          <div className="flex items-center justify-center py-3">
            <button
              type="button"
              onClick={() => setClassicalBit((b) => (b === 0 ? 1 : 0))}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition ${
                classicalBit === 1
                  ? "bg-amber-500 text-slate-950 shadow"
                  : "bg-slate-700 text-white"
              }`}
            >
              {classicalBit === 1 ? <ToggleRight className="h-5 w-5" /> : <ToggleLeft className="h-5 w-5" />}
              {classicalBit === 1 ? "Switch ON (1)" : "Switch OFF (0)"}
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Always strictly <strong>0</strong> or <strong>1</strong>. Reading it always returns {classicalBit} with 100% certainty.
          </p>
        </div>

        {/* Qubit Side */}
        <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-500">Quantum Bit (Qubit)</span>
            <span className="font-mono text-xs text-sky-400">
              {amp0.toFixed(2)}|0⟩ + {amp1.toFixed(2)}|1⟩
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>State Blend (θ = {thetaDeg}°)</span>
              <span className="font-mono text-sky-400">
                P(0)={(p0 * 100).toFixed(0)}% • P(1)={(p1 * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={180}
              value={thetaDeg}
              onChange={(e) => {
                setThetaDeg(Number(e.target.value));
                setMeasuredQubit(null);
              }}
              aria-label="Qubit superposition angle theta"
              className="w-full accent-sky-500"
            />
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Pure |0⟩</span>
              <span>50/50 |+⟩</span>
              <span>Pure |1⟩</span>
            </div>
          </div>

          {/* Probability Bars */}
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">|0⟩</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
                <div className="h-full bg-sky-500 transition-all" style={{ width: `${p0 * 100}%` }} />
              </div>
              <span className="w-10 text-right font-mono">{(p0 * 100).toFixed(0)}%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">|1⟩</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
                <div className="h-full bg-violet-500 transition-all" style={{ width: `${p1 * 100}%` }} />
              </div>
              <span className="w-10 text-right font-mono">{(p1 * 100).toFixed(0)}%</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={measureOnce}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
            >
              <Sparkles className="h-3.5 w-3.5" /> Measure Qubit
            </button>
            {measuredQubit !== null && (
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-mono text-xs font-bold text-emerald-400">
                Collapsed → |{measuredQubit}⟩
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
