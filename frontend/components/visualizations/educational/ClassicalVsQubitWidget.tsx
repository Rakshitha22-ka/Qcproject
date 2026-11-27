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
    setMeasuredQubit(Math.random() < p0 ? 0 : 1);
  };

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
            Classical Bit vs. Qubit
          </h4>
          <p className="text-[13px] text-[#64748B] dark:text-slate-400">
            Toggle the regular bit or slide the qubit blend between |0⟩ and |1⟩, then measure it.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setClassicalBit(0);
            setThetaDeg(90);
            setMeasuredQubit(null);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[13px] font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
              Classical Bit (Light Switch)
            </span>
            <span className="rounded-md bg-white border border-[#E2E8F0] px-2 py-0.5 font-mono text-[12px] font-semibold dark:bg-slate-900 dark:border-slate-700">
              {classicalBit}
            </span>
          </div>
          <div className="flex items-center justify-center py-3">
            <button
              type="button"
              onClick={() => setClassicalBit((b) => (b === 0 ? 1 : 0))}
              className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-[14px] font-semibold transition-colors ${
                classicalBit === 1
                  ? "bg-[#4F46E5] text-white"
                  : "bg-slate-700 text-white hover:bg-slate-800"
              }`}
            >
              {classicalBit === 1 ? <ToggleRight className="h-5 w-5" /> : <ToggleLeft className="h-5 w-5" />}
              {classicalBit === 1 ? "Switch ON (1)" : "Switch OFF (0)"}
            </button>
          </div>
          <p className="text-[13px] text-[#64748B] dark:text-slate-300">
            Always strictly <strong>0</strong> or <strong>1</strong>. Reading it always returns {classicalBit}.
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold uppercase tracking-wide text-[#4F46E5] dark:text-indigo-400">
              Quantum Bit (Qubit)
            </span>
            <span className="font-mono text-[12px] text-[#64748B] dark:text-slate-300">
              {amp0.toFixed(2)}|0⟩ + {amp1.toFixed(2)}|1⟩
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[13px]">
              <span className="font-medium">Mix Angle ({thetaDeg}°)</span>
              <span className="font-mono font-medium text-[#4F46E5] dark:text-indigo-400">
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
              className="w-full accent-[#4F46E5]"
            />
            <div className="flex justify-between text-[12px] text-[#64748B]">
              <span>Always |0⟩</span>
              <span>50 / 50</span>
              <span>Always |1⟩</span>
            </div>
          </div>

          <div className="space-y-1.5 text-[13px]">
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">|0⟩</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div className="h-full bg-[#4F46E5] transition-all" style={{ width: `${p0 * 100}%` }} />
              </div>
              <span className="w-10 text-right font-mono">{(p0 * 100).toFixed(0)}%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8 font-mono">|1⟩</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div className="h-full bg-[#16A34A] transition-all" style={{ width: `${p1 * 100}%` }} />
              </div>
              <span className="w-10 text-right font-mono">{(p1 * 100).toFixed(0)}%</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={measureOnce}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" /> Measure Qubit
            </button>
            {measuredQubit !== null && (
              <span className="rounded-md bg-[#16A34A]/10 px-2.5 py-1 font-mono text-[13px] font-semibold text-[#16A34A]">
                Result: |{measuredQubit}⟩
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
