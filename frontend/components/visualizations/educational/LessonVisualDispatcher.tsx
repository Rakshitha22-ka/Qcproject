"use client";

import React from "react";
import { AlgorithmsStepperWidget } from "@/components/visualizations/educational/AlgorithmsStepperWidget";
import { ClassicalVsQubitWidget } from "@/components/visualizations/educational/ClassicalVsQubitWidget";
import { EntanglementBellWidget } from "@/components/visualizations/educational/EntanglementBellWidget";
import { InteractiveBlochExplorer } from "@/components/visualizations/educational/InteractiveBlochExplorer";
import { InterferenceWaveWidget } from "@/components/visualizations/educational/InterferenceWaveWidget";
import { MeasurementLabWidget } from "@/components/visualizations/educational/MeasurementLabWidget";
import { QuantumGatesAnimator } from "@/components/visualizations/educational/QuantumGatesAnimator";
import { SuperpositionExperimentWidget } from "@/components/visualizations/educational/SuperpositionExperimentWidget";

export function LessonVisualDispatcher({ type }: { type?: string }) {
  switch (type) {
    case "classical_vs_qubit":
      return <ClassicalVsQubitWidget />;
    case "superposition":
      return <SuperpositionExperimentWidget />;
    case "bloch":
      return <InteractiveBlochExplorer />;
    case "measurement":
      return <MeasurementLabWidget />;
    case "entanglement":
      return <EntanglementBellWidget />;
    case "gates":
      return <QuantumGatesAnimator />;
    case "interference":
      return <InterferenceWaveWidget />;
    case "algorithms":
      return <AlgorithmsStepperWidget />;
    default:
      return <SuperpositionExperimentWidget />;
  }
}
