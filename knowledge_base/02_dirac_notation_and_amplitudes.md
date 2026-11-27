# Dirac Notation, Complex Amplitudes, and Classical Probability
<!-- topic: quantum-foundations | url: /learning/qubits-and-dirac-notation -->

## Dirac Bra-Ket Notation
Quantum mechanics writes vectors using Dirac notation. A column statevector is called a **ket** $|\psi\rangle$, while its conjugate transpose (row vector) is called a **bra** $\langle\psi| = (|\psi\rangle)^\dagger$. The two orthonormal computational basis states of a single qubit are:
$$|0\rangle = \begin{bmatrix} 1 \\ 0 \end{bmatrix}, \qquad |1\rangle = \begin{bmatrix} 0 \\ 1 \end{bmatrix}$$
Their inner products obey $\langle 0|0\rangle = \langle 1|1\rangle = 1$ and $\langle 0|1\rangle = \langle 1|0\rangle = 0$. Multi-qubit composite states combine using the tensor product $|q_1\rangle \otimes |q_0\rangle = |q_1 q_0\rangle$. Note that Qiskit uses little-endian ordering where `q0` is the rightmost bit in a bitstring like `|10⟩` (`q1=1, q0=0`).

## Difference Between Classical Probability and Quantum Amplitude
A **classical probability** $p_i$ is always a real, non-negative number between $0$ and $1$, and mutually exclusive probabilities add directly ($p_{\text{total}} = p_A + p_B$). Classical probabilities can never cancel each other out.

A **quantum amplitude** $\alpha_i \in \mathbb{C}$ is a complex number (it can be positive, negative, or imaginary). Probabilities are computed only at measurement via Born's rule $P(i) = |\alpha_i|^2$. Before measurement, two computational paths leading to the same state add their **amplitudes** linearly ($\alpha_{\text{total}} = \alpha_A + \alpha_B$). If $\alpha_A = +1/\sqrt{2}$ and $\alpha_B = -1/\sqrt{2}$, they cancel to zero (**destructive interference**), which is impossible with classical probabilities!

## Global Phase vs. Relative Phase
Multiplying an entire quantum state by $e^{i\gamma}$ produces an unobservable **global phase** ($|e^{i\gamma}\alpha|^2 = |\alpha|^2$). By contrast, a **relative phase** between $|0\rangle$ and $|1\rangle$—such as $|+\rangle = \frac{|0\rangle + |1\rangle}{\sqrt{2}}$ versus $|-\rangle = \frac{|0\rangle - |1\rangle}{\sqrt{2}}$—changes observable outcomes after basis-rotation gates like Hadamard ($H|+\rangle = |0\rangle$, $H|-\rangle = |1\rangle$).
