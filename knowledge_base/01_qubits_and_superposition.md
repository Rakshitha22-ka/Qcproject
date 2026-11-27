# Qubits, Dirac Notation, and Quantum Superposition

## From Classical Bits to Qubits
A classical bit exists strictly in one of two definite states: `0` or `1`. A quantum bit (qubit) is a two-level quantum mechanical system whose pure state is represented by a unit vector in a two-dimensional complex Hilbert space $\mathbb{C}^2$.

Using Dirac bra-ket notation, the computational basis states are:
- $|0\rangle = \begin{bmatrix} 1 \\ 0 \end{bmatrix}$ (ground / computational zero state)
- $|1\rangle = \begin{bmatrix} 0 \\ 1 \end{bmatrix}$ (excited / computational one state)

## Superposition and Complex Amplitudes
A general single-qubit pure state is a linear combination (superposition) of the basis states:
$$|\psi\rangle = \alpha|0\rangle + \beta|1\rangle = \begin{bmatrix} \alpha \\ \beta \end{bmatrix}$$
where $\alpha, \beta \in \mathbb{C}$ are complex probability amplitudes satisfying the normalization condition:
$$|\alpha|^2 + |\beta|^2 = 1$$

By the Born rule, measuring $|\psi\rangle$ in the computational (Z) basis yields outcome `0` with probability $P(0) = |\alpha|^2$ and outcome `1` with probability $P(1) = |\beta|^2$. After a projective measurement yields outcome $m \in \{0, 1\}$, the post-measurement state collapses to $|m\rangle$.

## Global Phase vs. Relative Phase
Two statevectors differing only by a global phase factor $e^{i\gamma}$ ($|\psi'\rangle = e^{i\gamma}|\psi\rangle$) produce identical measurement statistics across all observables and are physically indistinguishable. By contrast, a **relative phase** $\phi$ between $|0\rangle$ and $|1\rangle$—as seen in $|+\rangle = \frac{|0\rangle + |1\rangle}{\sqrt{2}}$ versus $|-\rangle = \frac{|0\rangle - |1\rangle}{\sqrt{2}}$—changes interference behavior under subsequent quantum gates such as the Hadamard gate ($H|+\rangle = |0\rangle$, $H|-\rangle = |1\rangle$).

## Multi-Qubit Systems and Tensor Products
An $n$-qubit register spans a $2^n$-dimensional Hilbert space $(\mathbb{C}^2)^{\otimes n}$. The composite basis state of two unentangled qubits $|\psi_A\rangle$ and $|\psi_B\rangle$ is the Kronecker (tensor) product $|\psi_A\rangle \otimes |\psi_B\rangle$. For example:
$$|0\rangle \otimes |1\rangle = |01\rangle = \begin{bmatrix} 0 & 1 & 0 & 0 \end{bmatrix}^T$$
Qiskit uses little-endian bit ordering for qubit strings: the rightmost character corresponds to `q0` and the leftmost character corresponds to `q_{n-1}`. For example, $|q_1 q_0\rangle = |10\rangle$ means `q0 = 0` and `q1 = 1`.
