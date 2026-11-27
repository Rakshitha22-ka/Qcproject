"use client";

import React, { useState } from "react";
import { RefreshCw } from "lucide-react";

export function InterferenceWaveWidget() {
  const [phiDeg, setPhiDeg] = useState<number>(180);

  const phiRad = (phiDeg * Math.PI) / 180;
  const p0 = Math.cos(phiRad / 2) ** 2;
  const p1 = Math.sin(phiRad / 2) ** 2;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
            Quantum Interference Explorer (H → Phase → H)
          </h4>
          <p className="text-[13px] text-[#64748B] dark:text-slate-400">
            Slide the phase shift between two Hadamard gates to cancel one outcome and amplify the other.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPhiDeg(180)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[13px] font-medium hover:bg-slate-50 dark:border-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset (180°)
        </button>
      </div>

      <div className="space-y-2 text-[13px]">
        <div className="flex justify-between font-medium">
          <span>Phase Shift φ</span>
          <span className="font-mono text-[#4F46E5]">
            {phiDeg}° ({(phiRad / Math.PI).toFixed(2)}π rad)
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={360}
          value={phiDeg}
          onChange={(e) => setPhiDeg(Number(e.target.value))}
          className="w-full accent-[#4F46E5]"
        />
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: "0° (Always |0⟩)", deg: 0 },
            { label: "90° (50 / 50)", deg: 90 },
            { label: "180° (Always |1⟩)", deg: 180 },
          ].map((p) => (
            <button
              key={p.deg}
              type="button"
              onClick={() => setPhiDeg(p.deg)}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-[12px] font-medium hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 text-[13px]">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-1.5">
          <div className="font-semibold text-[#0F172A] dark:text-white">How Interference Works</div>
          <p className="text-[#64748B] dark:text-slate-300 leading-relaxed">
            Two quantum paths combine at the second H gate. When aligned (0°), they reinforce |0⟩; when opposite (180°), they cancel |0⟩ completely and send 100% into |1⟩.
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-2.5">
          <div className="flex justify-between">
            <span>Chance of |0⟩</span>
            <span className="font-mono font-semibold text-[#4F46E5]">{(p0 * 100).toFixed(1)}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div className="h-full bg-[#4F46E5] transition-all" style={{ width: `${p0 * 100}%` }} />
          </div>
          <div className="flex justify-between">
            <span>Chance of |1⟩</span>
            <span className="font-mono font-semibold text-[#16A34A]">{(p1 * 100).toFixed(1)}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div className="h-full bg-[#16A34A] transition-all" style={{ width: `${p1 * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
