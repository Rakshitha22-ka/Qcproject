# Quantum Gates, Unitary Operations, and Circuits

## Unitary Evolution
Quantum gates evolve closed quantum states via unitary operators $U$ satisfying $U^\dagger U = U U^\dagger = I$, where $U^\dagger$ is the conjugate transpose. Unitarity preserves vector norms ($|\alpha|^2 + |\beta|^2 = 1$) and guarantees every quantum gate is reversible.

## Fundamental Single-Qubit Gates
- **Identity ($I$)**: $I = \begin{bmatrix} 1 & 0 \\ 0 & 1 \end{bmatrix}$ leaves the qubit unchanged.
- **Pauli-X ($X$)**: $X = \begin{bmatrix} 0 & 1 \\ 1 & 0 \end{bmatrix}$ acts as the quantum NOT gate: $X|0\rangle = |1\rangle$, $X|1\rangle = |0\rangle$. Geometrically it rotates $\pi$ radians about the Bloch X-axis.
- **Pauli-Y ($Y$)**: $Y = \begin{bmatrix} 0 & -i \\ i & 0 \end{bmatrix}$ maps $Y|0\rangle = i|1\rangle$ and $Y|1\rangle = -i|0\rangle$ ($\pi$ rotation around Y).
- **Pauli-Z ($Z$)**: $Z = \begin{bmatrix} 1 & 0 \\ 0 & -1 \end{bmatrix}$ flips the relative phase of $|1\rangle$: $Z|0\rangle = |0\rangle$, $Z|1\rangle = -|1\rangle$ ($\pi$ rotation around Z).
- **Hadamard ($H$)**: $H = \frac{1}{\sqrt{2}}\begin{bmatrix} 1 & 1 \\ 1 & -1 \end{bmatrix}$ maps computational basis states to equal superpositions: $H|0\rangle = |+\rangle$, $H|1\rangle = |-\rangle$. Applying $H$ twice returns the original state ($H^2 = I$).
- **Phase Gates ($S, S^\dagger, T, T^\dagger, P(\lambda)$)**:
  - $S = \text{diag}(1, i)$ applies a $\pi/2$ Z-phase ($S^2 = Z$); $S^\dagger = \text{diag}(1, -i)$.
  - $T = \text{diag}(1, e^{i\pi/4})$ applies a $\pi/4$ Z-phase ($T^2 = S$); $T^\dagger = \text{diag}(1, e^{-i\pi/4})$.
  - $P(\lambda) = \text{diag}(1, e^{i\lambda})$ generalizes phase shifts.
- **Square-Root of X ($\sqrt{X}$ / `SX`)**: $SX = \frac{1}{2}\begin{bmatrix} 1+i & 1-i \\ 1-i & 1+i \end{bmatrix}$, satisfying $(SX)^2 = X$.

## Parameterized Rotation Gates
Continuous single-qubit rotations around the Bloch axes by angle $\theta$ (in radians) are:
- $R_X(\theta) = \exp(-i\frac{\theta}{2}X) = \begin{bmatrix} \cos(\theta/2) & -i\sin(\theta/2) \\ -i\sin(\theta/2) & \cos(\theta/2) \end{bmatrix}$
- $R_Y(\theta) = \exp(-i\frac{\theta}{2}Y) = \begin{bmatrix} \cos(\theta/2) & -\sin(\theta/2) \\ \sin(\theta/2) & \cos(\theta/2) \end{bmatrix}$
- $R_Z(\theta) = \exp(-i\frac{\theta}{2}Z) = \begin{bmatrix} e^{-i\theta/2} & 0 \\ 0 & e^{i\theta/2} \end{bmatrix}$

## Multi-Qubit Gates
- **CNOT ($CX$)**: Flips the target qubit if and only if the control qubit is $|1\rangle$. Notice that a CNOT gate alone does **not** create entanglement when applied to computational basis inputs like $|00\rangle$ or $|10\rangle$; entanglement occurs only when the control is in a superposition such as $(|0\rangle + |1\rangle)/\sqrt{2}$.
- **Controlled-Y ($CY$), Controlled-Z ($CZ$), Controlled-H ($CH$)**: Apply $Y$, $Z$, or $H$ conditionally when the control qubit is $|1\rangle$. Note that $CZ$ is symmetric between control and target.
- **SWAP**: Exchanges the quantum states of two qubits ($|ab\rangle \to |ba\rangle$). Equivalent to three alternating CNOT gates.
- **Toffoli ($CCX$)**: Doubly-controlled NOT gate. Flips the target qubit only when both control qubits are $|1\rangle$. Universal for classical reversible computing.
