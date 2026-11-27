# Quantum Computing Foundations and Qubits
<!-- topic: quantum-foundations | url: /learning/intro-to-quantum-computing -->

## What is a Qubit?
A classical computer stores every piece of data as a **bit**—an electrical switch that is always strictly `0` (off) or `1` (on). A **qubit** (quantum bit) is the fundamental unit of quantum information. Physically, a qubit is a two-level quantum mechanical system—such as the energy levels of a superconducting transmon circuit, a trapped ion, or a photon's polarization—whose pure state is a unit vector in a two-dimensional complex Hilbert space $\mathbb{C}^2$.

Unlike a classical bit that can only be `0` OR `1`, a qubit can exist in a coherent linear combination (superposition) of both computational basis states $|0\rangle$ and $|1\rangle$:
$$|\psi\rangle = \alpha|0\rangle + \beta|1\rangle = \begin{bmatrix} \alpha \\ \beta \end{bmatrix}$$
where $\alpha, \beta \in \mathbb{C}$ are complex probability amplitudes satisfying $|\alpha|^2 + |\beta|^2 = 1$.

## Classical Bits vs. Qubits: Light Switch vs. Spinning Coin Analogy
Think of a **classical bit** like a wall light switch: it is always definitively ON (`1`) or OFF (`0`), and checking it simply reveals what was already fixed. By contrast, a **qubit** in superposition is often compared intuitively to a spinning coin in mid-air before it lands—until you stop and measure it, it does not have a single classical `0` or `1` value, yet carries weighted possibilities for both outcomes.

**Important Limitation of the Coin Analogy:** A spinning coin is still governed by classical physics (you simply lack knowledge of its exact trajectory, and its outcomes have positive probabilities). A real qubit carries **complex probability amplitudes** with relative phases (negative or imaginary signs) that can interfere constructively or destructively before measurement.

## Why Multiple Qubits Scale Exponentially
While $n$ classical bits store one configuration out of $2^n$ possibilities at a time, $n$ qubits span a $2^n$-dimensional state space $(\mathbb{C}^2)^{\otimes n}$. Tracking just $n = 50$ entangled qubits requires $2^{50} \approx 1.125 \times 10^{15}$ complex amplitudes—exceeding the memory of typical classical supercomputers—making quantum processors uniquely suited for simulating quantum chemistry, materials, and structured quantum algorithms.
