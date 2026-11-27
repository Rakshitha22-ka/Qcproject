# Quantum Interference and Oracle Algorithms
<!-- topic: interference-oracles | url: /learning/quantum-interference -->

## Constructive and Destructive Quantum Interference
Quantum algorithms achieve speedups by steering **quantum interference** so amplitudes of wrong answers cancel (**destructive interference**) while correct solutions add together (**constructive interference**).

Consider the single-qubit interferometer circuit $H \to P(\phi) \to H$ starting from $|0\rangle$:
1. First $H$ splits $|0\rangle$ into $\frac{1}{\sqrt{2}}(|0\rangle + |1\rangle)$.
2. Phase gate $P(\phi)$ multiplies $|1\rangle$ by relative phase $e^{i\phi}$: $\frac{1}{\sqrt{2}}(|0\rangle + e^{i\phi}|1\rangle)$.
3. Second $H$ recombines paths, yielding probabilities $P(0) = \cos^2(\phi/2)$ and $P(1) = \sin^2(\phi/2)$.
When $\phi = 0$, destructive interference kills $|1\rangle$ ($P(0)=1$). When $\phi = \pi$ (a Pauli-$Z$ gate), destructive interference kills $|0\rangle$ ($P(1)=1$).

## Deutsch–Jozsa Algorithm and Phase Kickback
Given a black-box function $f: \{0,1\}^n \to \{0,1\}$ promised to be either **constant** (all outputs identical) or **balanced** (half 0, half 1):
- Classical deterministic checking requires up to $2^{n-1} + 1$ queries.
- **Deutsch–Jozsa** solves it in **1 quantum oracle query**: prepare $n$ input qubits in $|0\rangle$ and 1 ancilla qubit in $|1\rangle$, apply $H^{\otimes (n+1)}$, invoke $U_f |x\rangle|-\rangle = (-1)^{f(x)}|x\rangle|-\rangle$ (**phase kickback**), and apply $H^{\otimes n}$ to the inputs. Measuring `0...0` guarantees $f$ is constant; any non-zero bitstring proves $f$ is balanced.

## Bernstein–Vazirani Algorithm
For an oracle computing $f(x) = s \cdot x \pmod 2$ with a hidden $n$-bit string $s$, the exact same Hadamard–Oracle–Hadamard architecture recovers the entire secret bitstring $s$ in **1 query** instead of $n$ classical queries.
