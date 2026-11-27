# Grover's Search Algorithm and Quantum Fourier Transform
<!-- topic: advanced-algorithms-apps | url: /learning/grovers-algorithm -->

## How Does Grover's Search Algorithm Work?
**Grover's algorithm** finds a marked item $w$ inside an unstructured search space of $N = 2^n$ items in $O(\sqrt{N})$ queries, providing a quadratic speedup over the $O(N)$ classical average:
1. **Uniform Superposition:** Apply $H^{\otimes n}$ to $|0\rangle^{\otimes n}$ so every state starts with equal amplitude $1/\sqrt{N}$.
2. **Phase Oracle ($O_w$):** Flips the sign of only the target state ($|w\rangle \to -|w\rangle$) without changing any magnitudes. For 2 qubits targeting $|11\rangle$, a single `CZ` gate serves as the oracle.
3. **Diffusion Operator (Inversion About the Mean):** Apply $H^{\otimes n} \to X^{\otimes n} \to \text{MCZ} \to X^{\otimes n} \to H^{\otimes n}$ (or $H^{\otimes 2} \to Z^{\otimes 2} \to CZ \to H^{\otimes 2}$ on 2 qubits). Reflecting all amplitudes across their average boosts the negated target amplitude while shrinking every unmarked amplitude.

Repeating Oracle + Diffusion $\approx \frac{\pi}{4}\sqrt{N}$ times concentrates probability near 100% on $|w\rangle$. For $N=4$ ($2$ qubits), **1 iteration** reaches exact **100% probability**.

## Quantum Fourier Transform (QFT)
The **Quantum Fourier Transform** maps computational basis integers $|j\rangle$ into Fourier-basis phases in $O(n^2)$ gates (`H`, controlled phase gates $CR_k$ with angles $\pi/2^{k-1}$, and final bit-reversal `SWAP` gates):
$$\text{QFT}|j\rangle = \frac{1}{\sqrt{2^n}}\sum_{k=0}^{2^n-1} e^{2\pi i j k / 2^n}|k\rangle$$
QFT does not allow reading all $2^n$ Fourier coefficients at once, but serves as the core phase-extraction subroutine inside **Quantum Phase Estimation (QPE)** and **Shor's factoring algorithm**.
