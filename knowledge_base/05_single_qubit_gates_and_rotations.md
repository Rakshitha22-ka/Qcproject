# Single-Qubit Gates and Rotations
<!-- topic: quantum-gates-circuits | url: /learning/single-qubit-gates -->

## What is a Hadamard Gate? Why Applying H Twice Returns the Original State
The **Hadamard gate ($H$)** is the workhorse gate for creating quantum superposition. It maps the computational Z-basis states $|0\rangle$ and $|1\rangle$ into equal-superposition X-basis states $|+\rangle$ and $|-\rangle$:
$$H = \frac{1}{\sqrt{2}}\begin{bmatrix} 1 & 1 \\ 1 & -1 \end{bmatrix}, \qquad H|0\rangle = \frac{|0\rangle + |1\rangle}{\sqrt{2}} = |+\rangle, \qquad H|1\rangle = \frac{|0\rangle - |1\rangle}{\sqrt{2}} = |-\rangle$$
Geometrically on the Bloch sphere, $H$ is a $\pi$ ($180^\circ$) rotation about the diagonal $(X + Z)/\sqrt{2}$ axis, swapping the $Z$-axis and $X$-axis.

**Why does applying Hadamard twice return the original state ($H^2 = I$)?**
Because $H$ is both Hermitian ($H^\dagger = H$) and unitary ($H^\dagger H = I$), multiplying $H$ by itself gives the Identity matrix:
$$H^2 = \frac{1}{2}\begin{bmatrix} 1 & 1 \\ 1 & -1 \end{bmatrix}\begin{bmatrix} 1 & 1 \\ 1 & -1 \end{bmatrix} = \begin{bmatrix} 1 & 0 \\ 0 & 1 \end{bmatrix} = I$$
Physically, the first $H$ splits $|0\rangle$ into $|0\rangle$ and $|1\rangle$ with equal positive amplitudes; the second $H$ causes constructive interference back onto $|0\rangle$ and destructive interference that cancels $|1\rangle$ completely!

## Difference Between Pauli-X and Pauli-Z Gates
Although both Pauli-X and Pauli-Z are $\pi$ ($180^\circ$) single-qubit rotations, they act on completely different quantum properties:
- **Pauli-X Gate ($X$, Bit Flip):** $X = \begin{bmatrix} 0 & 1 \\ 1 & 0 \end{bmatrix}$ acts as the quantum `NOT` gate. It swaps $|0\rangle \leftrightarrow |1\rangle$ by rotating $180^\circ$ around the Bloch **X-axis**, changing computational-basis measurement probabilities ($P(0) \leftrightarrow P(1)$).
- **Pauli-Z Gate ($Z$, Phase Flip):** $Z = \begin{bmatrix} 1 & 0 \\ 0 & -1 \end{bmatrix}$ leaves $|0\rangle$ untouched and negates the amplitude of $|1\rangle$ ($Z|1\rangle = -|1\rangle$), rotating $180^\circ$ around the Bloch **Z-axis**. On $|0\rangle$ or $|1\rangle$, $Z$ does not change Z-basis measurement probabilities, but on a superposition like $|+\rangle$, $Z$ flips the relative phase to $|-\rangle$! Furthermore, surrounding $Z$ with Hadamards yields $HZH = X$.

## Pauli-Y, Phase Gates (S, T, P), SX, and Continuous Rotations (RX, RY, RZ)
- **Identity ($I$):** Leaves the qubit unchanged.
- **Pauli-Y ($Y$):** $Y = \begin{bmatrix} 0 & -i \\ i & 0 \end{bmatrix}$ rotates $180^\circ$ about the Y-axis ($Y|0\rangle = i|1\rangle$, $Y|1\rangle = -i|0\rangle$).
- **Phase Gates ($S, S^\dagger, T, T^\dagger, P(\lambda)$):** $S = \text{diag}(1, i)$ shifts $|1\rangle$ phase by $\pi/2$ ($S^2=Z$); $T = \text{diag}(1, e^{i\pi/4})$ shifts by $\pi/4$ ($T^2=S$); $P(\lambda) = \text{diag}(1, e^{i\lambda})$ applies any phase $\lambda$.
- **$\sqrt{X}$ (`SX`):** Half bit-flip satisfying $SX^2 = X$.
- **Continuous Rotations:** $R_X(\theta)$, $R_Y(\theta)$, and $R_Z(\theta)$ rotate the Bloch vector continuously by angle $\theta$ radians around the X, Y, and Z axes.
