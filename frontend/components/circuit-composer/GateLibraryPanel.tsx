"use client";

import React, { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { ChevronLeft, ChevronRight, Info } from "lucide-react";
import { GATE_CATEGORIES, GATE_LIBRARY, GateMetadata } from "@/lib/gates";
import { GateType } from "@/types/quantum";

function DraggableGateChip({
  gate,
  armedGate,
  onSelectGate,
  onHoverGate,
}: {
  gate: GateMetadata;
  armedGate: GateType | null;
  onSelectGate: (g: GateType) => void;
  onHoverGate: (g: GateMetadata | null) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${gate.type}`,
    data: { source: "palette", gate: gate.type },
  });

  const isArmed = armedGate === gate.type;

  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      {...attributes}
      onClick={() => onSelectGate(gate.type)}
      onMouseEnter={() => onHoverGate(gate)}
      onFocus={() => onHoverGate(gate)}
      title={`${gate.name}: ${gate.description}`}
      className={`group relative flex flex-col items-center justify-center rounded-xl border p-2 text-center transition-all cursor-grab active:cursor-grabbing select-none ${
        isArmed
          ? "ring-2 ring-sky-400 border-sky-400 bg-sky-500/20"
          : "border-slate-200 bg-slate-50/90 hover:border-sky-400/70 hover:bg-sky-500/10 dark:border-navy-700 dark:bg-navy-850/90 dark:hover:border-sky-500/60"
      } ${isDragging ? "opacity-45 scale-95" : ""}`}
    >
      <span
        className={`flex h-8 w-10 items-center justify-center rounded-lg border text-xs font-bold shadow-sm ${gate.badgeColor}`}
      >
        {gate.symbol}
      </span>
      <span className="mt-1 text-[10px] font-medium text-slate-600 dark:text-slate-300 truncate max-w-full">
        {gate.type}
      </span>
    </button>
  );
}

export function GateLibraryPanel({
  armedGate,
  onSelectGate,
  collapsed,
  onToggleCollapse,
}: {
  armedGate: GateType | null;
  onSelectGate: (g: GateType | null) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const [hoveredGate, setHoveredGate] = useState<GateMetadata | null>(GATE_LIBRARY[4]); // Default H info

  if (collapsed) {
    return (
      <div className="flex flex-col items-center border-r border-slate-200 bg-white py-3 px-1.5 dark:border-navy-800 dark:bg-navy-900">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand Gate Library"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <span className="mt-4 [writing-mode:vertical-rl] rotate-180 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Quantum Gates
        </span>
      </div>
    );
  }

  return (
    <aside className="flex w-full lg:w-64 xl:w-72 shrink-0 flex-col border-b lg:border-b-0 lg:border-r border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-900/95">
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5 dark:border-navy-800">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Quantum Gate Library
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Drag onto wires or click to place
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Collapse Gate Library"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {armedGate && (
        <div className="mx-3 mt-2.5 flex items-center justify-between rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-xs text-sky-700 dark:text-sky-300">
          <span>
            Armed: <strong>{armedGate}</strong> (click wire slot)
          </span>
          <button
            type="button"
            onClick={() => onSelectGate(null)}
            className="font-semibold underline hover:no-underline"
          >
            Cancel
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {GATE_CATEGORIES.map((category) => {
          const items = GATE_LIBRARY.filter((g) => g.category === category);
          return (
            <div key={category}>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {category}
              </h3>
              <div className="grid grid-cols-4 lg:grid-cols-3 gap-1.5">
                {items.map((gate) => (
                  <DraggableGateChip
                    key={gate.type}
                    gate={gate}
                    armedGate={armedGate}
                    onSelectGate={(g) => onSelectGate(armedGate === g ? null : g)}
                    onHoverGate={setHoveredGate}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Gate Tooltip / Inspector Card */}
      {hoveredGate && (
        <div className="border-t border-slate-200 bg-slate-50 p-3 text-xs dark:border-navy-800 dark:bg-navy-950/70 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Info className="h-3.5 w-3.5 text-sky-500 shrink-0" />
              <span className="font-bold text-slate-900 dark:text-white truncate">
                {hoveredGate.name}
              </span>
            </div>
            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] text-sky-400">
              {hoveredGate.symbol}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
            {hoveredGate.description}
          </p>
          <div className="rounded-lg border border-slate-200 bg-white p-2 text-[11px] dark:border-navy-800 dark:bg-navy-900 space-y-1">
            <div className="text-purple-500 dark:text-purple-300 font-mono text-[10px]">
              Effect: {hoveredGate.stateEffect}
            </div>
            <details className="text-[10px] text-slate-500 dark:text-cyan-300 cursor-pointer">
              <summary className="font-semibold">Optional Matrix Representation</summary>
              <div className="mt-1 font-mono">{hoveredGate.matrixText}</div>
            </details>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            <strong className="text-slate-700 dark:text-slate-300">Try:</strong> {hoveredGate.example}
          </p>
        </div>
      )}
    </aside>
  );
}
