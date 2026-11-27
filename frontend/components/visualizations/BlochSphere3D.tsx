"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { BlochVectorResult } from "@/types/quantum";

function project3D(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  radius: number,
  cx: number,
  cy: number
) {
  // Standard physics axes: Z up, X front-right, Y right-back
  // Map physics (x, y, z) -> screen camera space
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  // Rotate around vertical Z-axis by yaw
  const x1 = x * cosY - y * sinY;
  const y1 = x * sinY + y * cosY;
  const z1 = z;

  // Tilt by pitch around horizontal screen axis
  const y2 = y1 * cosP - z1 * sinP;
  const z2 = y1 * sinP + z1 * cosP;

  return {
    sx: cx + x1 * radius,
    sy: cy - z2 * radius,
    depth: y2,
  };
}

export function BlochSphere3D({
  vectors,
}: {
  vectors: BlochVectorResult[];
}) {
  const [selectedQubit, setSelectedQubit] = useState(0);
  const [yaw, setYaw] = useState(-0.65);
  const [pitch, setPitch] = useState(0.35);
  const [dragging, setDragging] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

  const active = vectors[selectedQubit] || vectors[0];

  if (!active) {
    return (
      <div className="rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
        Run a simulation to inspect interactive 3D Bloch sphere coordinates.
      </div>
    );
  }

  const size = 250;
  const cx = size / 2;
  const cy = size / 2;
  const r = 86;

  // Generate great circles
  const makeCirclePath = (fn: (t: number) => [number, number, number]) => {
    const pts: string[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 2;
      const [px, py, pz] = fn(t);
      const p = project3D(px, py, pz, yaw, pitch, r, cx, cy);
      pts.push(`${i === 0 ? "M" : "L"}${p.sx.toFixed(1)},${p.sy.toFixed(1)}`);
    }
    return pts.join(" ");
  };

  const equatorPath = makeCirclePath((t) => [Math.cos(t), Math.sin(t), 0]);
  const xzMeridianPath = makeCirclePath((t) => [Math.cos(t), 0, Math.sin(t)]);
  const yzMeridianPath = makeCirclePath((t) => [0, Math.cos(t), Math.sin(t)]);

  const xPos = project3D(1.18, 0, 0, yaw, pitch, r, cx, cy);
  const xNeg = project3D(-1.08, 0, 0, yaw, pitch, r, cx, cy);
  const yPos = project3D(0, 1.18, 0, yaw, pitch, r, cx, cy);
  const yNeg = project3D(0, -1.08, 0, yaw, pitch, r, cx, cy);
  const zPos = project3D(0, 0, 1.18, yaw, pitch, r, cx, cy);
  const zNeg = project3D(0, 0, -1.18, yaw, pitch, r, cx, cy);

  const vecEnd = project3D(active.x, active.y, active.z, yaw, pitch, r, cx, cy);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    setDragging(true);
    setLastPos({ x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const dx = e.clientX - lastPos.x;
    const dy = e.clientY - lastPos.y;
    setLastPos({ x: e.clientX, y: e.clientY });
    setYaw((y) => y + dx * 0.012);
    setPitch((p) => Math.max(-1.4, Math.min(1.4, p + dy * 0.012)));
  };

  return (
    <div className="space-y-3">
      {/* Qubit selector tabs */}
      {vectors.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {vectors.map((bv) => (
            <button
              key={bv.qubit}
              type="button"
              onClick={() => setSelectedQubit(bv.qubit)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                selectedQubit === bv.qubit
                  ? "bg-sky-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-sky-400 dark:border-navy-700 dark:bg-navy-850 dark:text-slate-300"
              }`}
            >
              q{bv.qubit} {bv.is_entangled ? "• Entangled" : ""}
            </button>
          ))}
        </div>
      )}

      {active.is_entangled && (
        <div className="rounded-xl border border-purple-500/40 bg-purple-500/10 px-3 py-2 text-[11px] text-purple-700 dark:text-purple-200">
          <strong>Entangled Reduced State (Partial Trace):</strong> Qubit q{active.qubit} is entangled with other qubits (purity{" "}
          <code className="font-mono">{active.purity.toFixed(3)}</code> &lt; 1). Its Bloch vector length shrinks inside the sphere (
          <code className="font-mono">|r| = {active.bloch_length.toFixed(3)}</code>) rather than lying on the pure surface.
        </div>
      )}

      <div className="relative flex flex-col items-center rounded-xl border border-slate-200 bg-slate-950/95 p-3 dark:border-navy-800">
        <button
          type="button"
          onClick={() => {
            setYaw(-0.65);
            setPitch(0.35);
          }}
          title="Reset camera angle"
          className="absolute right-2.5 top-2.5 rounded-lg bg-navy-800/80 p-1.5 text-slate-300 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDragging(false)}
          onPointerLeave={() => setDragging(false)}
          className="cursor-grab active:cursor-grabbing touch-none select-none"
          aria-label={`Interactive 3D Bloch Sphere for q${active.qubit}`}
        >
          <defs>
            <radialGradient id="blochBg" cx="38%" cy="32%" r="70%">
              <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#091024" stopOpacity="0.6" />
            </radialGradient>
          </defs>

          {/* Outer sphere silhouette */}
          <circle cx={cx} cy={cy} r={r} fill="url(#blochBg)" stroke="#334155" strokeWidth="1.2" />

          {/* Wireframe meridians & equator */}
          <path d={equatorPath} fill="none" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.1" />
          <path d={xzMeridianPath} fill="none" stroke="#64748b" strokeOpacity="0.35" strokeDasharray="3 3" />
          <path d={yzMeridianPath} fill="none" stroke="#64748b" strokeOpacity="0.35" strokeDasharray="3 3" />

          {/* Axes */}
          <line x1={xNeg.sx} y1={xNeg.sy} x2={xPos.sx} y2={xPos.sy} stroke="#38bdf8" strokeOpacity="0.5" strokeWidth="1" />
          <line x1={yNeg.sx} y1={yNeg.sy} x2={yPos.sx} y2={yPos.sy} stroke="#a855f7" strokeOpacity="0.5" strokeWidth="1" />
          <line x1={zNeg.sx} y1={zNeg.sy} x2={zPos.sx} y2={zPos.sy} stroke="#94a3b8" strokeOpacity="0.6" strokeWidth="1" />

          {/* Axis Labels */}
          <text x={zPos.sx} y={zPos.sy + 3} textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="700">|0⟩</text>
          <text x={zNeg.sx} y={zNeg.sy + 4} textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="700">|1⟩</text>
          <text x={xPos.sx} y={xPos.sy + 3} textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="600">+X |+⟩</text>
          <text x={yPos.sx} y={yPos.sy + 3} textAnchor="middle" fill="#c084fc" fontSize="10" fontWeight="600">+Y</text>

          {/* Origin dot */}
          <circle cx={cx} cy={cy} r="3" fill="#64748b" />

          {/* Quantum state vector arrow */}
          {active.bloch_length > 0.02 ? (
            <>
              <line
                x1={cx}
                y1={cy}
                x2={vecEnd.sx}
                y2={vecEnd.sy}
                stroke="#06b6d4"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx={vecEnd.sx} cy={vecEnd.sy} r="5.5" fill="#22d3ee" stroke="#ffffff" strokeWidth="1.5" />
            </>
          ) : (
            <circle cx={cx} cy={cy} r="7" fill="#a855f7" fillOpacity="0.7" stroke="#e9d5ff" strokeWidth="1.5" />
          )}
        </svg>

        <p className="text-[10px] text-slate-400">Drag sphere to rotate 3D view</p>
      </div>

      {/* Exact Numerical Bloch Coordinates */}
      <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-navy-800 dark:bg-navy-950">
          <div className="text-[10px] text-slate-400">X = ⟨X⟩</div>
          <div className="font-bold text-sky-500">{active.x.toFixed(4)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-navy-800 dark:bg-navy-950">
          <div className="text-[10px] text-slate-400">Y = ⟨Y⟩</div>
          <div className="font-bold text-purple-400">{active.y.toFixed(4)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-navy-800 dark:bg-navy-950">
          <div className="text-[10px] text-slate-400">Z = ⟨Z⟩</div>
          <div className="font-bold text-emerald-400">{active.z.toFixed(4)}</div>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] dark:border-navy-800 dark:bg-navy-950">
        <span className="text-slate-600 dark:text-slate-300 font-medium">{active.state_label}</span>
        <span className="font-mono text-slate-500 dark:text-slate-400">
          Purity: {active.purity.toFixed(3)}
        </span>
      </div>
    </div>
  );
}
