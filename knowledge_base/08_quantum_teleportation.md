# Quantum Teleportation Protocol
<!-- topic: entanglement-protocols | url: /learning/quantum-teleportation -->

## How Quantum Teleportation Works
**Quantum teleportation** transfers an unknown single-qubit quantum state $|\psi\rangle = \alpha|0\rangle + \beta|1\rangle$ from Alice (`q0`) to Bob (`q2`) without physically sending the qubit itself, using a shared entangled Bell pair and two classical bits:
1. **Entangled Resource:** Share a Bell pair $|\Phi^+\rangle = \frac{|00\rangle + |11\rangle}{\sqrt{2}}$ between `q1` (Alice) and `q2` (Bob) using `H(1)` and `CX(1, 2)`.
2. **Bell-Basis Projection:** Alice entangles her message qubit `q0` with `q1` via `CX(0, 1)` and `H(0)`, then measures `q0 -> c0` and `q1 -> c1`.
3. **Classical Feed-Forward Correction:** Alice sends her two classical measurement bits `(c0, c1)` to Bob over a classical channel. Bob conditionally applies `X(2)` if `c1 == 1` and `Z(2)` if `c0 == 1`.

After these corrections, Bob's qubit `q2` holds the exact state $|\psi\rangle = \alpha|0\rangle + \beta|1\rangle$ (with purity 1.0 and the exact original Bloch vector).

## Why Teleportation Respects No-Cloning and Causality
- **No-Cloning Theorem:** Alice's measurement collapses `q0`, destroying her original copy as Bob's copy is reconstructed. Quantum information is moved, never duplicated.
- **No Faster-Than-Light Signaling:** Before receiving Alice's two classical bits, Bob's reduced qubit is maximally mixed (`I/2`) and indistinguishable from random noise.
