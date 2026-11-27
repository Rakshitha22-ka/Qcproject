"use client";

import React, { useEffect, useState } from "react";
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
import { Check, ChevronLeft, ChevronRight, Copy, Sparkles } from "lucide-react";
import { BlochSphere3D } from "@/components/visualizations/BlochSphere3D";
import { QSphere3D } from "@/components/visualizations/QSphere3D";
import { SimulationResponse } from "@/types/quantum";

type VisTab =
  | "probabilities"
  | "explanation"
  | "code"
  | "counts"
  | "statevector"
  | "bloch"
  | "qsphere"
  | "stats";

export function SimulationResultsPanel({
  simulation,
  loading,
  collapsed,
  onToggleCollapse,
  onExplainCircuit,
  studioMode = "beginner",
}: {
  simulation: SimulationResponse | null;
  loading: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onExplainCircuit?: () => void;
  studioMode?: "beginner" | "advanced";
}) {
  const [activeTab, setActiveTab] = useState<VisTab>("probabilities");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (studioMode === "beginner" && !["probabilities", "explanation", "code"].includes(activeTab)) {
      setActiveTab("probabilities");
    }
  }, [studioMode, activeTab]);

  if (collapsed) {
    return (
      <div className="flex flex-col items-center border-l border-[#E2E8F0] bg-[#FFFFFF] py-3 px-1.5 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand Results"
          className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="mt-4 [writing-mode:vertical-rl] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
          Results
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
      pct: Number(((simulation?.sampled_probabilities[k] || 0) * 100).toFixed(2)),
    }));

  const beginnerTabs: { id: VisTab; label: string }[] = [
    { id: "probabilities", label: "Results" },
    { id: "explanation", label: "Explanation" },
    { id: "code", label: "Code" },
  ];

  const advancedTabs: { id: VisTab; label: string }[] = [
    { id: "probabilities", label: "Results" },
    { id: "explanation", label: "Explanation" },
    { id: "code", label: "Code" },
    { id: "counts", label: "Counts" },
    { id: "statevector", label: "Statevector" },
    { id: "bloch", label: "Bloch" },
    { id: "qsphere", label: "Q-Sphere" },
    { id: "stats", label: "Stats" },
  ];

  const tabs = studioMode === "beginner" ? beginnerTabs : advancedTabs;

  return (
    <aside className="flex w-full lg:w-[370px] xl:w-[400px] shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-[#E2E8F0] bg-[#FFFFFF] dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-3.5 py-2.5 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse Results Panel"
            className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div>
            <h2 className="text-[13px] font-semibold text-[#0F172A] dark:text-white">
              Simulation Output
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-slate-400">
              {loading
                ? "Running Qiskit Aer..."
                : simulation?.stats
                ? `${simulation.stats.shots} shots • ${simulation.stats.execution_time_ms} ms`
                : "Ready"}
            </p>
          </div>
        </div>

        {onExplainCircuit && (
          <button
            type="button"
            onClick={onExplainCircuit}
            className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2FF] px-2.5 py-1.5 text-[12px] font-semibold text-[#4F46E5] hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ask Tutor
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[#E2E8F0] px-2.5 py-2 dark:border-slate-800">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
              activeTab === t.id
                ? "bg-[#4F46E5] text-white font-semibold"
                : "text-[#64748B] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {simulation && !simulation.valid && (
          <div className="rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/5 p-3 text-xs text-[#DC2626] space-y-1">
            <div className="font-semibold">Circuit Validation Error</div>
            {simulation.errors.map((err, i) => (
              <div key={i}>• {err}</div>
            ))}
          </div>
        )}

        {simulation?.valid && activeTab === "probabilities" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[12px] text-[#64748B] dark:text-slate-400">
              <span>Measurement Probabilities</span>
              <span className="font-mono text-[11px] text-[#4F46E5] dark:text-indigo-400">
                |q{Math.max(0, (simulation.stats?.num_qubits || 1) - 1)}…q0⟩ (rightmost = q0)
              </span>
            </div>
            <div className="h-56 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 dark:border-slate-800 dark:bg-slate-950">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={probChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                  <XAxis dataKey="state" tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748B" }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0F172A",
                      borderColor: "#334155",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="exactPct" name="Expected (%)" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="sampledPct" name="Sampled (%)" fill="#16A34A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="max-h-48 overflow-y-auto rounded-lg border border-[#E2E8F0] dark:border-slate-800">
              <table className="w-full text-left text-[12px]">
                <thead className="bg-[#F8FAFC] text-[11px] uppercase text-[#64748B] dark:bg-slate-950">
                  <tr>
                    <th className="px-2.5 py-1.5">Outcome</th>
                    <th className="px-2.5 py-1.5">Expected</th>
                    <th className="px-2.5 py-1.5">Sampled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800 font-mono text-[12px]">
                  {probChartData.map((row) => (
                    <tr key={row.rawKey}>
                      <td className="px-2.5 py-1.5 font-semibold text-[#4F46E5] dark:text-indigo-400">
                        {row.state}
                      </td>
                      <td className="px-2.5 py-1.5">{row.exactPct.toFixed(1)}%</td>
                      <td className="px-2.5 py-1.5">{row.sampledPct.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {simulation?.valid && activeTab === "explanation" && (
          <div className="space-y-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-2">
              <div className="text-[13px] font-semibold text-[#4F46E5] dark:text-indigo-300">
                What This Circuit Did
              </div>
              <p className="text-[14px] leading-relaxed text-[#0F172A] dark:text-slate-200">
                {simulation.beginner_explanation || "Run the simulation to see a plain-English summary."}
              </p>
            </div>
            {onExplainCircuit && (
              <button
                type="button"
                onClick={onExplainCircuit}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
              >
                <Sparkles className="h-4 w-4" /> Get Detailed Explanation from AI Tutor
              </button>
            )}
          </div>
        )}

        {simulation?.valid && activeTab === "code" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#64748B]">Generated Qiskit Python Code</span>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(simulation.qiskit_code);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2.5 py-1 text-[12px] font-medium hover:bg-slate-50 dark:border-slate-700"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="max-h-80 overflow-auto rounded-lg border border-[#E2E8F0] bg-[#0F172A] p-3 font-mono text-[12px] text-slate-100 dark:border-slate-700">
              <pre className="whitespace-pre-wrap">{simulation.qiskit_code}</pre>
            </div>
          </div>
        )}

        {simulation?.valid && activeTab === "counts" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Shot Counts</span>
              <span className="font-mono font-semibold text-[#4F46E5]">
                Total Shots: {simulation.stats?.shots ?? 0}
              </span>
            </div>
            <div className="h-56 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 dark:border-slate-800 dark:bg-slate-950">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={countChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                  <XAxis dataKey="state" tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0F172A",
                      borderColor: "#334155",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                  />
                  <Bar dataKey="count" name="Observed Counts" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {simulation?.valid && activeTab === "statevector" && (
          <div className="space-y-3">
            {simulation.statevector_note && (
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[12px] text-[#64748B] dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                {simulation.statevector_note}
              </div>
            )}
            <div className="max-h-[420px] overflow-y-auto rounded-lg border border-[#E2E8F0] dark:border-slate-800">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-[#F8FAFC] text-[10px] uppercase text-[#64748B] dark:bg-slate-950">
                  <tr>
                    <th className="px-2 py-1.5">Basis</th>
                    <th className="px-2 py-1.5">Amplitude</th>
                    <th className="px-2 py-1.5">Phase</th>
                    <th className="px-2 py-1.5">Prob</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800 font-mono">
                  {simulation.statevector
                    .filter((s) => simulation.statevector.length <= 16 || s.probability > 1e-6)
                    .map((amp) => {
                      const sign = amp.imag >= 0 ? "+" : "-";
                      return (
                        <tr key={amp.basis_state}>
                          <td className="px-2 py-1.5 font-semibold text-[#4F46E5]">|{amp.basis_state}⟩</td>
                          <td className="px-2 py-1.5">
                            {amp.real.toFixed(3)} {sign} {Math.abs(amp.imag).toFixed(3)}i
                          </td>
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
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="text-[#64748B]">Qubits / Clbits</div>
                <div className="mt-0.5 text-lg font-bold font-mono text-[#4F46E5]">
                  {simulation.stats.num_qubits} / {simulation.stats.num_clbits}
                </div>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="text-[#64748B]">Circuit Depth</div>
                <div className="mt-0.5 text-lg font-bold font-mono text-[#0F172A] dark:text-white">
                  {simulation.stats.depth}
                </div>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="text-[#64748B]">Total Gates</div>
                <div className="mt-0.5 text-lg font-bold font-mono text-[#16A34A]">
                  {simulation.stats.total_gates}
                </div>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="text-[#64748B]">Runtime</div>
                <div className="mt-0.5 text-lg font-bold font-mono text-[#0F172A] dark:text-white">
                  {simulation.stats.execution_time_ms} ms
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-800/50 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Entanglement Detected</span>
                <span className={`font-semibold ${simulation.stats.has_entanglement ? "text-[#16A34A]" : "text-[#64748B]"}`}>
                  {simulation.stats.has_entanglement ? "Yes" : "No"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Shots</span>
                <span className="font-mono font-semibold">{simulation.stats.shots}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
