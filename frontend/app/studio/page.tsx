"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { CircuitStudioWorkspace } from "@/components/circuit-composer/CircuitStudioWorkspace";
import { apiRequest } from "@/lib/api";
import { CircuitDefinition, ExampleCircuit, SavedCircuitRecord } from "@/types/quantum";

function StudioInner() {
  const searchParams = useSearchParams();
  const [initialCircuit, setInitialCircuit] = useState<CircuitDefinition | null>(null);

  useEffect(() => {
    const circuitId = searchParams.get("circuitId");
    const exampleSlug = searchParams.get("example");
    const fromSession = searchParams.get("loadSession");

    if (fromSession) {
      try {
        const raw = window.sessionStorage.getItem("qctutor_studio_circuit");
        if (raw) {
          setInitialCircuit(JSON.parse(raw) as CircuitDefinition);
          return;
        }
      } catch {
        // ignore invalid session payload
      }
    }

    if (circuitId) {
      apiRequest<{ circuit: SavedCircuitRecord }>(`/circuits/${circuitId}`)
        .then((res) => setInitialCircuit(res.circuit.circuit))
        .catch(() => {});
      return;
    }

    if (exampleSlug) {
      apiRequest<{ examples: ExampleCircuit[] }>("/quantum/examples")
        .then((res) => {
          const found = res.examples.find((ex) => ex.slug === exampleSlug);
          if (found) setInitialCircuit(found.circuit);
        })
        .catch(() => {});
    }
  }, [searchParams]);

  return (
    <AppShell
      title="Quantum Circuit Studio"
      subtitle="IBM Quantum Composer-inspired visual circuit editor backed by real Qiskit & Qiskit Aer simulation"
      fullBleed
    >
      <div className="p-3 sm:p-4">
        <CircuitStudioWorkspace initialCircuit={initialCircuit} mode="studio" />
      </div>
    </AppShell>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading Quantum Circuit Studio...</div>}>
      <StudioInner />
    </Suspense>
  );
}
