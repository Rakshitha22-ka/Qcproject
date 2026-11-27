"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { GATE_MAP } from "@/lib/gates";
import { parseSafeAngle } from "@/lib/math";
import { CircuitOperation } from "@/types/quantum";

const ANGLE_PRESETS = [
  { label: "π/8", expr: "pi/8", unit: "rad" as const },
  { label: "π/4", expr: "pi/4", unit: "rad" as const },
  { label: "π/3", expr: "pi/3", unit: "rad" as const },
  { label: "π/2", expr: "pi/2", unit: "rad" as const },
  { label: "π", expr: "pi", unit: "rad" as const },
  { label: "-π/2", expr: "-pi/2", unit: "rad" as const },
  { label: "90°", expr: "90", unit: "deg" as const },
  { label: "45°", expr: "45", unit: "deg" as const },
];

export function ParameterDialog({
  operation,
  numQubits,
  numClbits,
  onSave,
  onDelete,
  onClose,
}: {
  operation: CircuitOperation;
  numQubits: number;
  numClbits: number;
  onSave: (updated: CircuitOperation) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const meta = GATE_MAP[operation.gate];
  const [expression, setExpression] = useState<string>(
    operation.params?.expression ||
      (operation.params?.angle !== undefined && operation.params?.angle !== null
        ? String(operation.params.angle)
        : meta.defaultAngleExpr || "pi/2")
  );
  const [unit, setUnit] = useState<"rad" | "deg">(operation.params?.unit || "rad");
  const [targets, setTargets] = useState<number[]>(operation.targets);
  const [controls, setControls] = useState<number[]>(operation.controls);
  const [cbit, setCbit] = useState<number>(operation.classical_bit ?? operation.targets[0] ?? 0);
  const [condEnabled, setCondEnabled] = useState<boolean>(Boolean(operation.condition));
  const [condBit, setCondBit] = useState<number>(operation.condition?.classical_bit ?? 0);
  const [condVal, setCondVal] = useState<number>(operation.condition?.value ?? 1);

  useEffect(() => {
    setExpression(
      operation.params?.expression ||
        (operation.params?.angle !== undefined && operation.params?.angle !== null
          ? String(operation.params.angle)
          : meta.defaultAngleExpr || "pi/2")
    );
    setUnit(operation.params?.unit || "rad");
    setTargets(operation.targets);
    setControls(operation.controls);
    setCbit(operation.classical_bit ?? operation.targets[0] ?? 0);
    setCondEnabled(Boolean(operation.condition));
    setCondBit(operation.condition?.classical_bit ?? 0);
    setCondVal(operation.condition?.value ?? 1);
  }, [operation, meta.defaultAngleExpr]);

  const parsed = meta.isParameterized ? parseSafeAngle(expression, unit) : { valid: true, radians: 0 };

  const distinctQubits = new Set([...targets, ...controls]);
  const qubitCountValid = distinctQubits.size === targets.length + controls.length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (meta.isParameterized && !parsed.valid) return;
    if (!qubitCountValid) return;

    const updated: CircuitOperation = {
      ...operation,
      targets,
      controls,
      params: meta.isParameterized
        ? { angle: parsed.radians, expression: expression.trim(), unit }
        : operation.params,
      classical_bit: operation.gate === "MEASURE" ? cbit : undefined,
      condition:
        condEnabled && operation.gate !== "MEASURE" && operation.gate !== "BARRIER"
          ? { classical_bit: condBit, value: condVal }
          : null,
    };
    onSave(updated);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-navy-700 dark:bg-navy-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-navy-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Configure {meta.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Column {operation.column} • {meta.stateEffect}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {meta.isParameterized && (
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Rotation Angle Expression (supports π, pi, decimals, +, -, *, /)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={expression}
                  onChange={(e) => setExpression(e.target.value)}
                  placeholder="e.g. pi/2 or 90"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                />
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as "rad" | "deg")}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                >
                  <option value="rad">Radians</option>
                  <option value="deg">Degrees</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ANGLE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setExpression(p.expr);
                      setUnit(p.unit);
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs hover:border-sky-500 hover:text-sky-500 dark:border-navy-700 dark:bg-navy-850"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {parsed.valid ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Evaluated angle: <code className="font-mono">{parsed.radians.toFixed(6)} rad</code> (
                  {((parsed.radians * 180) / Math.PI).toFixed(2)}°)
                </p>
              ) : (
                <p className="text-xs text-rose-500">{parsed.error}</p>
              )}
            </div>
          )}

          {/* Qubit assignments */}
          {operation.gate !== "BARRIER" && (
            <div className="grid grid-cols-2 gap-3">
              {controls.map((c, idx) => (
                <div key={`ctrl-${idx}`}>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Control Qubit {controls.length > 1 ? idx + 1 : ""}
                  </label>
                  <select
                    value={c}
                    onChange={(e) => {
                      const next = [...controls];
                      next[idx] = Number(e.target.value);
                      setControls(next);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
                  >
                    {Array.from({ length: numQubits }, (_, q) => (
                      <option key={q} value={q}>
                        q{q}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              {targets.map((t, idx) => (
                <div key={`tgt-${idx}`}>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Target Qubit {targets.length > 1 ? idx + 1 : ""}
                  </label>
                  <select
                    value={t}
                    onChange={(e) => {
                      const next = [...targets];
                      next[idx] = Number(e.target.value);
                      setTargets(next);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
                  >
                    {Array.from({ length: numQubits }, (_, q) => (
                      <option key={q} value={q}>
                        q{q}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              {operation.gate === "MEASURE" && numClbits > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Classical Bit
                  </label>
                  <select
                    value={cbit}
                    onChange={(e) => setCbit(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
                  >
                    {Array.from({ length: numClbits }, (_, c) => (
                      <option key={c} value={c}>
                        c{c}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {!qubitCountValid && (
            <p className="text-xs text-rose-500">Control and target qubits must be distinct.</p>
          )}

          {operation.gate !== "MEASURE" && operation.gate !== "BARRIER" && numClbits > 0 && (
            <div className="rounded-xl border border-slate-200 p-3 dark:border-navy-800">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={condEnabled}
                  onChange={(e) => setCondEnabled(e.target.checked)}
                  className="rounded border-slate-400"
                />
                Apply Classical Condition (Feed-Forward Control)
              </label>
              {condEnabled && (
                <div className="mt-2.5 flex items-center gap-2 text-xs">
                  <span>Execute if</span>
                  <select
                    value={condBit}
                    onChange={(e) => setCondBit(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-navy-700 dark:bg-navy-950"
                  >
                    {Array.from({ length: numClbits }, (_, c) => (
                      <option key={c} value={c}>
                        c{c}
                      </option>
                    ))}
                  </select>
                  <span>==</span>
                  <select
                    value={condVal}
                    onChange={(e) => setCondVal(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-navy-700 dark:bg-navy-950"
                  >
                    <option value={1}>1</option>
                    <option value={0}>0</option>
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => onDelete(operation.id)}
              className="rounded-xl border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
            >
              Remove Gate
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={(meta.isParameterized && !parsed.valid) || !qubitCountValid}
                className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
              >
                Apply
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
