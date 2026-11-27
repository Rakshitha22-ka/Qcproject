"use client";

import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { BlochSphere3D } from "@/components/visualizations/BlochSphere3D";
import { QSphere3D } from "@/components/visualizations/QSphere3D";
import { SimulationResponse } from "@/types/quantum";

type VisTab = "probabilities" | "counts" | "statevector" | "bloch" | "qsphere" | "stats";

export function SimulationResultsPanel({
  simulation,
  loading,
  collapsed,
  onToggleCollapse,
  onExplainCircuit,
}: {
  simulation: SimulationResponse | null;
  loading: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onExplainCircuit?: () => void;
}) {
  const [activeTab, setActiveTab] = useState<VisTab>("probabilities");

  if (collapsed) {
    return (
      <div className="flex flex-col items-center border-l border-slate-200 bg-white py-3 px-1.5 dark:border-navy-800 dark:bg-navy-900">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand Simulation Results"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="mt-4 [writing-mode:vertical-rl] text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Simulation Results
        </span>
      </div>
    );
  }

  const allBasisKeys = simulation
    ? Array.from(
        new Set([
          ...Object.keys(simulation.theoretical_probabilities || {}),
          ...Object.keys(simulation.sampled_probabilities || {}),
        ])
      ).sort()
    : [];

  // Filter when > 16 states so charts stay ultra clean and legible
  const displayKeys =
    allBasisKeys.length > 16
      ? allBasisKeys
          .filter(
            (k) =>
              (simulation?.theoretical_probabilities[k] || 0) > 0.001 ||
              (simulation?.sampled_probabilities[k] || 0) > 0.001
          )
          .slice(0, 16)
      : allBasisKeys;

  const probChartData = displayKeys.map((k) => ({
    state: `|${k}⟩`,
    rawKey: k,
    exactPct: Number(((simulation?.theoretical_probabilities[k] || 0) * 100).toFixed(2)),
    sampledPct: Number(((simulation?.sampled_probabilities[k] || 0) * 100).toFixed(2)),
    count: simulation?.counts[k] || 0,
  }));

  const countChartData = Object.entries(simulation?.counts || {})
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => ({
      state: `|${k}⟩`,
      rawKey: k,
      count: v,
      pct: Number((((simulation?.sampled_probabilities[k] || 0) * 100)).toFixed(2)),
    }));

  const tabs: { id: VisTab; label: string }[] = [
    { id: "probabilities", label: "Probabilities" },
    { id: "counts", label: "Counts" },
    { id: "statevector", label: "Statevector" },
    { id: "bloch", label: "Bloch" },
    { id: "qsphere", label: "Q-Sphere" },
    { id: "stats", label: "Stats" },
  ];

  return (
    <aside className="flex w-full lg:w-[370px] xl:w-[410px] shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-900/95">
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5 dark:border-navy-800">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse Results Panel"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Qiskit Simulation Results
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {loading
                ? "Executing Qiskit Aer..."
                : simulation?.stats
                ? `${simulation.stats.shots} shots • ${simulation.stats.execution_time_ms} ms`
                : "Ready to simulate"}
            </p>
          </div>
        </div>

        {onExplainCircuit && (
          <button
            type="button"
            onClick={onExplainCircuit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow hover:opacity-95"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Explain
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 px-2.5 py-2 dark:border-navy-800">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              activeTab === t.id
                ? "bg-sky-600 text-white"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {simulation && !simulation.valid && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-500 space-y-1">
            <div className="font-bold">Circuit Validation Error</div>
            {simulation.errors.map((err, i) => (
              <div key={i}>• {err}</div>
            ))}
          </div>
        )}

        {simulation?.valid && activeTab === "probabilities" && (
          <div className="space-y-3">
            {simulation.beginner_explanation && (
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs leading-relaxed text-slate-700 dark:text-sky-100">
                <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-sky-500">
                  Beginner Summary
                </div>
                {simulation.beginner_explanation}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Exact Born-rule probabilities vs. Aer shot frequencies.</span>
              <span className="font-mono text-[10px] text-cyan-400">
                Order: |q{Math.max(0, (simulation.stats?.num_qubits || 1) - 1)}…q0⟩ (rightmost = q0)
              </span>
            </div>
            <div className="h-60 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-navy-800 dark:bg-navy-950/70">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={probChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="state" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#091024",
                      borderColor: "#1b2e5e",
                      borderRadius: "10px",
                      fontSize: "11px",
                      color: "#f8fafc",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="exactPct" name="Exact Theoretical (%)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="sampledPct" name="Aer Sampled (%)" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-navy-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-[10px] uppercase text-slate-500 dark:bg-navy-950 dark:text-slate-400">
                  <tr>
                    <th className="px-2.5 py-1.5">State</th>
                    <th className="px-2.5 py-1.5">Theoretical</th>
                    <th className="px-2.5 py-1.5">Sampled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-navy-800 font-mono text-[11px]">
                  {probChartData.map((row) => (
                    <tr key={row.rawKey}>
                      <td className="px-2.5 py-1.5 font-bold text-sky-500">{row.state}</td>
                      <td className="px-2.5 py-1.5">{row.exactPct.toFixed(2)}%</td>
                      <td className="px-2.5 py-1.5">{row.sampledPct.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {simulation?.valid && activeTab === "counts" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Shot Outcomes</span>
              <span className="font-mono font-semibold text-sky-500">
                Total Shots: {simulation.stats?.shots ?? 0}
              </span>
            </div>
            <div className="h-56 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-navy-800 dark:bg-navy-950/70">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={countChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="state" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#091024",
                      borderColor: "#1b2e5e",
                      borderRadius: "10px",
                      fontSize: "11px",
                      color: "#f8fafc",
                    }}
                  />
                  <Bar dataKey="count" name="Observed Counts" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-navy-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-[10px] uppercase text-slate-500 dark:bg-navy-950 dark:text-slate-400">
                  <tr>
                    <th className="px-2.5 py-1.5">Bitstring</th>
                    <th className="px-2.5 py-1.5">Count</th>
                    <th className="px-2.5 py-1.5">Frequency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-navy-800 font-mono text-[11px]">
                  {countChartData.map((r) => (
                    <tr key={r.rawKey}>
                      <td className="px-2.5 py-1.5 font-bold text-purple-400">{r.state}</td>
                      <td className="px-2.5 py-1.5">{r.count}</td>
                      <td className="px-2.5 py-1.5">{r.pct.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {simulation?.valid && activeTab === "statevector" && (
          <div className="space-y-3">
            {simulation.statevector_note && (
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-2.5 text-[11px] text-sky-700 dark:text-sky-200">
                {simulation.statevector_note}
              </div>
            )}
            <div className="max-h-[420px] overflow-y-auto rounded-xl border border-slate-200 dark:border-navy-800">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-100 text-[10px] uppercase text-slate-500 dark:bg-navy-950 dark:text-slate-400">
                  <tr>
                    <th className="px-2 py-1.5">Basis</th>
                    <th className="px-2 py-1.5">Amplitude (a+bi)</th>
                    <th className="px-2 py-1.5">|α|</th>
                    <th className="px-2 py-1.5">Phase</th>
                    <th className="px-2 py-1.5">Prob</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-navy-800 font-mono">
                  {simulation.statevector
                    .filter((s) => simulation.statevector.length <= 16 || s.probability > 1e-6)
                    .map((amp) => {
                      const sign = amp.imag >= 0 ? "+" : "-";
                      return (
                        <tr key={amp.basis_state}>
                          <td className="px-2 py-1.5 font-bold text-sky-500">|{amp.basis_state}⟩</td>
                          <td className="px-2 py-1.5">
                            {amp.real.toFixed(3)} {sign} {Math.abs(amp.imag).toFixed(3)}i
                          </td>
                          <td className="px-2 py-1.5">{amp.magnitude.toFixed(3)}</td>
                          <td className="px-2 py-1.5">{(amp.phase_rad / Math.PI).toFixed(2)}π</td>
                          <td className="px-2 py-1.5">{(amp.probability * 100).toFixed(1)}%</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {simulation?.valid && activeTab === "bloch" && (
          <BlochSphere3D vectors={simulation.bloch_vectors} />
        )}

        {simulation?.valid && activeTab === "qsphere" && (
          <QSphere3D nodes={simulation.qsphere_nodes} />
        )}

        {simulation?.valid && activeTab === "stats" && simulation.stats && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-navy-800 dark:bg-navy-950">
                <div className="text-[11px] text-slate-400">Qubits / Clbits</div>
                <div className="mt-0.5 text-lg font-bold font-mono text-sky-500">
                  {simulation.stats.num_qubits} / {simulation.stats.num_clbits}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-navy-800 dark:bg-navy-950">
                <div className="text-[11px] text-slate-400">Circuit Depth</div>
                <div className="mt-0.5 text-lg font-bold font-mono text-purple-400">
                  {simulation.stats.depth}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-navy-800 dark:bg-navy-950">
                <div className="text-[11px] text-slate-400">Total Gates</div>
                <div className="mt-0.5 text-lg font-bold font-mono text-emerald-400">
                  {simulation.stats.total_gates}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-navy-800 dark:bg-navy-950">
                <div className="text-[11px] text-slate-400">Aer Runtime</div>
                <div className="mt-0.5 text-lg font-bold font-mono text-amber-400">
                  {simulation.stats.execution_time_ms} ms
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-navy-800 dark:bg-navy-950 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Entanglement Detected (Partial Trace)</span>
                <span className={`font-semibold ${simulation.stats.has_entanglement ? "text-emerald-400" : "text-slate-400"}`}>
                  {simulation.stats.has_entanglement ? "Yes" : "No (Separable)"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Total Shots</span>
                <span className="font-mono font-semibold">{simulation.stats.shots}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-3 dark:border-navy-800">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Gate Breakdown
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(simulation.stats.gate_counts).map(([gate, count]) => (
                  <span
                    key={gate}
                    className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-xs dark:border-navy-700 dark:bg-navy-850"
                  >
                    {gate}: <strong>{count}</strong>
                  </span>
                ))}
                {Object.keys(simulation.stats.gate_counts).length === 0 && (
                  <span className="text-xs text-slate-500">No gates placed yet.</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
