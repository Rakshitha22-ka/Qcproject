# Multi-Qubit Gates and Quantum Circuits
<!-- topic: quantum-gates-circuits | url: /learning/multi-qubit-gates -->

## How Does the CNOT (CX) Gate Work?
The **CNOT** (Controlled-NOT, or `CX`) gate is the fundamental two-qubit entangling gate. It operates on one **control qubit** ($c$) and one **target qubit** ($t$):
- If the control qubit is $|0\rangle$, the target qubit is left unchanged.
- If the control qubit is $|1\rangle$, a Pauli-X (NOT) bit flip is applied to the target qubit.

In Dirac notation, $\text{CNOT}|c, t\rangle = |c, t \oplus c\rangle$, where $\oplus$ is binary XOR. Its 4×4 unitary matrix (with `q0` as control in standard basis ordering) flips $|10\rangle \leftrightarrow |11\rangle$.

**Crucial Misconception Check:** Applying `CNOT` to a computational basis input like $|10\rangle$ simply produces $|11\rangle$, which is a separable (unentangled) state! `CNOT` creates **entanglement** only when the control qubit is placed in a superposition (such as $|+\rangle = H|0\rangle$) beforehand, turning $(|0\rangle + |1\rangle)|0\rangle/\sqrt{2}$ into the Bell state $(|00\rangle + |11\rangle)/\sqrt{2}$.

## Controlled-Y (CY), Controlled-Z (CZ), Controlled-H (CH), SWAP, and Toffoli (CCX)
- **CY and CH:** Conditionally apply Pauli-Y or Hadamard to the target qubit when the control is $|1\rangle$.
- **CZ (Controlled-Z):** Applies a $-1$ phase flip strictly to $|11\rangle \to -|11\rangle$. Unlike CNOT, `CZ` is completely symmetric between both qubits.
- **SWAP:** Exchanges two qubits ($|ab\rangle \to |ba\rangle$). Can be decomposed into three alternating CNOT gates.
- **Toffoli (CCX):** Doubly-controlled NOT gate with two controls and one target: $\text{CCX}|a, b, c\rangle = |a, b, c \oplus (a \cdot b)\rangle$. It flips the target only when both control qubits equal $|1\rangle$, making it universal for reversible classical computing.

## Quantum Circuit Diagrams and Depth
Quantum circuits read left-to-right in time along horizontal qubit wires (`q0, q1, ...`), which corresponds to right-to-left matrix multiplication ($U_k \cdots U_2 U_1 |0\rangle$). Gates acting simultaneously on disjoint qubits in the same column contribute only 1 layer to the **circuit depth**.
