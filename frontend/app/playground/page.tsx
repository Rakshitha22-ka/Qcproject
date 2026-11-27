"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Atom, FlaskConical, RefreshCw } from "lucide-react";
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
  { id: 1, title: "1. Meet Your First Qubit", objective: "Compare a classical 0/1 switch against a continuous quantum qubit blend." },
  { id: 2, title: "2. Create Superposition", objective: "Apply Hadamard (H) once to get 50/50 probabilities, then twice to interfere back to |0⟩." },
  { id: 3, title: "3. Flip a Qubit (X Gate)", objective: "Use real Qiskit simulation to observe Pauli-X flipping |0⟩ → |1⟩." },
  { id: 4, title: "4. Explore Quantum Measurement", objective: "Fire single and batched shots to see random collapse converge toward Born's rule." },
  { id: 5, title: "5. Rotate a Qubit (RX / RY / RZ)", objective: "Steer a qubit smoothly around the 3D Bloch sphere using real Qiskit rotations." },
  { id: 6, title: "6. Create Entanglement", objective: "Build a real 2-qubit Bell state with H + CNOT and test correlated measurements." },
  { id: 7, title: "7. Explore Quantum Interference", objective: "Control relative phase φ inside H → P(φ) → H to steer destructive cancellation." },
];

export default function QuantumPlaygroundPage() {
  const router = useRouter();
  const [activeId, setActiveId] = useState(1);

  // State for Experiment 3 (Flip a Qubit via real Qiskit)
  const [flipCount, setFlipCount] = useState(0);
  const [flipSim, setFlipSim] = useState<SimulationResponse | null>(null);

  // State for Experiment 5 (RX / RY / RZ real Qiskit Bloch rotations)
  const [rxDeg, setRxDeg] = useState(0);
  const [ryDeg, setRyDeg] = useState(60);
  const [rzDeg, setRzDeg] = useState(45);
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
      title="Quantum Playground"
      subtitle="7 interactive beginner experiments backed by QCTutor's real Qiskit simulation engine"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Experiment Picker */}
        <aside className="lg:col-span-4 space-y-2">
          {EXPERIMENTS.map((exp) => (
            <button
              key={exp.id}
              type="button"
              onClick={() => setActiveId(exp.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                activeId === exp.id
                  ? "border-sky-500 bg-sky-500/10 shadow"
                  : "border-slate-200 bg-white hover:border-sky-400 dark:border-navy-800 dark:bg-navy-900"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold">
                <FlaskConical className={`h-4 w-4 ${activeId === exp.id ? "text-sky-400" : "text-slate-400"}`} />
                {exp.title}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{exp.objective}</p>
            </button>
          ))}
        </aside>

        {/* Active Experiment Stage */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
            <div>
              <h2 className="text-lg font-bold">{activeExp.title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-300">{activeExp.objective}</p>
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-500"
            >
              <Atom className="h-4 w-4" /> Open in Circuit Studio
            </button>
          </div>

          {activeId === 1 && <ClassicalVsQubitWidget />}
          {activeId === 2 && <SuperpositionExperimentWidget />}

          {activeId === 3 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold">Flip a Qubit with Qiskit Pauli-X</h4>
                  <p className="text-xs text-slate-500">Click &ldquo;Add X Gate&rdquo; to execute real Qiskit simulations with 0, 1, 2, or 3 sequential X gates!</p>
                </div>
                <button
                  type="button"
                  onClick={() => runRealXFlip(0)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-navy-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => runRealXFlip(flipCount + 1)}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500"
                >
                  Apply Pauli-X ({flipCount} applied)
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-navy-800 dark:bg-navy-950">
                  <div className="font-mono text-sky-400 font-bold">P(|0⟩)</div>
                  <div className="mt-1 text-xl font-mono font-bold">
                    {(((flipSim?.theoretical_probabilities["0"] ?? 1) * 100)).toFixed(0)}%
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-navy-800 dark:bg-navy-950">
                  <div className="font-mono text-violet-400 font-bold">P(|1⟩)</div>
                  <div className="mt-1 text-xl font-mono font-bold">
                    {(((flipSim?.theoretical_probabilities["1"] ?? 0) * 100)).toFixed(0)}%
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                <strong>Key Takeaway:</strong> {flipSim?.beginner_explanation || "An odd number of X gates gives |1⟩; an even number cancels out back to |0⟩ (X² = I)!"}
              </div>
            </div>
          )}

          {activeId === 4 && <MeasurementLabWidget />}

          {activeId === 5 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold">Continuous RX / RY / RZ Qiskit Rotation Lab</h4>
                  <p className="text-xs text-slate-500">Adjust the three rotation sliders and simulate live on Qiskit Aer.</p>
                </div>
                <button
                  type="button"
                  onClick={() => runRealRotation(0, 0, 0)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-navy-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
              <div className="grid gap-5 md:grid-cols-12 items-center">
                <div className="md:col-span-6 space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <span>RX({rxDeg}°)</span>
                      <span className="font-mono text-sky-400">{rxDeg}°</span>
                    </div>
                    <input type="range" min={0} max={360} value={rxDeg} onChange={(e) => runRealRotation(Number(e.target.value), ryDeg, rzDeg)} className="w-full accent-sky-500" />
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <span>RY({ryDeg}°)</span>
                      <span className="font-mono text-amber-400">{ryDeg}°</span>
                    </div>
                    <input type="range" min={0} max={360} value={ryDeg} onChange={(e) => runRealRotation(rxDeg, Number(e.target.value), rzDeg)} className="w-full accent-amber-500" />
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <span>RZ({rzDeg}°)</span>
                      <span className="font-mono text-purple-400">{rzDeg}°</span>
                    </div>
                    <input type="range" min={0} max={360} value={rzDeg} onChange={(e) => runRealRotation(rxDeg, ryDeg, Number(e.target.value))} className="w-full accent-purple-500" />
                  </div>
                  {rotSim && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-navy-800 dark:bg-navy-950 font-mono">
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
