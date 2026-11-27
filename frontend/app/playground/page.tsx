"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Atom, ChevronDown, FlaskConical, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { BlochSphere3D } from "@/components/visualizations/BlochSphere3D";
import { ClassicalVsQubitWidget } from "@/components/visualizations/educational/ClassicalVsQubitWidget";
import { EntanglementBellWidget } from "@/components/visualizations/educational/EntanglementBellWidget";
import { InterferenceWaveWidget } from "@/components/visualizations/educational/InterferenceWaveWidget";
import { MeasurementLabWidget } from "@/components/visualizations/educational/MeasurementLabWidget";
import { SuperpositionExperimentWidget } from "@/components/visualizations/educational/SuperpositionExperimentWidget";
import { apiRequest } from "@/lib/api";
import { CircuitDefinition, SimulationResponse } from "@/types/quantum";

const EXPERIMENTS = [
  { id: 1, title: "1. Meet Your First Qubit", objective: "Compare a regular 0/1 light switch against a blendable quantum bit." },
  { id: 2, title: "2. Create Superposition", objective: "Put a qubit into a 50/50 split with H, then see two H gates return |0⟩." },
  { id: 3, title: "3. Flip a Qubit (X Gate)", objective: "Use Qiskit to flip a qubit between |0⟩ and |1⟩." },
  { id: 4, title: "4. Explore Measurement", objective: "Measure one shot at a time or many shots to see randomness average out." },
  { id: 5, title: "5. Rotate a Qubit", objective: "Tilt a qubit smoothly on the 3D sphere and watch its odds change." },
  { id: 6, title: "6. Create Entanglement", objective: "Link two qubits together so their measurements always agree." },
  { id: 7, title: "7. Explore Interference", objective: "Adjust phase between two Hadamards to steer which outcome cancels out." },
];

export default function QuantumPlaygroundPage() {
  const router = useRouter();
  const [activeId, setActiveId] = useState(1);

  const [flipCount, setFlipCount] = useState(0);
  const [flipSim, setFlipSim] = useState<SimulationResponse | null>(null);

  const [rxDeg, setRxDeg] = useState(0);
  const [ryDeg, setRyDeg] = useState(60);
  const [rzDeg, setRzDeg] = useState(0);
  const [rotSim, setRotSim] = useState<SimulationResponse | null>(null);

  const openCircuitInStudio = (circ: CircuitDefinition) => {
    window.sessionStorage.setItem("qctutor_studio_circuit", JSON.stringify(circ));
    router.push("/studio?loadSession=1");
  };

  const runRealXFlip = async (nextFlips: number) => {
    setFlipCount(nextFlips);
    const ops = Array.from({ length: nextFlips }, (_, i) => ({
      id: `pg-x-${i}`,
      gate: "X" as const,
      column: i,
      targets: [0],
      controls: [],
    }));
    const res = await apiRequest<SimulationResponse>("/quantum/simulate", {
      method: "POST",
      body: JSON.stringify({
        circuit: { num_qubits: 1, num_clbits: 1, operations: ops },
        shots: 512,
      }),
    });
    setFlipSim(res);
  };

  const runRealRotation = async (rx: number, ry: number, rz: number) => {
    setRxDeg(rx);
    setRyDeg(ry);
    setRzDeg(rz);
    const ops = [
      { id: "pg-rx", gate: "RX" as const, column: 0, targets: [0], controls: [], params: { expression: String(rx), unit: "deg" as const } },
      { id: "pg-ry", gate: "RY" as const, column: 1, targets: [0], controls: [], params: { expression: String(ry), unit: "deg" as const } },
      { id: "pg-rz", gate: "RZ" as const, column: 2, targets: [0], controls: [], params: { expression: String(rz), unit: "deg" as const } },
    ];
    const res = await apiRequest<SimulationResponse>("/quantum/simulate", {
      method: "POST",
      body: JSON.stringify({
        circuit: { num_qubits: 1, num_clbits: 1, operations: ops },
        shots: 512,
      }),
    });
    setRotSim(res);
  };

  const activeExp = EXPERIMENTS.find((e) => e.id === activeId)!;

  return (
    <AppShell
      title="Learn"
      subtitle="Try bite-sized interactive experiments powered by Qiskit"
      actions={
        <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 dark:border-slate-700 dark:bg-slate-800">
          <Link
            href="/learning"
            className="rounded-md px-3 py-1.5 text-[13px] font-medium text-[#64748B] hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white"
          >
            Lessons
          </Link>
          <Link
            href="/playground"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#4F46E5] px-3 py-1.5 text-[13px] font-semibold text-white"
          >
            <FlaskConical className="h-3.5 w-3.5" /> Playground
          </Link>
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Clean Experiment Selector */}
        <aside className="lg:col-span-4 space-y-2">
          {EXPERIMENTS.map((exp) => (
            <button
              key={exp.id}
              type="button"
              onClick={() => setActiveId(exp.id)}
              className={`w-full rounded-xl border p-4 text-left transition-colors ${
                activeId === exp.id
                  ? "border-[#4F46E5] bg-[#EEF2FF] dark:bg-indigo-500/15"
                  : "border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#4F46E5]/60 dark:border-slate-800 dark:bg-slate-900"
              }`}
            >
              <div
                className={`text-[15px] font-semibold ${
                  activeId === exp.id ? "text-[#4F46E5] dark:text-indigo-300" : "text-[#0F172A] dark:text-white"
                }`}
              >
                {exp.title}
              </div>
              <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">{exp.objective}</p>
            </button>
          ))}
        </aside>

        {/* Active Experiment Stage */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="text-[20px] font-semibold text-[#0F172A] dark:text-white">{activeExp.title}</h2>
              <p className="mt-0.5 text-[14px] text-[#64748B] dark:text-slate-300">{activeExp.objective}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (activeId === 2) {
                  openCircuitInStudio({
                    num_qubits: 1,
                    num_clbits: 1,
                    name: "Playground Superposition",
                    operations: [{ id: "s1", gate: "H", column: 0, targets: [0], controls: [] }],
                  });
                } else if (activeId === 3) {
                  openCircuitInStudio({
                    num_qubits: 1,
                    num_clbits: 1,
                    name: "Playground X Bit Flip",
                    operations: [{ id: "s1", gate: "X", column: 0, targets: [0], controls: [] }],
                  });
                } else if (activeId === 5) {
                  openCircuitInStudio({
                    num_qubits: 1,
                    num_clbits: 1,
                    name: "Playground Rotations",
                    operations: [
                      { id: "r1", gate: "RX", column: 0, targets: [0], controls: [], params: { expression: String(rxDeg), unit: "deg" } },
                      { id: "r2", gate: "RY", column: 1, targets: [0], controls: [], params: { expression: String(ryDeg), unit: "deg" } },
                      { id: "r3", gate: "RZ", column: 2, targets: [0], controls: [], params: { expression: String(rzDeg), unit: "deg" } },
                    ],
                  });
                } else if (activeId === 6) {
                  openCircuitInStudio({
                    num_qubits: 2,
                    num_clbits: 2,
                    name: "Playground Bell Entanglement",
                    operations: [
                      { id: "b1", gate: "H", column: 0, targets: [0], controls: [] },
                      { id: "b2", gate: "CX", column: 1, targets: [1], controls: [0] },
                    ],
                  });
                } else {
                  openCircuitInStudio({
                    num_qubits: 1,
                    num_clbits: 1,
                    name: "Playground Interference",
                    operations: [
                      { id: "i1", gate: "H", column: 0, targets: [0], controls: [] },
                      { id: "i2", gate: "Z", column: 1, targets: [0], controls: [] },
                      { id: "i3", gate: "H", column: 2, targets: [0], controls: [] },
                    ],
                  });
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
            >
              <Atom className="h-4 w-4" /> Open in Circuit Studio
            </button>
          </div>

          {activeId === 1 && <ClassicalVsQubitWidget />}
          {activeId === 2 && <SuperpositionExperimentWidget />}

          {activeId === 3 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
                    Flip a Qubit Using Qiskit
                  </h3>
                  <p className="text-[13px] text-[#64748B] dark:text-slate-400">
                    Each X gate flips the qubit between 0 and 1. Try clicking multiple times.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => runRealXFlip(0)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[13px] font-medium hover:bg-slate-50 dark:border-slate-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
              <button
                type="button"
                onClick={() => runRealXFlip(flipCount + 1)}
                className="rounded-lg bg-[#4F46E5] px-4 py-2 text-[14px] font-semibold text-white hover:bg-indigo-700"
              >
                Apply X Gate ({flipCount} applied)
              </button>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                  <div className="font-mono text-[13px] font-semibold text-[#64748B]">Chance of |0⟩</div>
                  <div className="mt-1 font-mono text-[22px] font-bold text-[#4F46E5] dark:text-indigo-400">
                    {((flipSim?.theoretical_probabilities["0"] ?? 1) * 100).toFixed(0)}%
                  </div>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                  <div className="font-mono text-[13px] font-semibold text-[#64748B]">Chance of |1⟩</div>
                  <div className="mt-1 font-mono text-[22px] font-bold text-[#16A34A]">
                    {((flipSim?.theoretical_probabilities["1"] ?? 0) * 100).toFixed(0)}%
                  </div>
                </div>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-[14px] text-[#0F172A] dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
                <strong>What happened:</strong>{" "}
                {flipSim?.beginner_explanation || "Starting at |0⟩, an odd number of X flips gives |1⟩ while an even number brings it back to |0⟩."}
              </div>
            </div>
          )}

          {activeId === 4 && <MeasurementLabWidget />}

          {activeId === 5 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
                    Tilt a Qubit on the Sphere
                  </h3>
                  <p className="text-[13px] text-[#64748B] dark:text-slate-400">
                    Slide the tilt control and run Qiskit to see how rotation shifts the odds.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => runRealRotation(0, 0, 0)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[13px] font-medium hover:bg-slate-50 dark:border-slate-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
              <div className="grid gap-5 md:grid-cols-12 items-center">
                <div className="md:col-span-6 space-y-4">
                  <div>
                    <div className="flex justify-between text-[14px] font-medium mb-1">
                      <span>Vertical Tilt (RY Angle)</span>
                      <span className="font-mono text-[#4F46E5]">{ryDeg}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      value={ryDeg}
                      onChange={(e) => runRealRotation(rxDeg, Number(e.target.value), rzDeg)}
                      aria-label="Vertical qubit tilt angle RY"
                      className="w-full accent-[#4F46E5]"
                    />
                  </div>

                  <details className="rounded-lg border border-[#E2E8F0] dark:border-slate-800">
                    <summary className="flex cursor-pointer items-center justify-between px-3 py-2 text-[13px] font-medium text-[#64748B]">
                      <span>Advanced Controls (RX & RZ Axes)</span>
                      <ChevronDown className="h-4 w-4" />
                    </summary>
                    <div className="space-y-3 border-t border-[#E2E8F0] p-3 text-[13px] dark:border-slate-800">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span>RX({rxDeg}°)</span>
                          <span className="font-mono text-[#4F46E5]">{rxDeg}°</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={360}
                          value={rxDeg}
                          onChange={(e) => runRealRotation(Number(e.target.value), ryDeg, rzDeg)}
                          className="w-full accent-[#4F46E5]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span>RZ({rzDeg}°)</span>
                          <span className="font-mono text-[#4F46E5]">{rzDeg}°</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={360}
                          value={rzDeg}
                          onChange={(e) => runRealRotation(rxDeg, ryDeg, Number(e.target.value))}
                          className="w-full accent-[#4F46E5]"
                        />
                      </div>
                    </div>
                  </details>

                  {rotSim && (
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[13px] font-mono dark:border-slate-800 dark:bg-slate-800/60">
                      P(0) = {((rotSim.theoretical_probabilities["0"] || 0) * 100).toFixed(1)}% • P(1) ={" "}
                      {((rotSim.theoretical_probabilities["1"] || 0) * 100).toFixed(1)}%
                    </div>
                  )}
                </div>
                <div className="md:col-span-6">
                  <BlochSphere3D vectors={rotSim?.bloch_vectors || []} />
                </div>
              </div>
            </div>
          )}

          {activeId === 6 && <EntanglementBellWidget />}
          {activeId === 7 && <InterferenceWaveWidget />}
        </section>
      </div>
    </AppShell>
  );
}
