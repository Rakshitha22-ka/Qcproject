"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Atom, FolderKanban } from "lucide-react";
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
      title="Circuit Studio"
      subtitle="Build circuits visually and run real Qiskit simulations"
      fullBleed
      actions={
        <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 dark:border-slate-700 dark:bg-slate-800">
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#4F46E5] px-3 py-1.5 text-[13px] font-semibold text-white"
          >
            <Atom className="h-3.5 w-3.5" /> Circuit Editor
          </Link>
          <Link
            href="/circuits"
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium text-[#64748B] hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white"
          >
            <FolderKanban className="h-3.5 w-3.5" /> Saved Circuits
          </Link>
        </div>
      }
    >
      <div className="p-3 sm:p-4">
        <CircuitStudioWorkspace initialCircuit={initialCircuit} mode="studio" />
      </div>
    </AppShell>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-[14px] text-[#64748B]">Loading Circuit Studio...</div>}>
      <StudioInner />
    </Suspense>
  );
}
