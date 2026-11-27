"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  SkipBack,
  SkipForward,
  Sparkles,
  StepForward,
  Trash2,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { ComposerCanvas } from "@/components/circuit-composer/ComposerCanvas";
import { GateLibraryPanel } from "@/components/circuit-composer/GateLibraryPanel";
import { ParameterDialog } from "@/components/circuit-composer/ParameterDialog";
import { RichMarkdown } from "@/components/ui/MathRenderer";
import { useAuth } from "@/components/ui/AuthProvider";
import { SimulationResultsPanel } from "@/components/visualizations/SimulationResultsPanel";
import { apiRequest } from "@/lib/api";
import { GATE_MAP } from "@/lib/gates";
import { parseSafeAngle } from "@/lib/math";
import {
  CircuitDefinition,
  CircuitOperation,
  ExampleCircuit,
  GateType,
  SavedCircuitRecord,
  SimulationResponse,
  StepTraceItem,
  StepTraceResponse,
} from "@/types/quantum";

const SHOT_PRESETS = [100, 512, 1024, 2048, 4096, 8192];

const DEFAULT_CIRCUIT: CircuitDefinition = {
  num_qubits: 2,
  num_clbits: 2,
  name: "Bell State Starter",
  description: "Hadamard on q0 followed by CNOT(q0 → q1) creates maximal entanglement.",
  operations: [
    { id: "init-h", gate: "H", column: 0, targets: [0], controls: [] },
    { id: "init-cx", gate: "CX", column: 1, targets: [1], controls: [0] },
    { id: "init-m0", gate: "MEASURE", column: 2, targets: [0], controls: [], classical_bit: 0 },
    { id: "init-m1", gate: "MEASURE", column: 2, targets: [1], controls: [], classical_bit: 1 },
  ],
};

function newOpId(): string {
  return `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getOccupiedQubitsAtColumn(ops: CircuitOperation[], col: number, excludeId?: string): Set<number> {
  const occupied = new Set<number>();
  for (const op of ops) {
    if (op.id === excludeId || op.column !== col || op.gate === "BARRIER") continue;
    for (const q of [...op.targets, ...op.controls]) {
      occupied.add(q);
    }
  }
  return occupied;
}

export function CircuitStudioWorkspace({
  initialCircuit,
  mode = "studio",
  lockedQubits = false,
  onSubmitChallenge,
  challengeSubmitting = false,
}: {
  initialCircuit?: CircuitDefinition | null;
  mode?: "studio" | "challenge";
  lockedQubits?: boolean;
  onSubmitChallenge?: (circuit: CircuitDefinition) => void;
  challengeSubmitting?: boolean;
}) {
  const { user } = useAuth();
  const [circuit, setCircuit] = useState<CircuitDefinition>(initialCircuit || DEFAULT_CIRCUIT);
  const [historyPast, setHistoryPast] = useState<CircuitDefinition[]>([]);
  const [historyFuture, setHistoryFuture] = useState<CircuitDefinition[]>([]);

  const [numColumns, setNumColumns] = useState<number>(10);
  const [zoom, setZoom] = useState<number>(1);
  const [shots, setShots] = useState<number>(1024);
  const [seedInput, setSeedInput] = useState<string>("42");
  const [autoSim, setAutoSim] = useState<boolean>(true);

  const [armedGate, setArmedGate] = useState<GateType | null>(null);
  const [pendingQubits, setPendingQubits] = useState<number[]>([]);
  const [pendingCol, setPendingCol] = useState<number | null>(null);

  const [selectedOpId, setSelectedOpId] = useState<string | null>(null);
  const [editingOp, setEditingOp] = useState<CircuitOperation | null>(null);
  const [activeDragGate, setActiveDragGate] = useState<GateType | null>(null);

  const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
  const [simLoading, setSimLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [studioMode, setStudioMode] = useState<"beginner" | "advanced">("beginner");

  // Step-through execution animation state
  const [stepMode, setStepMode] = useState(false);
  const [stepTrace, setStepTrace] = useState<StepTraceItem[]>([]);
  const [stepLoading, setStepLoading] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlayingSteps, setIsPlayingSteps] = useState(false);
  const [playSpeed, setPlaySpeed] = useState<0.5 | 1 | 2>(1);

  // Panels & Modals
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [bottomCollapsed, setBottomCollapsed] = useState(false);
  const [codeTab, setCodeTab] = useState<"qiskit" | "openqasm" | "json">("qiskit");
  const [copied, setCopied] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const [examples, setExamples] = useState<ExampleCircuit[]>([]);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [saveDesc, setSaveDesc] = useState("");
  const [saving, setSaving] = useState(false);

  const [showOpenModal, setShowOpenModal] = useState(false);
  const [savedList, setSavedList] = useState<SavedCircuitRecord[]>([]);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importJsonText, setImportJsonText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);

  const [showExplainDrawer, setShowExplainDrawer] = useState(false);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainResult, setExplainResult] = useState<{
    content: string;
    generation_mode: string;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  // Sync external initialCircuit updates (e.g. from lesson or challenge page)
  useEffect(() => {
    if (initialCircuit) {
      setCircuit(initialCircuit);
      const maxCol = initialCircuit.operations.reduce((m, o) => Math.max(m, o.column), 0);
      setNumColumns(Math.max(8, maxCol + 3));
      setHistoryPast([]);
      setHistoryFuture([]);
    }
  }, [initialCircuit]);

  // Fetch curated examples
  useEffect(() => {
    apiRequest<{ examples: ExampleCircuit[] }>("/quantum/examples")
      .then((res) => setExamples(res.examples))
      .catch(() => {});
  }, []);

  const commitCircuit = useCallback(
    (next: CircuitDefinition) => {
      setHistoryPast((prev) => [...prev.slice(-39), circuit]);
      setHistoryFuture([]);
      setCircuit(next);
      const maxCol = next.operations.reduce((m, o) => Math.max(m, o.column), -1);
      if (maxCol >= numColumns - 1) {
        setNumColumns(Math.min(64, maxCol + 3));
      }
    },
    [circuit, numColumns]
  );

  const handleUndo = useCallback(() => {
    if (!historyPast.length) return;
    const prev = historyPast[historyPast.length - 1];
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [circuit, ...f]);
    setCircuit(prev);
  }, [historyPast, circuit]);

  const handleRedo = useCallback(() => {
    if (!historyFuture.length) return;
    const next = historyFuture[0];
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p, circuit]);
    setCircuit(next);
  }, [historyFuture, circuit]);

  const runSimulation = useCallback(
    async (targetCircuit: CircuitDefinition, saveRun = false) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;
      setSimLoading(true);

      const parsedSeed = seedInput.trim() ? Number(seedInput) : null;
      try {
        const res = await apiRequest<SimulationResponse>("/quantum/simulate", {
          method: "POST",
          signal: controller.signal,
          body: JSON.stringify({
            circuit: targetCircuit,
            shots,
            seed: parsedSeed !== null && Number.isInteger(parsedSeed) && parsedSeed >= 0 ? parsedSeed : null,
            include_statevector: true,
            include_bloch: true,
            include_qsphere: true,
            save_run: saveRun,
          }),
        });
        setSimulation(res);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setStatusMessage((err as Error).message || "Simulation failed");
        }
      } finally {
        if (abortRef.current === controller) {
          setSimLoading(false);
        }
      }
    },
    [shots, seedInput]
  );

  // Debounced automatic simulation
  useEffect(() => {
    if (!autoSim) return;
    const timer = setTimeout(() => {
      runSimulation(circuit, false);
    }, 320);
    return () => clearTimeout(timer);
  }, [circuit, shots, autoSim, runSimulation]);

  // Reset stale step-through animation when circuit changes
  useEffect(() => {
    setIsPlayingSteps(false);
    setStepMode(false);
    setStepTrace([]);
    setStepIndex(0);
  }, [circuit]);

  // Step-through playback timer
  useEffect(() => {
    if (!stepMode || !isPlayingSteps || stepTrace.length === 0) return;
    if (stepIndex >= stepTrace.length - 1) {
      setIsPlayingSteps(false);
      return;
    }
    const delayMs = playSpeed === 2 ? 650 : playSpeed === 0.5 ? 2200 : 1200;
    const timer = setTimeout(() => {
      setStepIndex((idx) => Math.min(stepTrace.length - 1, idx + 1));
    }, delayMs);
    return () => clearTimeout(timer);
  }, [stepMode, isPlayingSteps, stepIndex, stepTrace.length, playSpeed]);

  const handleToggleStepMode = useCallback(async () => {
    if (stepMode) {
      setIsPlayingSteps(false);
      setStepMode(false);
      return;
    }
    setStepLoading(true);
    try {
      if (!simulation) {
        void runSimulation(circuit, false);
      }
      const res = await apiRequest<StepTraceResponse>("/quantum/step-trace", {
        method: "POST",
        body: JSON.stringify(circuit),
      });
      if (!res.valid || !res.steps.length) {
        setStatusMessage(res.errors[0] || "Unable to compute step-by-step trace for this circuit.");
        return;
      }
      setStepTrace(res.steps);
      setStepIndex(0);
      setStepMode(true);
      setIsPlayingSteps(res.steps.length > 1);
    } catch (err) {
      setStatusMessage((err as Error).message || "Step-through trace failed.");
    } finally {
      setStepLoading(false);
    }
  }, [stepMode, simulation, runSimulation, circuit]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (editingOp || showSaveModal || showOpenModal || showImportModal) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        runSimulation(circuit, Boolean(user));
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedOpId) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") return;
        e.preventDefault();
        commitCircuit({
          ...circuit,
          operations: circuit.operations.filter((o) => o.id !== selectedOpId),
        });
        setSelectedOpId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    editingOp,
    showSaveModal,
    showOpenModal,
    showImportModal,
    selectedOpId,
    circuit,
    user,
    handleUndo,
    handleRedo,
    runSimulation,
    commitCircuit,
  ]);

  const placeNewGateAt = useCallback(
    (gate: GateType, column: number, qubit: number, secondQubit?: number, thirdQubit?: number) => {
      const meta = GATE_MAP[gate];
      const occupied = getOccupiedQubitsAtColumn(circuit.operations, column);

      if (gate !== "BARRIER" && occupied.has(qubit)) {
        setStatusMessage(`Slot (t${column}, q${qubit}) is already occupied.`);
        return;
      }

      if (gate === "BARRIER") {
        const targets = Array.from({ length: circuit.num_qubits }, (_, i) => i);
        const newOp: CircuitOperation = { id: newOpId(), gate, column, targets, controls: [] };
        commitCircuit({ ...circuit, operations: [...circuit.operations, newOp] });
        setStatusMessage(null);
        return;
      }

      if (meta.numControls === 0 && meta.numTargets === 1) {
        const expr = meta.defaultAngleExpr || "pi/2";
        const parsed = meta.isParameterized ? parseSafeAngle(expr, "rad") : null;
        const newOp: CircuitOperation = {
          id: newOpId(),
          gate,
          column,
          targets: [qubit],
          controls: [],
          params: meta.isParameterized
            ? { angle: parsed?.radians ?? Math.PI / 2, expression: expr, unit: "rad" }
            : undefined,
          classical_bit: gate === "MEASURE" ? Math.min(qubit, Math.max(0, circuit.num_clbits - 1)) : undefined,
        };
        commitCircuit({ ...circuit, operations: [...circuit.operations, newOp] });
        setSelectedOpId(newOp.id);
        setStatusMessage(null);
        if (meta.isParameterized) {
          setEditingOp(newOp);
        }
        return;
      }

      // Multi-qubit gate (CX, CY, CZ, CH, SWAP, CCX)
      if (circuit.num_qubits < meta.numControls + meta.numTargets) {
        setStatusMessage(`${meta.name} requires at least ${meta.numControls + meta.numTargets} qubits.`);
        return;
      }

      if (meta.numControls === 1 && meta.numTargets === 1) {
        const target =
          secondQubit !== undefined
            ? secondQubit
            : Array.from({ length: circuit.num_qubits }, (_, q) => q).find((q) => q !== qubit && !occupied.has(q));
        if (target === undefined || target === qubit || occupied.has(target)) {
          setStatusMessage(`No free partner qubit at column t${column} for ${meta.name}.`);
          return;
        }
        const newOp: CircuitOperation = {
          id: newOpId(),
          gate,
          column,
          controls: [qubit],
          targets: [target],
        };
        commitCircuit({ ...circuit, operations: [...circuit.operations, newOp] });
        setSelectedOpId(newOp.id);
        setStatusMessage(null);
        return;
      }

      if (gate === "SWAP") {
        const partner =
          secondQubit !== undefined
            ? secondQubit
            : Array.from({ length: circuit.num_qubits }, (_, q) => q).find((q) => q !== qubit && !occupied.has(q));
        if (partner === undefined || partner === qubit || occupied.has(partner)) {
          setStatusMessage(`No free partner qubit at column t${column} for SWAP.`);
          return;
        }
        const newOp: CircuitOperation = {
          id: newOpId(),
          gate,
          column,
          controls: [],
          targets: [qubit, partner],
        };
        commitCircuit({ ...circuit, operations: [...circuit.operations, newOp] });
        setSelectedOpId(newOp.id);
        setStatusMessage(null);
        return;
      }

      if (gate === "CCX") {
        const freeOthers = Array.from({ length: circuit.num_qubits }, (_, q) => q).filter(
          (q) => q !== qubit && !occupied.has(q)
        );
        const c2 = secondQubit ?? freeOthers[0];
        const tgt = thirdQubit ?? freeOthers.find((q) => q !== c2);
        if (c2 === undefined || tgt === undefined || new Set([qubit, c2, tgt]).size < 3 || occupied.has(c2) || occupied.has(tgt)) {
          setStatusMessage(`Toffoli (CCX) requires 3 distinct free qubits in column t${column}.`);
          return;
        }
        const newOp: CircuitOperation = {
          id: newOpId(),
          gate,
          column,
          controls: [qubit, c2],
          targets: [tgt],
        };
        commitCircuit({ ...circuit, operations: [...circuit.operations, newOp] });
        setSelectedOpId(newOp.id);
        setStatusMessage(null);
      }
    },
    [circuit, commitCircuit]
  );

  const handleSlotClick = (column: number, qubit: number) => {
    if (!armedGate) {
      setSelectedOpId(null);
      return;
    }
    const meta = GATE_MAP[armedGate];
    const totalNeeded = armedGate === "BARRIER" ? 1 : meta.numControls + meta.numTargets;

    if (totalNeeded === 1) {
      placeNewGateAt(armedGate, column, qubit);
      return;
    }

    // Guided multi-qubit click placement
    if (pendingCol === null || pendingCol !== column) {
      setPendingCol(column);
      setPendingQubits([qubit]);
      return;
    }
    if (pendingQubits.includes(qubit)) return;

    const nextPending = [...pendingQubits, qubit];
    if (nextPending.length < totalNeeded) {
      setPendingQubits(nextPending);
      return;
    }

    placeNewGateAt(armedGate, column, nextPending[0], nextPending[1], nextPending[2]);
    setPendingQubits([]);
    setPendingCol(null);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as { source?: string; gate?: GateType; operation?: CircuitOperation } | undefined;
    if (data?.source === "palette" && data.gate) {
      setActiveDragGate(data.gate);
    } else if (data?.source === "operation" && data.operation) {
      setActiveDragGate(data.operation.gate);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragGate(null);
    const overData = event.over?.data.current as { column?: number; qubit?: number } | undefined;
    if (!overData || overData.column === undefined || overData.qubit === undefined) return;

    const activeData = event.active.data.current as {
      source?: string;
      gate?: GateType;
      operation?: CircuitOperation;
    } | undefined;

    if (activeData?.source === "palette" && activeData.gate) {
      placeNewGateAt(activeData.gate, overData.column, overData.qubit);
      return;
    }

    if (activeData?.source === "operation" && activeData.operation) {
      const op = activeData.operation;
      const occupied = getOccupiedQubitsAtColumn(circuit.operations, overData.column, op.id);
      if (op.controls.length === 0 && op.targets.length === 1) {
        if (op.gate !== "BARRIER" && occupied.has(overData.qubit)) {
          setStatusMessage(`Slot (t${overData.column}, q${overData.qubit}) is occupied.`);
          return;
        }
        const moved: CircuitOperation = {
          ...op,
          column: overData.column,
          targets: op.gate === "BARRIER" ? op.targets : [overData.qubit],
        };
        commitCircuit({
          ...circuit,
          operations: circuit.operations.map((o) => (o.id === op.id ? moved : o)),
        });
      } else {
        // Move entire multi-qubit gate to target column while keeping qubit roles if free
        const allQ = [...op.controls, ...op.targets];
        if (allQ.some((q) => occupied.has(q))) {
          setStatusMessage(`Cannot move ${op.gate} to column t${overData.column}: qubits occupied.`);
          return;
        }
        const moved: CircuitOperation = { ...op, column: overData.column };
        commitCircuit({
          ...circuit,
          operations: circuit.operations.map((o) => (o.id === op.id ? moved : o)),
        });
      }
    }
  };

  const handleAddQubit = () => {
    if (circuit.num_qubits >= 8 || lockedQubits) return;
    const nextQ = circuit.num_qubits + 1;
    commitCircuit({
      ...circuit,
      num_qubits: nextQ,
      num_clbits: Math.max(circuit.num_clbits, nextQ),
    });
  };

  const handleRemoveQubit = () => {
    if (circuit.num_qubits <= 1 || lockedQubits) return;
    const nextQ = circuit.num_qubits - 1;
    const filteredOps = circuit.operations.filter((op) =>
      [...op.targets, ...op.controls].every((q) => q < nextQ)
    );
    commitCircuit({
      ...circuit,
      num_qubits: nextQ,
      num_clbits: Math.min(circuit.num_clbits, nextQ),
      operations: filteredOps,
    });
  };

  const handleSaveCircuit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveName.trim()) return;
    setSaving(true);
    try {
      await apiRequest("/circuits", {
        method: "POST",
        body: JSON.stringify({
          name: saveName.trim(),
          description: saveDesc.trim(),
          circuit: { ...circuit, name: saveName.trim(), description: saveDesc.trim() },
        }),
      });
      setShowSaveModal(false);
      setStatusMessage(`Saved "${saveName.trim()}" to your circuits library.`);
    } catch (err) {
      setStatusMessage((err as Error).message || "Failed to save circuit.");
    } finally {
      setSaving(false);
    }
  };

  const handleOpenSavedModal = async () => {
    if (!user) {
      setStatusMessage("Sign in to open your saved circuits.");
      return;
    }
    try {
      const res = await apiRequest<{ circuits: SavedCircuitRecord[] }>("/circuits");
      setSavedList(res.circuits);
      setShowOpenModal(true);
    } catch (err) {
      setStatusMessage((err as Error).message || "Could not load saved circuits.");
    }
  };

  const handleExplainCircuit = async () => {
    setShowExplainDrawer(true);
    setExplainLoading(true);
    try {
      const res = await apiRequest<{ content: string; generation_mode: string }>("/tutor/explain-circuit", {
        method: "POST",
        body: JSON.stringify({
          circuit,
          simulation,
          mode: user?.preferred_tutor_mode || "beginner",
        }),
      });
      setExplainResult(res);
    } catch (err) {
      setExplainResult({
        content: `Error explaining circuit: ${(err as Error).message}`,
        generation_mode: "error",
      });
    } finally {
      setExplainLoading(false);
    }
  };

  const activeCodeText = useMemo(() => {
    if (codeTab === "json") return JSON.stringify(circuit, null, 2);
    if (codeTab === "openqasm") return simulation?.openqasm_code || "// Run simulation to generate OpenQASM";
    return simulation?.qiskit_code || "# Run simulation to generate Qiskit Python code";
  }, [codeTab, circuit, simulation]);

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(activeCodeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadCode = () => {
    const ext = codeTab === "qiskit" ? "py" : codeTab === "openqasm" ? "qasm" : "json";
    const blob = new Blob([activeCodeText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(circuit.name || "qctutor-circuit").toLowerCase().replace(/\s+/g, "-")}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(importJsonText) as CircuitDefinition;
      if (!parsed || typeof parsed.num_qubits !== "number" || !Array.isArray(parsed.operations)) {
        setImportError("JSON must contain numeric 'num_qubits' and an 'operations' array.");
        return;
      }
      commitCircuit(parsed);
      setShowImportModal(false);
      setImportError(null);
    } catch {
      setImportError("Invalid JSON syntax.");
    }
  };

  return (
    <div
      className={`flex flex-col border border-[#E2E8F0] bg-[#FFFFFF] dark:border-slate-800 dark:bg-slate-900 ${
        fullscreen ? "fixed inset-0 z-50" : "rounded-xl overflow-hidden min-h-[740px]"
      }`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          {/* Beginner / Advanced Mode Toggle */}
          <div className="flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setStudioMode("beginner")}
              className={`rounded-md px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                studioMode === "beginner"
                  ? "bg-[#4F46E5] text-white"
                  : "text-[#64748B] hover:text-[#0F172A] dark:text-slate-300"
              }`}
            >
              Beginner
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("advanced")}
              className={`rounded-md px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                studioMode === "advanced"
                  ? "bg-[#4F46E5] text-white"
                  : "text-[#64748B] hover:text-[#0F172A] dark:text-slate-300"
              }`}
            >
              Advanced
            </button>
          </div>

          {mode === "studio" && studioMode === "advanced" && (
            <>
              <button
                type="button"
                onClick={() => {
                  commitCircuit({ num_qubits: 2, num_clbits: 2, name: "New Circuit", operations: [] });
                  setSelectedOpId(null);
                }}
                title="New empty circuit"
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <FilePlus2 className="h-3.5 w-3.5" /> New
              </button>
              <button
                type="button"
                onClick={handleOpenSavedModal}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <FolderOpen className="h-3.5 w-3.5" /> Open
              </button>
            </>
          )}

          {mode === "studio" && (
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  setStatusMessage("Please sign in to save circuits.");
                  return;
                }
                setSaveName(circuit.name || "My Quantum Circuit");
                setSaveDesc(circuit.description || "");
                setShowSaveModal(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <Save className="h-3.5 w-3.5" /> Save
            </button>
          )}

          {studioMode === "advanced" && (
            <>
              <button
                type="button"
                onClick={handleUndo}
                disabled={!historyPast.length}
                title="Undo (Ctrl+Z)"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!historyFuture.length}
                title="Redo (Ctrl+Y)"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Redo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  commitCircuit({ ...circuit, operations: [] });
                  setSelectedOpId(null);
                }}
                title="Clear all gates"
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-xs font-medium hover:bg-red-50 hover:text-[#DC2626] dark:border-slate-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              commitCircuit(initialCircuit || DEFAULT_CIRCUIT);
              setSelectedOpId(null);
            }}
            title="Reset circuit"
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>

          {!lockedQubits && (
            <>
              {studioMode === "advanced" && (
                <button
                  type="button"
                  onClick={handleRemoveQubit}
                  disabled={circuit.num_qubits <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  - Qubit
                </button>
              )}
              <button
                type="button"
                onClick={handleAddQubit}
                disabled={circuit.num_qubits >= 8}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" /> Add Qubit
              </button>
            </>
          )}

          {mode === "studio" && examples.length > 0 && (
            <select
              aria-label="Load example quantum circuit"
              defaultValue=""
              onChange={(e) => {
                const chosen = examples.find((ex) => ex.slug === e.target.value);
                if (chosen) {
                  commitCircuit(chosen.circuit);
                  setStatusMessage(`Loaded example: ${chosen.title} — ${chosen.summary}`);
                }
                e.target.value = "";
              }}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="" disabled>
                Examples ({examples.length})
              </option>
              {examples.map((ex) => (
                <option key={ex.slug} value={ex.slug}>
                  {ex.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Simulation Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {studioMode === "advanced" && (
            <>
              <div className="flex items-center gap-1 text-xs">
                <span className="text-[#64748B]">Shots:</span>
                <select
                  aria-label="Simulation shots"
                  value={shots}
                  onChange={(e) => setShots(Number(e.target.value))}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {SHOT_PRESETS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1 text-xs">
                <span className="text-[#64748B]">Seed:</span>
                <input
                  type="number"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  placeholder="Auto"
                  className="w-16 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <label className="flex items-center gap-1.5 text-xs cursor-pointer text-[#64748B] dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={autoSim}
                  onChange={(e) => setAutoSim(e.target.checked)}
                  className="rounded accent-[#4F46E5]"
                />
                Auto-Run
              </label>
            </>
          )}

          <button
            type="button"
            onClick={handleToggleStepMode}
            disabled={stepLoading}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              stepMode
                ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300"
                : "border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            <StepForward className="h-3.5 w-3.5" />
            {stepLoading ? "Tracing..." : stepMode ? "Exit Steps" : "Step Through"}
          </button>

          <button
            type="button"
            onClick={() => runSimulation(circuit, Boolean(user))}
            disabled={simLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {simLoading ? "Running..." : "Run"}
          </button>

          {mode === "challenge" && onSubmitChallenge && (
            <button
              type="button"
              onClick={() => onSubmitChallenge(circuit)}
              disabled={challengeSubmitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" />
              {challengeSubmitting ? "Checking..." : "Submit Solution"}
            </button>
          )}

          {studioMode === "advanced" && (
            <>
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                title="Import JSON circuit"
                className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                <Upload className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setFullscreen((f) => !f)}
                title={fullscreen ? "Exit fullscreen" : "Fullscreen studio"}
                className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
            </>
          )}
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#EEF2FF] px-4 py-1.5 text-xs text-[#4F46E5] dark:border-slate-800 dark:bg-indigo-500/15 dark:text-indigo-200">
          <span>{statusMessage}</span>
          <button type="button" onClick={() => setStatusMessage(null)} className="ml-2 font-bold">
            ×
          </button>
        </div>
      )}

      {stepMode && stepTrace[stepIndex] && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/30 bg-cyan-50/90 px-4 py-2.5 text-xs dark:border-cyan-500/20 dark:bg-cyan-950/30">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setIsPlayingSteps(false);
                setStepIndex(0);
              }}
              title="Restart trace"
              className="rounded-lg border border-cyan-500/30 bg-white p-1.5 text-cyan-700 hover:bg-cyan-50 dark:bg-navy-900 dark:text-cyan-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlayingSteps(false);
                setStepIndex((i) => Math.max(0, i - 1));
              }}
              disabled={stepIndex <= 0}
              title="Previous step"
              className="rounded-lg border border-cyan-500/30 bg-white p-1.5 text-cyan-700 hover:bg-cyan-50 disabled:opacity-40 dark:bg-navy-900 dark:text-cyan-300"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (stepIndex >= stepTrace.length - 1) {
                  setStepIndex(0);
                  setIsPlayingSteps(true);
                } else {
                  setIsPlayingSteps((p) => !p);
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-cyan-600 px-2.5 py-1.5 font-semibold text-white hover:bg-cyan-500"
            >
              {isPlayingSteps ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              {isPlayingSteps ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlayingSteps(false);
                setStepIndex((i) => Math.min(stepTrace.length - 1, i + 1));
              }}
              disabled={stepIndex >= stepTrace.length - 1}
              title="Next step"
              className="rounded-lg border border-cyan-500/30 bg-white p-1.5 text-cyan-700 hover:bg-cyan-50 disabled:opacity-40 dark:bg-navy-900 dark:text-cyan-300"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <select
              aria-label="Animation playback speed"
              value={playSpeed}
              onChange={(e) => setPlaySpeed(Number(e.target.value) as 0.5 | 1 | 2)}
              className="ml-1 rounded-lg border border-cyan-500/30 bg-white px-2 py-1 font-mono text-[11px] dark:bg-navy-900 dark:text-cyan-200"
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={2}>2x</option>
            </select>
            <span className="ml-1.5 rounded-full bg-cyan-600/15 px-2.5 py-0.5 font-mono font-semibold text-cyan-800 dark:text-cyan-200">
              Step {stepIndex + 1} / {stepTrace.length}
              {stepTrace[stepIndex].column !== null ? ` (t${stepTrace[stepIndex].column})` : " (init)"}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-medium text-slate-800 dark:text-slate-100">
              {stepTrace[stepIndex].explanation}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span
                className={`rounded-full px-2 py-0.5 font-medium ${
                  stepTrace[stepIndex].is_pure_state
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }`}
              >
                {stepTrace[stepIndex].is_pure_state ? "Pure State" : "Mixed / Measurement Regime"}
              </span>
              {stepTrace[stepIndex].has_entanglement && (
                <span className="rounded-full bg-purple-500/15 px-2 py-0.5 font-medium text-purple-700 dark:text-purple-300">
                  Entangled
                </span>
              )}
              {Object.entries(stepTrace[stepIndex].theoretical_probabilities)
                .filter(([, p]) => p > 0.005)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 4)
                .map(([basis, prob]) => (
                  <span
                    key={basis}
                    className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-slate-700 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200"
                  >
                    |{basis}⟩: {Math.round(prob * 100)}%
                  </span>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Middle 3-Panel Studio Workspace */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex flex-1 flex-col lg:flex-row min-h-[460px]">
          <GateLibraryPanel
            armedGate={armedGate}
            onSelectGate={(g) => {
              setArmedGate(g);
              setPendingQubits([]);
              setPendingCol(null);
            }}
            collapsed={leftCollapsed}
            onToggleCollapse={() => setLeftCollapsed((c) => !c)}
            studioMode={studioMode}
            onSwitchToAdvanced={() => setStudioMode("advanced")}
          />

          <ComposerCanvas
            circuit={circuit}
            numColumns={numColumns}
            zoom={zoom}
            onZoomChange={setZoom}
            onAddColumn={() => setNumColumns((c) => Math.min(64, c + 2))}
            onRemoveColumn={() => {
              const maxUsed = circuit.operations.reduce((m, o) => Math.max(m, o.column), -1);
              setNumColumns((c) => Math.max(4, maxUsed + 1, c - 1));
            }}
            armedGate={armedGate}
            pendingQubits={pendingQubits}
            selectedOpId={selectedOpId}
            activeColumn={stepMode ? stepTrace[stepIndex]?.column ?? null : null}
            onSlotClick={handleSlotClick}
            onSelectOp={(op) => {
              setSelectedOpId(op.id);
              setEditingOp(op);
            }}
          />

          <SimulationResultsPanel
            simulation={
              stepMode && stepTrace[stepIndex] && simulation
                ? {
                    ...simulation,
                    theoretical_probabilities: stepTrace[stepIndex].theoretical_probabilities,
                    bloch_vectors: stepTrace[stepIndex].bloch_vectors,
                    beginner_explanation: `${stepTrace[stepIndex].explanation}${
                      stepTrace[stepIndex].state_note ? ` (${stepTrace[stepIndex].state_note})` : ""
                    }`,
                    statevector_note: stepTrace[stepIndex].state_note,
                  }
                : simulation
            }
            loading={simLoading}
            collapsed={rightCollapsed}
            onToggleCollapse={() => setRightCollapsed((c) => !c)}
            onExplainCircuit={handleExplainCircuit}
            studioMode={studioMode}
          />
        </div>

        <DragOverlay>
          {activeDragGate ? (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#4F46E5] bg-[#4F46E5] text-xs font-bold text-white shadow-lg">
              {GATE_MAP[activeDragGate].symbol}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Bottom Generated Code Panel (shown in Advanced Mode) */}
      {studioMode === "advanced" && (
        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#4F46E5]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-slate-200">
                Generated Code & Export
              </span>
              <div className="ml-2 flex gap-1">
                {(["qiskit", "openqasm", "json"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setCodeTab(tab);
                      setBottomCollapsed(false);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold uppercase ${
                      codeTab === tab
                        ? "bg-[#4F46E5] text-white"
                        : "text-[#64748B] hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {tab === "qiskit" ? "Qiskit Python" : tab === "openqasm" ? "OpenQASM" : "JSON"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={handleDownloadCode}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </button>
              <button
                type="button"
                onClick={() => setBottomCollapsed((b) => !b)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                {bottomCollapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {!bottomCollapsed && (
            <div className="max-h-52 overflow-auto border-t border-[#E2E8F0] bg-[#0F172A] p-3.5 font-mono text-xs text-slate-100 dark:border-slate-800">
              <pre className="whitespace-pre-wrap">{activeCodeText}</pre>
            </div>
          )}
        </div>
      )}

      {/* Parameter / Gate Inspector Modal */}
      {editingOp && (
        <ParameterDialog
          operation={editingOp}
          numQubits={circuit.num_qubits}
          numClbits={circuit.num_clbits}
          onSave={(updated) => {
            commitCircuit({
              ...circuit,
              operations: circuit.operations.map((o) => (o.id === updated.id ? updated : o)),
            });
            setEditingOp(null);
          }}
          onDelete={(id) => {
            commitCircuit({
              ...circuit,
              operations: circuit.operations.filter((o) => o.id !== id),
            });
            setEditingOp(null);
            setSelectedOpId(null);
          }}
          onClose={() => setEditingOp(null)}
        />
      )}

      {/* Save Circuit Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveCircuit}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-navy-700 dark:bg-navy-900 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Save Quantum Circuit</h3>
              <button type="button" onClick={() => setShowSaveModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Circuit Name</label>
              <input
                type="text"
                required
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Notes / Description</label>
              <textarea
                rows={3}
                value={saveDesc}
                onChange={(e) => setSaveDesc(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold dark:border-navy-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
              >
                {saving ? "Saving..." : "Save Circuit"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Open Saved Circuits Modal */}
      {showOpenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-navy-700 dark:bg-navy-900 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Open Saved Circuit</h3>
              <button type="button" onClick={() => setShowOpenModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto space-y-2">
              {savedList.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No saved circuits yet.</p>
              ) : (
                savedList.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      commitCircuit(sc.circuit);
                      setShowOpenModal(false);
                      setStatusMessage(`Loaded "${sc.name}".`);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left hover:border-sky-500 dark:border-navy-800 dark:hover:border-sky-500"
                  >
                    <div>
                      <div className="text-sm font-semibold">{sc.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {sc.num_qubits} qubits • {sc.circuit.operations.length} operations
                      </div>
                    </div>
                    <BookOpen className="h-4 w-4 text-sky-500" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Import JSON Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-navy-700 dark:bg-navy-900 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Import Circuit JSON</h3>
              <button type="button" onClick={() => setShowImportModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={8}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder='{"num_qubits": 2, "num_clbits": 2, "operations": [...]}'
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs dark:border-navy-700 dark:bg-navy-950"
            />
            {importError && <p className="text-xs text-rose-500">{importError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold dark:border-navy-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportJson}
                className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
              >
                Load JSON
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explain This Circuit AI Drawer */}
      {showExplainDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white dark:border-navy-700 dark:bg-navy-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-navy-800">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-sky-500" />
                <div>
                  <h3 className="text-base font-bold">AI Circuit Analysis</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Grounded in Qiskit statevector, partial trace, and RAG corpus
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setShowExplainDrawer(false)} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-navy-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {explainLoading ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Analyzing circuit operations & Qiskit simulation outputs...
                </div>
              ) : explainResult ? (
                <RichMarkdown content={explainResult.content} />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
