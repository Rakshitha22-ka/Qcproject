# Quantum Superposition and Measurement
<!-- topic: superposition-measurement | url: /learning/quantum-superposition -->

## What is Quantum Superposition?
**Quantum superposition** is the fundamental principle that if $|0\rangle$ and $|1\rangle$ are valid quantum states of a qubit, any normalized linear combination $|\psi\rangle = \alpha|0\rangle + \beta|1\rangle$ (with $|\alpha|^2 + |\beta|^2 = 1$) is also a valid quantum state.

Superposition is **not** classical ignorance (where a coin is secretly heads or tails and we just haven't looked yet). Prior to measurement, the qubit genuinely exists in a coherent quantum state encoding both amplitudes $\alpha$ and $\beta$ and their relative phase, enabling quantum interference when subsequent gates act on it. For example, applying a Hadamard gate to $|0\rangle$ creates the equal superposition $|+\rangle = \frac{1}{\sqrt{2}}(|0\rangle + |1\rangle)$.

## What Happens When a Qubit is Measured?
When you measure a qubit $|\psi\rangle = \alpha|0\rangle + \beta|1\rangle$ in the computational (Z) basis:
1. **Probabilistic Outcome (Born's Rule):** The measurement yields classical bit `0` with probability $P(0) = |\alpha|^2$ and classical bit `1` with probability $P(1) = |\beta|^2$.
2. **State Collapse:** Immediately after measurement, the superposition collapses irreversibly onto the observed eigenstate: if you measure `0`, the qubit becomes $|0\rangle$; if you measure `1`, the qubit becomes $|1\rangle$. Repeating the same measurement immediately afterward gives the identical bit with 100% probability.
3. **Finite-Shot Sampling:** Because a single measurement returns only one classical bit, quantum simulators (like Qiskit Aer) and real quantum hardware run the circuit many times (**shots**, e.g., 1024 shots) to estimate the underlying probabilities $\hat{p}(x) = \text{count}(x)/N_{\text{shots}}$, which converge to $|\alpha_x|^2$ with standard error $\sqrt{p(1-p)/N}$.
