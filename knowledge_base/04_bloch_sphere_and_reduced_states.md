# The Bloch Sphere and Reduced Single-Qubit States
<!-- topic: quantum-foundations | url: /learning/the-bloch-sphere -->

## What is a Bloch Sphere?
The **Bloch sphere** is a 3D unit sphere used to geometrically visualize every pure state of a single qubit. Any normalized single-qubit state (up to an unobservable global phase) can be parameterized by polar angle $\theta \in [0, \pi]$ and azimuthal phase angle $\phi \in [0, 2\pi)$:
$$|\psi\rangle = \cos\left(\frac{\theta}{2}\right)|0\rangle + e^{i\phi}\sin\left(\frac{\theta}{2}\right)|1\rangle$$
Its 3D Cartesian Bloch vector $\vec{r} = (x, y, z)$ equals the Pauli expectation values:
$$x = \langle X \rangle = \sin\theta\cos\phi, \quad y = \langle Y \rangle = \sin\theta\sin\phi, \quad z = \langle Z \rangle = \cos\theta$$

Key landmark states on the Bloch sphere surface ($|\vec{r}| = 1$):
- **North Pole $(0, 0, +1)$:** $|0\rangle$ ($\theta = 0$)
- **South Pole $(0, 0, -1)$:** $|1\rangle$ ($\theta = \pi$)
- **$+X$ Equator $(+1, 0, 0)$:** $|+\rangle = (|0\rangle + |1\rangle)/\sqrt{2}$
- **$-X$ Equator $(-1, 0, 0)$:** $|-\rangle = (|0\rangle - |1\rangle)/\sqrt{2}$
- **$+Y$ Equator $(0, +1, 0)$:** $|+i\rangle = (|0\rangle + i|1\rangle)/\sqrt{2}$
- **$-Y$ Equator $(0, -1, 0)$:** $|-i\rangle = (|0\rangle - i|1\rangle)/\sqrt{2}$

## Partial Trace and Entangled Qubits Inside the Bloch Sphere
When a qubit is **entangled** with other qubits in a multi-qubit circuit, it no longer possesses an independent pure single-qubit statevector. Its local state is described by the **reduced density matrix** obtained via partial trace:
$$\rho_k = \text{Tr}_{\neq k}(|\Psi\rangle\langle\Psi|)$$
Its Bloch vector shrinks inside the sphere ($|\vec{r}_k| < 1$) and its purity drops below 1 ($\text{Tr}(\rho_k^2) = \frac{1 + |\vec{r}_k|^2}{2} < 1$). In a maximally entangled Bell state, $\rho_k = I/2$, giving $|\vec{r}_k| = 0$ (right at the center of the Bloch sphere) and purity $= 0.5$.
