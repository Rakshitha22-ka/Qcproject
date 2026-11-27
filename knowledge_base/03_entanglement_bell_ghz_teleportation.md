# Quantum Entanglement, Bell States, GHZ States, and Teleportation

## Separable vs. Entangled States
A multi-qubit pure state $|\Psi\rangle_{AB}$ is **separable** (product state) if it can be written as $|\psi_A\rangle \otimes |\psi_B\rangle$. When no such factorization exists, the state is **entangled**. Entangled qubits cannot be assigned independent pure single-qubit statevectors; instead, each subsystem is described by a mixed reduced density matrix $\rho_A = \text{Tr}_B(|\Psi\rangle\langle\Psi|)$ whose Bloch vector length $|\vec{r}| < 1$ (for maximally entangled qubits, $\rho_A = I/2$ and $|\vec{r}| = 0$ at the center of the Bloch sphere).

## The Four Bell States
Applying a Hadamard gate to `q0` followed by `CX(q0, q1)` starting from $|00\rangle$ produces the Bell state $|\Phi^+\rangle$:
$$|\Phi^+\rangle = \frac{|00\rangle + |11\rangle}{\sqrt{2}}$$
The four maximally entangled two-qubit Bell basis states are:
1. $|\Phi^+\rangle = \frac{|00\rangle + |11\rangle}{\sqrt{2}}$ (input $|00\rangle$)
2. $|\Phi^-\rangle = \frac{|00\rangle - |11\rangle}{\sqrt{2}}$ (input $|01\rangle$ with $q_0=1$)
3. $|\Psi^+\rangle = \frac{|01\rangle + |10\rangle}{\sqrt{2}}$ (input $|10\rangle$ with $q_1=1$)
4. $|\Psi^-\rangle = \frac{|01\rangle - |10\rangle}{\sqrt{2}}$ (input $|11\rangle$)

Measuring one qubit of $|\Phi^+\rangle$ immediately yields either `0` or `1` with 50% probability, and the partner qubit always yields the identical outcome, even though neither qubit possessed a definite outcome prior to measurement.

## GHZ State (Greenberger–Horne–Zeilinger)
The 3-qubit GHZ state generalizes Bell entanglement across three qubits:
$$|\text{GHZ}\rangle = \frac{|000\rangle + |111\rangle}{\sqrt{2}}$$
It is constructed by $H$ on `q0`, followed by `CX(q0, q1)` and `CX(q0, q2)` (or `CX(q1, q2)`). Ideal computational basis measurements yield only `000` and `111`, each with 50% probability.

## Quantum Teleportation Protocol
Quantum teleportation transfers an unknown single-qubit state $|\psi\rangle = \alpha|0\rangle + \beta|1\rangle$ from Alice (`q0`) to Bob (`q2`) using a shared Bell pair (`q1`, `q2`) and two classical bits (`c0`, `c1`):
1. Prepare the message state $|\psi\rangle$ on `q0` (for example using $R_Y(\theta)$ or $H + T$).
2. Create a Bell pair $|\Phi^+\rangle$ across `q1` and `q2` via $H(q_1)$ then $CX(q_1, q_2)$.
3. Perform Alice's Bell-basis projection: $CX(q_0, q_1)$ followed by $H(q_0)$.
4. Measure `q0 -> c0` and `q1 -> c1`.
5. Apply classically controlled corrections on Bob's qubit `q2`: apply $X(q_2)$ if `c1 == 1`, and apply $Z(q_2)$ if `c0 == 1`.

After step 5, `q2` holds the exact original state $|\psi\rangle$ without cloning or faster-than-light communication, because Bob requires Alice's two classical bits before applying the Pauli corrections.
