"use client";

import React from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { Minus, Plus, ZoomIn, ZoomOut } from "lucide-react";
import { GATE_MAP } from "@/lib/gates";
import { formatAngleShort } from "@/lib/math";
import { CircuitDefinition, CircuitOperation, GateType } from "@/types/quantum";

const ROW_H = 58;
const COL_W = 64;
const LEFT_W = 76;

function DroppableSlot({
  column,
  qubit,
  isArmed,
  isPendingTarget,
  onClick,
}: {
  column: number;
  qubit: number;
  isArmed: boolean;
  isPendingTarget: boolean;
  onClick: () => void;
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: `slot-${column}-${qubit}`,
    data: { column, qubit },
  });

  return (
    <div
      ref={setNodeRef}
      onClick={onClick}
      style={{
        left: LEFT_W + column * COL_W,
        top: qubit * ROW_H,
        width: COL_W,
        height: ROW_H,
      }}
      className={`absolute z-10 flex items-center justify-center transition-colors ${
        isOver
          ? "bg-sky-500/25 ring-2 ring-inset ring-sky-400 rounded-lg"
          : isArmed || isPendingTarget
          ? "hover:bg-sky-500/15 cursor-crosshair rounded-lg"
          : "hover:bg-slate-500/5"
      }`}
      data-testid={`slot-${column}-${qubit}`}
    />
  );
}

function DraggableGateBox({
  op,
  qubit,
  isControl,
  isSelected,
  onClick,
}: {
  op: CircuitOperation;
  qubit: number;
  isControl: boolean;
  isSelected: boolean;
  onClick: (e: React.MouseEvent) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `op-${op.id}-q${qubit}`,
    data: { source: "operation", operation: op },
  });

  const meta = GATE_MAP[op.gate];
  const centerX = LEFT_W + op.column * COL_W + COL_W / 2;
  const centerY = qubit * ROW_H + ROW_H / 2;

  if (op.gate === "BARRIER") {
    return (
      <div
        ref={setNodeRef}
        {...listeners}
        {...attributes}
        onClick={onClick}
        style={{
          left: centerX - 8,
          top: qubit * ROW_H + 6,
          width: 16,
          height: ROW_H - 12,
        }}
        title="Barrier (click to inspect/remove)"
        className={`absolute z-20 flex items-center justify-center cursor-pointer rounded ${
          isSelected ? "ring-2 ring-sky-400 bg-sky-500/20" : "hover:bg-slate-500/20"
        }`}
      >
        <div className="h-full w-0.5 border-l-2 border-dashed border-slate-400 dark:border-slate-500" />
      </div>
    );
  }

  // Control dot rendering for CX, CY, CZ, CH, CCX
  if (isControl) {
    return (
      <button
        ref={setNodeRef}
        type="button"
        {...listeners}
        {...attributes}
        onClick={onClick}
        style={{ left: centerX - 10, top: centerY - 10, width: 20, height: 20 }}
        title={`${meta.name} Control (q${qubit})`}
        className={`absolute z-20 flex items-center justify-center rounded-full transition ${
          isSelected ? "ring-2 ring-sky-300" : ""
        } ${isDragging ? "opacity-40" : ""}`}
      >
        <span className="h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-emerald-200 dark:ring-navy-950 shadow" />
      </button>
    );
  }

  // Target CNOT / Toffoli symbol (⊕)
  if (op.gate === "CX" || op.gate === "CCX") {
    return (
      <button
        ref={setNodeRef}
        type="button"
        {...listeners}
        {...attributes}
        onClick={onClick}
        style={{ left: centerX - 16, top: centerY - 16, width: 32, height: 32 }}
        title={`${meta.name} Target (q${qubit})`}
        className={`absolute z-20 flex items-center justify-center rounded-full border-2 border-emerald-400 bg-navy-900 text-emerald-300 shadow-md transition hover:scale-105 ${
          isSelected ? "ring-2 ring-sky-400" : ""
        } ${isDragging ? "opacity-40" : ""}`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" stroke="currentColor" strokeWidth="2.2">
          <line x1="12" y1="4" x2="12" y2="20" />
          <line x1="4" y1="12" x2="20" y2="12" />
        </svg>
      </button>
    );
  }

  // SWAP target symbol (×)
  if (op.gate === "SWAP") {
    return (
      <button
        ref={setNodeRef}
        type="button"
        {...listeners}
        {...attributes}
        onClick={onClick}
        style={{ left: centerX - 14, top: centerY - 14, width: 28, height: 28 }}
        title={`SWAP (q${op.targets[0]} ↔ q${op.targets[1]})`}
        className={`absolute z-20 flex items-center justify-center rounded-lg bg-teal-600/20 text-teal-300 border border-teal-400/50 hover:scale-105 ${
          isSelected ? "ring-2 ring-sky-400" : ""
        } ${isDragging ? "opacity-40" : ""}`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" stroke="currentColor" strokeWidth="2.4">
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
        </svg>
      </button>
    );
  }

  // Measurement icon box
  if (op.gate === "MEASURE") {
    const cbit = op.classical_bit ?? op.targets[0];
    return (
      <button
        ref={setNodeRef}
        type="button"
        {...listeners}
        {...attributes}
        onClick={onClick}
        style={{ left: centerX - 20, top: centerY - 18, width: 40, height: 36 }}
        title={`Measure q${qubit} → c${cbit}`}
        className={`absolute z-20 flex flex-col items-center justify-center rounded-lg border shadow-md transition hover:scale-105 ${
          meta.badgeColor
        } ${isSelected ? "ring-2 ring-white" : ""} ${isDragging ? "opacity-40" : ""}`}
      >
        <svg viewBox="0 0 24 16" className="h-3.5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 13a8 8 0 0 1 16 0" />
          <line x1="12" y1="13" x2="17" y2="5" />
        </svg>
        <span className="text-[9px] font-mono leading-none">c{cbit}</span>
      </button>
    );
  }

  // Standard or Parameterized Gate Box
  const angleText =
    meta.isParameterized && op.params
      ? formatAngleShort(op.params.angle ?? 0, op.params.expression)
      : null;

  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      {...attributes}
      onClick={onClick}
      style={{ left: centerX - 20, top: centerY - 19, width: 40, height: 38 }}
      title={`${meta.name}${angleText ? ` (${angleText})` : ""} — click to configure or remove`}
      className={`absolute z-20 flex flex-col items-center justify-center rounded-lg border font-bold shadow-md transition hover:scale-105 cursor-grab active:cursor-grabbing ${
        meta.badgeColor
      } ${isSelected ? "ring-2 ring-white dark:ring-sky-300" : ""} ${isDragging ? "opacity-40" : ""}`}
      data-testid={`gate-${op.gate}-c${op.column}-q${qubit}`}
    >
      <span className="text-xs leading-none">{meta.symbol}</span>
      {angleText && (
        <span className="mt-0.5 text-[9px] font-mono font-medium leading-none opacity-95 max-w-[36px] truncate">
          {angleText}
        </span>
      )}
      {op.condition && (
        <span className="absolute -top-2 -right-2 rounded bg-amber-500 px-1 text-[8px] font-mono text-black shadow">
          c{op.condition.classical_bit}={op.condition.value}
        </span>
      )}
    </button>
  );
}

export function ComposerCanvas({
  circuit,
  numColumns,
  zoom,
  onZoomChange,
  onAddColumn,
  onRemoveColumn,
  armedGate,
  pendingQubits,
  selectedOpId,
  activeColumn = null,
  onSlotClick,
  onSelectOp,
}: {
  circuit: CircuitDefinition;
  numColumns: number;
  zoom: number;
  onZoomChange: (z: number) => void;
  onAddColumn: () => void;
  onRemoveColumn: () => void;
  armedGate: GateType | null;
  pendingQubits: number[];
  selectedOpId: string | null;
  activeColumn?: number | null;
  onSlotClick: (column: number, qubit: number) => void;
  onSelectOp: (op: CircuitOperation) => void;
}) {
  const totalWidth = LEFT_W + numColumns * COL_W + 24;
  const wiresHeight = circuit.num_qubits * ROW_H;
  const hasClassicalRow = circuit.num_clbits > 0;
  const classicalY = wiresHeight + 24;
  const totalHeight = wiresHeight + (hasClassicalRow ? 50 : 16);

  return (
    <div className="flex flex-1 flex-col min-w-0 bg-slate-100/70 dark:bg-navy-950/90">
      {/* Canvas Sub-Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/80 px-3.5 py-2 text-xs dark:border-navy-800 dark:bg-navy-900/70">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="font-semibold">Circuit Composer</span>
          <span className="text-slate-400">•</span>
          <span>
            {circuit.num_qubits} qubit{circuit.num_qubits > 1 ? "s" : ""}, {numColumns} columns
          </span>
          {armedGate && (
            <span className="ml-2 rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-sky-400">
              {pendingQubits.length > 0
                ? `Placing ${armedGate}: picked q${pendingQubits.join(", q")} — click next qubit in same column`
                : `Click any wire slot to place ${armedGate}`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRemoveColumn}
            disabled={numColumns <= 4}
            title="Remove last empty column"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-100 disabled:opacity-40 dark:border-navy-700 dark:hover:bg-navy-800"
          >
            <Minus className="h-3 w-3" /> Col
          </button>
          <button
            type="button"
            onClick={onAddColumn}
            title="Add circuit column"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
          >
            <Plus className="h-3 w-3" /> Col
          </button>
          <div className="mx-1 h-4 w-px bg-slate-300 dark:bg-navy-700" />
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.7, Number((zoom - 0.15).toFixed(2))))}
            title="Zoom out"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center font-mono text-[11px]">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(1.5, Number((zoom + 0.15).toFixed(2))))}
            title="Zoom in"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable SVG + Droppable Grid */}
      <div className="flex-1 overflow-auto p-4">
        <div
          style={{
            width: totalWidth * zoom,
            height: totalHeight * zoom,
          }}
          className="relative"
        >
          <div
            style={{
              width: totalWidth,
              height: totalHeight,
              transform: `scale(${zoom})`,
              transformOrigin: "top left",
            }}
            className="relative rounded-2xl border border-slate-200 bg-white shadow-inner dark:border-navy-800 dark:bg-navy-900/90"
          >
            {/* Active Step Highlight Column */}
            {activeColumn !== null && activeColumn !== undefined && (
              <div
                style={{
                  left: LEFT_W + activeColumn * COL_W + 4,
                  top: 4,
                  width: COL_W - 8,
                  height: wiresHeight - 8,
                }}
                className="pointer-events-none absolute rounded-xl border-2 border-cyan-400 bg-cyan-400/15 transition-all"
              />
            )}

            {/* Column Headers */}
            {Array.from({ length: numColumns }, (_, col) => (
              <div
                key={`col-lbl-${col}`}
                style={{ left: LEFT_W + col * COL_W, width: COL_W }}
                className={`pointer-events-none absolute top-1 text-center font-mono text-[9px] ${
                  activeColumn === col ? "font-bold text-cyan-400" : "text-slate-400"
                }`}
              >
                t{col}
              </div>
            ))}

            {/* SVG Wires, Multi-Qubit Vertical Connectors, and Classical Readout Lines */}
            <svg
              width={totalWidth}
              height={totalHeight}
              className="pointer-events-none absolute inset-0"
            >
              {/* Subtle column grid lines */}
              {Array.from({ length: numColumns }, (_, col) => (
                <line
                  key={`grid-${col}`}
                  x1={LEFT_W + col * COL_W + COL_W / 2}
                  y1={16}
                  x2={LEFT_W + col * COL_W + COL_W / 2}
                  y2={wiresHeight - 6}
                  stroke="currentColor"
                  className="text-slate-200/70 dark:text-navy-800/80"
                  strokeDasharray="2 4"
                />
              ))}

              {/* Horizontal Qubit Wires */}
              {Array.from({ length: circuit.num_qubits }, (_, q) => {
                const y = q * ROW_H + ROW_H / 2;
                return (
                  <line
                    key={`wire-${q}`}
                    x1={LEFT_W - 6}
                    y1={y}
                    x2={totalWidth - 14}
                    y2={y}
                    stroke="currentColor"
                    strokeWidth={1.8}
                    className="text-slate-400 dark:text-sky-500/45"
                  />
                );
              })}

              {/* Classical Double Wire */}
              {hasClassicalRow && (
                <g>
                  <line
                    x1={LEFT_W - 6}
                    y1={classicalY - 2}
                    x2={totalWidth - 14}
                    y2={classicalY - 2}
                    stroke="#64748b"
                    strokeWidth={1.4}
                  />
                  <line
                    x1={LEFT_W - 6}
                    y1={classicalY + 2}
                    x2={totalWidth - 14}
                    y2={classicalY + 2}
                    stroke="#64748b"
                    strokeWidth={1.4}
                  />
                </g>
              )}

              {/* Multi-Qubit Vertical Connections & Measurement Arrows */}
              {circuit.operations.map((op) => {
                const x = LEFT_W + op.column * COL_W + COL_W / 2;
                if (op.gate === "MEASURE" && hasClassicalRow) {
                  const yTop = op.targets[0] * ROW_H + ROW_H / 2 + 18;
                  return (
                    <g key={`conn-${op.id}`}>
                      <line
                        x1={x - 1.5}
                        y1={yTop}
                        x2={x - 1.5}
                        y2={classicalY - 4}
                        stroke="#f43f5e"
                        strokeWidth={1.4}
                      />
                      <line
                        x1={x + 1.5}
                        y1={yTop}
                        x2={x + 1.5}
                        y2={classicalY - 4}
                        stroke="#f43f5e"
                        strokeWidth={1.4}
                      />
                      <polygon
                        points={`${x - 4},${classicalY - 6} ${x + 4},${classicalY - 6} ${x},${classicalY}`}
                        fill="#f43f5e"
                      />
                    </g>
                  );
                }

                const allQ = [...op.controls, ...op.targets];
                if (allQ.length >= 2 && op.gate !== "BARRIER") {
                  const minQ = Math.min(...allQ);
                  const maxQ = Math.max(...allQ);
                  const y1 = minQ * ROW_H + ROW_H / 2;
                  const y2 = maxQ * ROW_H + ROW_H / 2;
                  const strokeColor = op.gate === "SWAP" ? "#14b8a6" : "#10b981";
                  return (
                    <line
                      key={`conn-${op.id}`}
                      x1={x}
                      y1={y1}
                      x2={x}
                      y2={y2}
                      stroke={strokeColor}
                      strokeWidth={2.4}
                    />
                  );
                }
                return null;
              })}
            </svg>

            {/* Qubit Left Labels */}
            {Array.from({ length: circuit.num_qubits }, (_, q) => (
              <div
                key={`qlabel-${q}`}
                style={{ top: q * ROW_H, height: ROW_H, width: LEFT_W - 8 }}
                className="absolute left-2 flex items-center justify-between pr-1 font-mono text-xs"
              >
                <span className="font-bold text-slate-700 dark:text-slate-200">q{q}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-600 dark:bg-navy-800 dark:text-sky-300">
                  |0⟩
                </span>
              </div>
            ))}

            {/* Classical Register Label */}
            {hasClassicalRow && (
              <div
                style={{ top: classicalY - 12, width: LEFT_W - 8 }}
                className="absolute left-2 flex items-center justify-between pr-1 font-mono text-[11px] text-slate-500 dark:text-slate-400"
              >
                <span className="font-semibold">c[{circuit.num_clbits}]</span>
                <span>0</span>
              </div>
            )}

            {/* Droppable Slots */}
            {Array.from({ length: numColumns }, (_, col) =>
              Array.from({ length: circuit.num_qubits }, (_, q) => (
                <DroppableSlot
                  key={`slot-${col}-${q}`}
                  column={col}
                  qubit={q}
                  isArmed={Boolean(armedGate)}
                  isPendingTarget={pendingQubits.includes(q)}
                  onClick={() => onSlotClick(col, q)}
                />
              ))
            )}

            {/* Rendered Gate Operations */}
            {circuit.operations.map((op) => (
              <React.Fragment key={op.id}>
                {op.controls.map((c) => (
                  <DraggableGateBox
                    key={`${op.id}-c-${c}`}
                    op={op}
                    qubit={c}
                    isControl={true}
                    isSelected={selectedOpId === op.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectOp(op);
                    }}
                  />
                ))}
                {op.targets.map((t) => (
                  <DraggableGateBox
                    key={`${op.id}-t-${t}`}
                    op={op}
                    qubit={t}
                    isControl={false}
                    isSelected={selectedOpId === op.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectOp(op);
                    }}
                  />
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
