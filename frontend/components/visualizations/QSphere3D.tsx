"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { QSphereNode } from "@/types/quantum";

function phaseToColor(phaseNorm: number): string {
  const hue = Math.round((phaseNorm % 1) * 360);
  return `hsl(${hue}, 85%, 60%)`;
}

export function QSphere3D({ nodes }: { nodes: QSphereNode[] }) {
  const [yaw, setYaw] = useState(-0.5);
  const [pitch, setPitch] = useState(0.32);
  const [dragging, setDragging] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState<QSphereNode | null>(null);

  if (!nodes.length) {
    return (
      <div className="rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
        Run a simulation to view the Q-Sphere state amplitudes and phases.
      </div>
    );
  }

  const size = 250;
  const cx = size / 2;
  const cy = size / 2;
  const r = 88;

  const project = (x: number, y: number, z: number) => {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const x1 = x * cosY - y * sinY;
    const y1 = x * sinY + y * cosY;
    const y2 = y1 * cosP - z * sinP;
    const z2 = y1 * sinP + z * cosP;
    return { sx: cx + x1 * r, sy: cy - z2 * r, depth: y2 };
  };

  const projected = nodes
    .map((n) => ({ node: n, ...project(n.x, n.y, n.z) }))
    .sort((a, b) => a.depth - b.depth);

  return (
    <div className="space-y-3">
      <div className="relative flex flex-col items-center rounded-xl border border-slate-200 bg-slate-950/95 p-3 dark:border-navy-800">
        <button
          type="button"
          onClick={() => {
            setYaw(-0.5);
            setPitch(0.32);
          }}
          title="Reset Q-Sphere angle"
          className="absolute right-2.5 top-2.5 rounded-lg bg-navy-800/80 p-1.5 text-slate-300 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          onPointerDown={(e) => {
            setDragging(true);
            setLastPos({ x: e.clientX, y: e.clientY });
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            const dx = e.clientX - lastPos.x;
            const dy = e.clientY - lastPos.y;
            setLastPos({ x: e.clientX, y: e.clientY });
            setYaw((v) => v + dx * 0.012);
            setPitch((p) => Math.max(-1.4, Math.min(1.4, p + dy * 0.012)));
          }}
          onPointerUp={() => setDragging(false)}
          onPointerLeave={() => setDragging(false)}
          className="cursor-grab active:cursor-grabbing touch-none select-none"
        >
          <circle cx={cx} cy={cy} r={r} fill="#091024" fillOpacity="0.45" stroke="#334155" strokeWidth="1.2" />
          <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.28} fill="none" stroke="#334155" strokeDasharray="3 3" />

          {projected.map(({ node, sx, sy }) => {
            const active = node.probability > 1e-4;
            const color = active ? phaseToColor(node.phase_norm) : "#475569";
            const radius = active ? Math.max(4.5, Math.min(13, 4 + Math.sqrt(node.probability) * 9)) : 2.5;
            return (
              <g
                key={node.basis_state}
                onMouseEnter={() => setHovered(node)}
                onClick={() => setHovered(node)}
                className="cursor-pointer"
              >
                {active && (
                  <line x1={cx} y1={cy} x2={sx} y2={sy} stroke={color} strokeOpacity="0.7" strokeWidth="2" />
                )}
                <circle
                  cx={sx}
                  cy={sy}
                  r={radius}
                  fill={color}
                  fillOpacity={active ? 0.92 : 0.35}
                  stroke={active ? "#ffffff" : "none"}
                  strokeWidth={1.2}
                />
                {active && (
                  <text
                    x={sx}
                    y={sy - radius - 4}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize="9.5"
                    fontFamily="monospace"
                  >
                    |{node.basis_state}⟩
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <p className="text-[10px] text-slate-400">
          Node size = probability • Color = phase angle • Latitude = Hamming weight
        </p>
      </div>

      {hovered && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-navy-800 dark:bg-navy-950">
          <div className="flex items-center justify-between font-mono">
            <span className="font-bold text-sky-500">|{hovered.basis_state}⟩</span>
            <span>P = {(hovered.probability * 100).toFixed(2)}%</span>
            <span>Phase = {(hovered.phase_rad / Math.PI).toFixed(2)}π</span>
          </div>
        </div>
      )}
    </div>
  );
}
