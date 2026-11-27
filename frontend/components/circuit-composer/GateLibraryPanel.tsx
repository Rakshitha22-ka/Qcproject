"use client";

import React, { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { ChevronLeft, ChevronRight, Info } from "lucide-react";
import { GATE_CATEGORIES, GATE_LIBRARY, GATE_MAP, GateMetadata } from "@/lib/gates";
import { GateType } from "@/types/quantum";

const BEGINNER_GATE_ORDER: { type: GateType; shortLabel: string; tooltip: string }[] = [
  { type: "X", shortLabel: "X", tooltip: "X Gate: Flips |0⟩ to |1⟩ and |1⟩ to |0⟩." },
  { type: "H", shortLabel: "H", tooltip: "Hadamard (H): Puts a qubit into a 50/50 superposition." },
  { type: "Z", shortLabel: "Z", tooltip: "Z Gate: Flips the phase sign of |1⟩." },
  { type: "CX", shortLabel: "CNOT", tooltip: "CNOT Gate: Flips target qubit when control qubit is |1⟩." },
  { type: "MEASURE", shortLabel: "Measure", tooltip: "Measurement: Reads a qubit into a 0 or 1 outcome." },
];

function DraggableGateChip({
  gate,
  labelOverride,
  tooltipOverride,
  armedGate,
  onSelectGate,
  onHoverGate,
}: {
  gate: GateMetadata;
  labelOverride?: string;
  tooltipOverride?: string;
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
      title={tooltipOverride || `${gate.name}: ${gate.description}`}
      className={`group relative flex flex-col items-center justify-center rounded-lg border p-2 text-center transition-all cursor-grab active:cursor-grabbing select-none ${
        isArmed
          ? "ring-2 ring-[#4F46E5] border-[#4F46E5] bg-[#EEF2FF] dark:bg-indigo-500/20"
          : "border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#4F46E5] hover:bg-[#EEF2FF]/60 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-indigo-500"
      } ${isDragging ? "opacity-45 scale-95" : ""}`}
    >
      <span
        className={`flex h-8 w-10 items-center justify-center rounded-md border text-xs font-bold ${gate.badgeColor}`}
      >
        {gate.symbol}
      </span>
      <span className="mt-1 text-[11px] font-medium text-[#0F172A] dark:text-slate-200 truncate max-w-full">
        {labelOverride || gate.type}
      </span>
    </button>
  );
}

export function GateLibraryPanel({
  armedGate,
  onSelectGate,
  collapsed,
  onToggleCollapse,
  studioMode = "beginner",
  onSwitchToAdvanced,
}: {
  armedGate: GateType | null;
  onSelectGate: (g: GateType | null) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  studioMode?: "beginner" | "advanced";
  onSwitchToAdvanced?: () => void;
}) {
  const [hoveredGate, setHoveredGate] = useState<GateMetadata | null>(GATE_MAP.H);

  if (collapsed) {
    return (
      <div className="flex flex-col items-center border-r border-[#E2E8F0] bg-[#FFFFFF] py-3 px-1.5 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand Gate Library"
          className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <span className="mt-4 [writing-mode:vertical-rl] rotate-180 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
          Gates
        </span>
      </div>
    );
  }

  return (
    <aside className="flex w-full lg:w-64 shrink-0 flex-col border-b lg:border-b-0 lg:border-r border-[#E2E8F0] bg-[#FFFFFF] dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-3.5 py-2.5 dark:border-slate-800">
        <div>
          <h2 className="text-[13px] font-semibold text-[#0F172A] dark:text-white">
            {studioMode === "beginner" ? "Essential Gates" : "All Quantum Gates"}
          </h2>
          <p className="text-[12px] text-[#64748B] dark:text-slate-400">
            Drag onto a wire or click to place
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Collapse Gate Library"
          className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {armedGate && (
        <div className="mx-3 mt-2.5 flex items-center justify-between rounded-lg border border-[#4F46E5]/30 bg-[#EEF2FF] px-2.5 py-1.5 text-xs text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300">
          <span>
            Selected: <strong>{armedGate}</strong> (click wire)
          </span>
          <button type="button" onClick={() => onSelectGate(null)} className="font-semibold underline">
            Cancel
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {studioMode === "beginner" ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 lg:grid-cols-2 gap-2">
              {BEGINNER_GATE_ORDER.map((item) => {
                const gate = GATE_MAP[item.type];
                return (
                  <DraggableGateChip
                    key={item.type}
                    gate={gate}
                    labelOverride={item.shortLabel}
                    tooltipOverride={item.tooltip}
                    armedGate={armedGate}
                    onSelectGate={(g) => onSelectGate(armedGate === g ? null : g)}
                    onHoverGate={setHoveredGate}
                  />
                );
              })}
            </div>

            {onSwitchToAdvanced && (
              <button
                type="button"
                onClick={onSwitchToAdvanced}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[12px] font-medium text-[#4F46E5] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
              >
                Show all 23 gates (Advanced)
              </button>
            )}
          </div>
        ) : (
          GATE_CATEGORIES.map((category) => {
            const items = GATE_LIBRARY.filter((g) => g.category === category);
            return (
              <div key={category}>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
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
          })
        )}
      </div>

      {/* Concise Gate Guide */}
      {hoveredGate && (
        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-slate-950 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Info className="h-3.5 w-3.5 text-[#4F46E5] shrink-0" />
              <span className="font-semibold text-[#0F172A] dark:text-white truncate">
                {hoveredGate.name}
              </span>
            </div>
            <span className="rounded bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300">
              {hoveredGate.symbol}
            </span>
          </div>
          <p className="text-[12px] leading-relaxed text-[#64748B] dark:text-slate-300">
            {hoveredGate.description}
          </p>
          {studioMode === "advanced" && (
            <details className="text-[11px] text-[#64748B] dark:text-slate-400 cursor-pointer pt-1">
              <summary className="font-medium text-[#4F46E5]">Matrix & State Effect</summary>
              <div className="mt-1 font-mono text-[10px]">{hoveredGate.stateEffect}</div>
              <div className="mt-0.5 font-mono text-[10px]">{hoveredGate.matrixText}</div>
            </details>
          )}
        </div>
      )}
    </aside>
  );
}
