"use client";

import React, { useState } from "react";
import { RefreshCw } from "lucide-react";
import { BlochSphere3D } from "@/components/visualizations/BlochSphere3D";
import { BlochVectorResult } from "@/types/quantum";

export function InteractiveBlochExplorer() {
  const [thetaDeg, setThetaDeg] = useState<number>(60);
  const [phiDeg, setPhiDeg] = useState<number>(45);

  const theta = (thetaDeg * Math.PI) / 180;
  const phi = (phiDeg * Math.PI) / 180;

  const x = Math.sin(theta) * Math.cos(phi);
  const y = Math.sin(theta) * Math.sin(phi);
  const z = Math.cos(theta);
  const p0 = Math.cos(theta / 2) ** 2;
  const p1 = Math.sin(theta / 2) ** 2;

  const vector: BlochVectorResult = {
    qubit: 0,
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    z: Number(z.toFixed(4)),
    bloch_length: 1,
    purity: 1,
    is_entangled: false,
    theta,
    phi,
    state_label: `θ=${thetaDeg}°, φ=${phiDeg}°`,
  };

  const applyPresetGate = (gate: "X" | "Z" | "H" | "S" | "RESET") => {
    if (gate === "RESET") {
      setThetaDeg(0);
      setPhiDeg(0);
    } else if (gate === "X") {
      setThetaDeg((t) => 180 - t);
      setPhiDeg((p) => (360 - p) % 360);
    } else if (gate === "Z") {
      setPhiDeg((p) => (p + 180) % 360);
    } else if (gate === "S") {
      setPhiDeg((p) => (p + 90) % 360);
    } else if (gate === "H") {
      const nx = z;
      const ny = -y;
      const nz = x;
      const newTheta = Math.round((Math.acos(Math.max(-1, Math.min(1, nz))) * 180) / Math.PI);
      const newPhi = Math.round((((Math.atan2(ny, nx) * 180) / Math.PI) + 360) % 360);
      setThetaDeg(newTheta);
      setPhiDeg(newPhi);
    }
  };

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
            Interactive Qubit Sphere (Bloch Sphere)
          </h4>
          <p className="text-[13px] text-[#64748B] dark:text-slate-400">
            Tilt north-to-south (θ) to change 0 vs 1 odds, or spin phase (φ) around the equator.
          </p>
        </div>
        <button
          type="button"
          onClick={() => applyPresetGate("RESET")}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[13px] font-medium hover:bg-slate-50 dark:border-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset |0⟩
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-12 items-center">
        <div className="md:col-span-6">
          <BlochSphere3D vectors={[vector]} />
        </div>
        <div className="md:col-span-6 space-y-4 text-[13px]">
          <div className="space-y-1.5">
            <div className="flex justify-between font-medium">
              <span>North–South Tilt (θ)</span>
              <span className="font-mono text-[#4F46E5]">{thetaDeg}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={180}
              value={thetaDeg}
              onChange={(e) => setThetaDeg(Number(e.target.value))}
              className="w-full accent-[#4F46E5]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between font-medium">
              <span>Phase Rotation (φ)</span>
              <span className="font-mono text-[#4F46E5]">{phiDeg}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              value={phiDeg}
              onChange={(e) => setPhiDeg(Number(e.target.value))}
              className="w-full accent-[#4F46E5]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["H", "X", "Z", "S"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => applyPresetGate(g)}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 font-mono text-[13px] font-semibold text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                Apply {g}
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-800/50 space-y-1">
            <div className="font-semibold text-[#0F172A] dark:text-white">Measurement Odds</div>
            <div className="flex justify-between font-mono text-[14px]">
              <span className="text-[#4F46E5]">P(0) = {(p0 * 100).toFixed(1)}%</span>
              <span className="text-[#16A34A]">P(1) = {(p1 * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
