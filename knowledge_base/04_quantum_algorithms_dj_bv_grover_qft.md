# Fundamental Quantum Algorithms: Interference, Deutsch–Jozsa, Bernstein–Vazirani, Grover, and QFT

## Quantum Interference
Quantum algorithms exploit **constructive interference** to amplify amplitudes of desired answers and **destructive interference** to cancel wrong answers. For instance, in the Mach–Zehnder-like sequence $H \to P(\phi) \to H$ on $|0\rangle$:
- When $\phi = 0$, $H \cdot I \cdot H |0\rangle = |0\rangle$ with probability 1.
- When $\phi = \pi$ (a $Z$ gate), $H \cdot Z \cdot H |0\rangle = X|0\rangle = |1\rangle$ with probability 1.
- Intermediate angles $\phi$ smoothly vary probabilities as $P(0) = \cos^2(\phi/2)$ and $P(1) = \sin^2(\phi/2)$.

## Deutsch–Jozsa Algorithm
Given a black-box Boolean function $f: \{0,1\}^n \to \{0,1\}$ promised to be either **constant** (same output for all inputs) or **balanced** (outputs 0 for half and 1 for half), a classical deterministic algorithm requires up to $2^{n-1} + 1$ queries. Deutsch–Jozsa solves this in **1 oracle query** using phase kickback:
1. Initialize $n$ input qubits to $|0\rangle^{\otimes n}$ and 1 ancilla qubit to $|1\rangle$ (using $X$).
2. Apply $H$ to all $n+1$ qubits.
3. Apply the unitary oracle $U_f |x\rangle|y\rangle = |x\rangle|y \oplus f(x)\rangle$, which kicks back $(-1)^{f(x)}$ onto the input superposition.
4. Apply $H^{\otimes n}$ to the input qubits and measure them.
If $f$ is constant, all input qubits measure `0...0` with probability 1. If $f$ is balanced, the probability of measuring `0...0` is strictly 0.

## Bernstein–Vazirani Algorithm
For an oracle computing $f(x) = s \cdot x \pmod 2$ with a secret $n$-bit string $s$, applying the identical Hadamard–Oracle–Hadamard circuit reveals the entire secret string $s$ in a **single query** (versus $n$ classical queries). Measuring the input register yields $s$ deterministically.

## Grover's Search Algorithm
Grover's algorithm searches an unstructured database of $N = 2^n$ items for a marked item $w$ in $O(\sqrt{N})$ queries instead of $O(N)$ classically:
1. Prepare uniform superposition $H^{\otimes n}|0\rangle^{\otimes n}$.
2. **Oracle ($O_w$)**: Flips the phase of the target state $|w\rangle \to -|w\rangle$ (e.g., via $CZ$ on 2 qubits or $CCZ$ on 3 qubits).
3. **Diffusion Operator ($2|s\rangle\langle s| - I$)**: $H^{\otimes n} \to X^{\otimes n} \to \text{multi-controlled } Z \to X^{\otimes n} \to H^{\otimes n}$, reflecting amplitudes about the mean.
For $n = 2$ ($N = 4$), a single Grover iteration amplifies the target state probability to **100%**.

## Quantum Fourier Transform (QFT)
The QFT is the quantum analog of the discrete Fourier transform, mapping computational basis states $|j\rangle$ into Fourier-basis phases:
$$\text{QFT}|j\rangle = \frac{1}{\sqrt{2^n}} \sum_{k=0}^{2^n-1} e^{2\pi i jk / 2^n} |k\rangle$$
Constructed from Hadamard gates, controlled phase rotations $CR_k$ with angles $\pi / 2^{k-1}$, and final SWAP gates to reverse bit order, QFT runs in $O(n^2)$ gates and powers Quantum Phase Estimation and Shor's factoring algorithm.
