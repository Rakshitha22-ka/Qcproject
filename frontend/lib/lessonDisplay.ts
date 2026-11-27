/**
 * Beginner-friendly lesson titles & concise 1-sentence descriptions keyed by preserved DB slug.
 */
export const LESSON_DISPLAY_MAP: Record<string, { simpleTitle: string; shortDesc: string }> = {
  "intro-to-quantum-computing": {
    simpleTitle: "What Is Quantum Computing?",
    shortDesc: "See how quantum computers solve problems differently from everyday laptops.",
  },
  "classical-bits-vs-qubits": {
    simpleTitle: "Meet Your First Qubit",
    shortDesc: "Compare a regular 0-or-1 switch against a flexible quantum bit.",
  },
  "qubits-and-dirac-notation": {
    simpleTitle: "How We Write Qubit States",
    shortDesc: "Learn simple ket labels like |0⟩ and |1⟩ without heavy algebra.",
  },
  "complex-numbers-and-quantum-states": {
    simpleTitle: "Phase and Quantum Amplitudes",
    shortDesc: "Understand why qubits carry both odds and wave-like direction.",
  },
  "the-bloch-sphere": {
    simpleTitle: "Picturing a Qubit (The Bloch Sphere)",
    shortDesc: "Use a 3D globe picture to see every possible single-qubit state.",
  },
  "quantum-superposition": {
    simpleTitle: "Understanding Superposition",
    shortDesc: "Combine |0⟩ and |1⟩ at once using the Hadamard gate.",
  },
  "quantum-measurement": {
    simpleTitle: "Measuring a Qubit",
    shortDesc: "Discover why reading a qubit picks 0 or 1 randomly according to its odds.",
  },
  "single-qubit-gates": {
    simpleTitle: "Quantum Gates",
    shortDesc: "Flip, mix, and rotate single qubits using X, H, and Z gates.",
  },
  "multi-qubit-gates": {
    simpleTitle: "Gates That Connect Qubits",
    shortDesc: "Link two qubits together so one qubit controls what the second qubit does.",
  },
  "quantum-circuits": {
    simpleTitle: "Building Quantum Circuits",
    shortDesc: "Read quantum wires from left to right and stack gates step by step.",
  },
  "quantum-entanglement": {
    simpleTitle: "Understanding Entanglement",
    shortDesc: "Create linked qubits whose measurement outcomes always match.",
  },
  "bell-states": {
    simpleTitle: "The Four Bell Pairs",
    shortDesc: "Build and test the four classic entangled two-qubit states.",
  },
  "quantum-teleportation": {
    simpleTitle: "Quantum Teleportation",
    shortDesc: "Send a qubit's state across space using entanglement and two classical bits.",
  },
  "quantum-interference": {
    simpleTitle: "Quantum Interference",
    shortDesc: "See how quantum waves boost right answers and cancel wrong ones.",
  },
  "deutsch-jozsa-algorithm": {
    simpleTitle: "Your First Quantum Algorithm",
    shortDesc: "Test a hidden rule in a single step using interference.",
  },
  "grovers-algorithm": {
    simpleTitle: "Finding Items Fast (Grover's Search)",
    shortDesc: "Spot a marked answer inside an unsorted list using fewer checks.",
  },
  "quantum-fourier-transform": {
    simpleTitle: "Finding Patterns (Quantum Fourier Transform)",
    shortDesc: "Turn repeating waves into crisp frequencies for advanced algorithms.",
  },
  "applications-of-quantum-computing": {
    simpleTitle: "Real-World Quantum Applications",
    shortDesc: "Explore chemistry simulations, optimization, and quantum communication.",
  },
};

export function getSimpleLessonTitle(slug: string, fallbackTitle: string): string {
  return LESSON_DISPLAY_MAP[slug]?.simpleTitle || fallbackTitle;
}

export function getSimpleLessonSummary(slug: string, fallbackSummary: string): string {
  return LESSON_DISPLAY_MAP[slug]?.shortDesc || fallbackSummary;
}
