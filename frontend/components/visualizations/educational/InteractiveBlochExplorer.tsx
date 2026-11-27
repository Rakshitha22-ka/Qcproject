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
      // H maps Z <-> X: compute new Bloch coords (x' = z, y' = -y, z' = x)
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
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold">Interactive 3D Bloch Sphere Explorer</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Slide θ (North-South probability tilt) and φ (East-West phase) or click quantum gates!
          </p>
        </div>
        <button
          type="button"
          onClick={() => applyPresetGate("RESET")}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset |0⟩
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-12 items-center">
        <div className="md:col-span-6">
          <BlochSphere3D vectors={[vector]} />
        </div>
        <div className="md:col-span-6 space-y-4 text-xs">
          <div className="space-y-1.5">
            <div className="flex justify-between font-semibold">
              <span>Latitude Tilt θ (Controls 0 vs 1 odds)</span>
              <span className="font-mono text-sky-400">{thetaDeg}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={180}
              value={thetaDeg}
              onChange={(e) => setThetaDeg(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between font-semibold">
              <span>Phase Longitude φ (Relative phase angle)</span>
              <span className="font-mono text-purple-400">{phiDeg}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              value={phiDeg}
              onChange={(e) => setPhiDeg(Number(e.target.value))}
              className="w-full accent-purple-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["H", "X", "Z", "S"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => applyPresetGate(g)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-xs font-bold hover:border-sky-500 dark:border-navy-700 dark:bg-navy-850"
              >
                Apply {g}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-navy-800 dark:bg-navy-950 space-y-1.5">
            <div className="font-bold">Live Measurement Probabilities</div>
            <div className="flex justify-between font-mono">
              <span className="text-sky-400">P(0) = {(p0 * 100).toFixed(1)}%</span>
              <span className="text-violet-400">P(1) = {(p1 * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
