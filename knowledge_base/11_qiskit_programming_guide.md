# Qiskit Programming and Aer Simulation Guide
<!-- topic: quantum-gates-circuits | url: /learning/quantum-circuits -->

## Building and Simulating Circuits in Qiskit
Qiskit is IBM's open-source Python SDK for creating, inspecting, and simulating quantum circuits:
- `QuantumCircuit(n, m)` creates a circuit with $n$ qubits and $m$ classical bits.
- Gates are appended as methods: `qc.h(0)`, `qc.x(1)`, `qc.ry(angle, 0)`, `qc.cx(0, 1)`, `qc.cz(0, 1)`, `qc.swap(0, 1)`, `qc.ccx(0, 1, 2)`, and `qc.measure(0, 0)`.
- `Statevector.from_instruction(qc)` (from `qiskit.quantum_info`) computes exact complex state amplitudes prior to projective measurement.
- `partial_trace(statevector, qubits_to_trace_out)` computes exact reduced single-qubit density matrices $\rho_k$ for multi-qubit Bloch sphere analysis.
- `state_fidelity(sv1, sv2)` calculates $|\langle\psi_1|\psi_2\rangle|^2 \in [0, 1]$ regardless of global phase.
- `AerSimulator().run(qc, shots=1024)` (from `qiskit_aer`) performs genuine stochastic shot sampling.

## Qiskit Bitstring Ordering (Little-Endian)
In Qiskit `get_counts()` and `Statevector`, the rightmost character of a bitstring corresponds to qubit `q0`, and the leftmost character corresponds to `q_{n-1}`. For example, `'10'` means `q1 = 1` and `q0 = 0`.
