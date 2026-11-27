# The Bloch Sphere, Reduced States, Measurement, and Qiskit Simulation

## Bloch Sphere Parameterization
Any single-qubit pure state $|\psi\rangle$ can be written up to an unobservable global phase as:
$$|\psi\rangle = \cos\left(\frac{\theta}{2}\right)|0\rangle + e^{i\phi}\sin\left(\frac{\theta}{2}\right)|1\rangle$$
where $\theta \in [0, \pi]$ is the polar angle and $\phi \in [0, 2\pi)$ is the azimuthal phase angle. Its Cartesian Bloch vector $\vec{r} = (x, y, z)$ is:
$$x = \langle X \rangle = \sin\theta \cos\phi, \quad y = \langle Y \rangle = \sin\theta \sin\phi, \quad z = \langle Z \rangle = \cos\theta$$
Key landmarks on the Bloch sphere:
- North pole $(0, 0, +1)$: $|0\rangle$
- South pole $(0, 0, -1)$: $|1\rangle$
- $+X$ pole $(+1, 0, 0)$: $|+\rangle = \frac{|0\rangle + |1\rangle}{\sqrt{2}}$
- $-X$ pole $(-1, 0, 0)$: $|-\rangle = \frac{|0\rangle - |1\rangle}{\sqrt{2}}$
- $+Y$ pole $(0, +1, 0)$: $|+i\rangle = \frac{|0\rangle + i|1\rangle}{\sqrt{2}}$
- $-Y$ pole $(0, -1, 0)$: $|-i\rangle = \frac{|0\rangle - i|1\rangle}{\sqrt{2}}$

## Partial Trace and Entangled Qubits on the Bloch Sphere
For a multi-qubit circuit, an individual qubit $k$ generally does not have a pure statevector when entangled with other qubits. Its exact state is given by the reduced density matrix:
$$\rho_k = \text{Tr}_{\neq k}(|\Psi\rangle\langle\Psi|)$$
From $\rho_k$, the exact Bloch vector components are expectation values of the Pauli matrices:
$$x_k = \text{Tr}(\rho_k X), \quad y_k = \text{Tr}(\rho_k Y), \quad z_k = \text{Tr}(\rho_k Z)$$
The purity is $\text{Tr}(\rho_k^2) = \frac{1 + |\vec{r}_k|^2}{2} \in [0.5, 1]$. When $|\vec{r}_k| < 1$ (purity $< 1$), qubit $k$ is **entangled** with the rest of the system; in a maximally entangled Bell state, $|\vec{r}_k| = 0$ and purity is $0.5$.

## Exact Statevectors vs. Finite-Shot Sampling in Qiskit
In Qiskit:
- `Statevector.from_instruction(qc)` computes the exact complex amplitudes prior to projective measurement (provided mid-circuit measurements/resets are handled cleanly by separating the unitary prefix or using Aer statevector save instructions).
- `AerSimulator().run(qc, shots=N)` performs genuine stochastic sampling of $N$ measurement shots. Sampled frequencies $\hat{p}(x) = \text{count}(x) / N$ converge toward the Born-rule exact probabilities $p(x) = |\psi_x|^2$ with statistical standard error $\sqrt{p(x)(1-p(x))/N}$.
