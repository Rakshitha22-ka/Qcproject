# Applications of Quantum Computing and Hardware
<!-- topic: advanced-algorithms-apps | url: /learning/applications-of-quantum-computing -->

## Real-World Applications of Quantum Computing
1. **Quantum Chemistry and Materials Discovery:** Simulating molecular ground-state energies and reaction catalysts (using VQE and Quantum Phase Estimation) where classical quantum chemistry approximations struggle.
2. **Cryptography and Post-Quantum Security:** Shor's algorithm factors large integers exponentially faster than known classical algorithms on future fault-tolerant machines, motivating **Post-Quantum Cryptography (PQC)** standards as well as Quantum Key Distribution (BB84).
3. **Combinatorial Optimization and Finance:** Quantum Approximate Optimization Algorithm (QAOA) and amplitude estimation for routing, scheduling, and portfolio risk modeling.

## NISQ Hardware vs. Fault-Tolerant Quantum Computers
Today's **NISQ (Noisy Intermediate-Scale Quantum)** devices suffer from gate errors and limited coherence times (measured in microseconds). Minimizing **circuit depth** reduces noise exposure. Long-term **fault-tolerant** quantum computing uses **Quantum Error Correction** (such as surface codes) to encode one reliable logical qubit across many physical qubits.
