# Quantum Entanglement, Bell States, and GHZ States
<!-- topic: entanglement-protocols | url: /learning/quantum-entanglement -->

## What is Quantum Entanglement?
**Quantum entanglement** occurs when two or more qubits share a joint quantum state that **cannot** be written as a product of independent single-qubit states ($|\Psi\rangle_{AB} \neq |\psi_A\rangle \otimes |\psi_B\rangle$). Even when separated by miles, measuring one entangled qubit immediately correlates with the partner qubit's outcome—yet **entanglement never allows faster-than-light communication**, because each individual measurement outcome looks completely random (50/50) until classical measurement results are compared.

**Analogy vs. Quantum Reality:** Imagine a pair of magic shoes sealed in two boxes: opening one box and finding a left shoe tells you the other box contains the right shoe. Where entanglement differs fundamentally from classical boxes is that neither qubit possessed a fixed `0` or `1` before measurement, and entangled correlations violate Bell's inequality across rotated measurement bases.

## Creating a Bell State in Qiskit
The four maximally entangled two-qubit **Bell states** are:
- $|\Phi^+\rangle = \frac{|00\rangle + |11\rangle}{\sqrt{2}}$
- $|\Phi^-\rangle = \frac{|00\rangle - |11\rangle}{\sqrt{2}}$
- $|\Psi^+\rangle = \frac{|01\rangle + |10\rangle}{\sqrt{2}}$
- $|\Psi^-\rangle = \frac{|01\rangle - |10\rangle}{\sqrt{2}}$

To create and simulate the Bell state $|\Phi^+\rangle$ in **Qiskit**, apply a Hadamard gate (`h`) to qubit 0 followed by a CNOT (`cx`) with control `0` and target `1`:
```python
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

qc = QuantumCircuit(2, 2)
qc.h(0)        # Put q0 into equal superposition (|0> + |1>)/sqrt(2)
qc.cx(0, 1)    # Entangle q0 and q1 -> (|00> + |11>)/sqrt(2)
qc.measure([0, 1], [0, 1])

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
print(counts)  # Roughly 50% '00' and 50% '11'
```

## Three-Qubit GHZ State
The **GHZ (Greenberger–Horne–Zeilinger) state** extends entanglement to three qubits: $|\text{GHZ}\rangle = \frac{|000\rangle + |111\rangle}{\sqrt{2}}$. It is constructed via `H(0)`, `CX(0, 1)`, and `CX(1, 2)` (or `CX(0, 2)`), producing only correlated outcomes `'000'` and `'111'` at 50% theoretical probability each.
