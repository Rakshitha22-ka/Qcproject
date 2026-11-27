from __future__ import annotations

from typing import Any, Dict

# Verified educational videos (checked via YouTube oEmbed API)
VERIFIED_VIDEOS: Dict[str, Dict[str, str]] = {
    "how_qubits_work": {
        "title": "How Qubits Really Work",
        "creator": "Qiskit (IBM Quantum)",
        "youtube_id": "HSM1GfukQMI",
        "url": "https://www.youtube.com/watch?v=HSM1GfukQMI",
        "duration": "Short Explainer",
        "description": "An official Qiskit visual introduction to what qubits actually are physically and conceptually.",
        "objective": "Visualize how a physical two-level quantum system encodes |0⟩, |1⟩, and superpositions.",
    },
    "what_is_qubit_hs": {
        "title": "Quick Quantum: What is a Qubit?",
        "creator": "Chicago Quantum Exchange",
        "youtube_id": "VdLbG8XH3RY",
        "url": "https://www.youtube.com/watch?v=VdLbG8XH3RY",
        "duration": "Short Explainer",
        "description": "Beginner-friendly overview contrasting everyday classical switches with quantum bits.",
        "objective": "Understand classical bits vs. qubits in plain everyday language.",
    },
    "superposition_qiskit": {
        "title": "Superposition: The Quantum Principle That Changes Everything",
        "creator": "Qiskit in the Classroom",
        "youtube_id": "TZ-sUHK8vVQ",
        "url": "https://www.youtube.com/watch?v=TZ-sUHK8vVQ",
        "duration": "Short Explainer",
        "description": "Breaks down quantum superposition and shows how quantum coin experiments differ from classical randomness.",
        "objective": "See why superposition amplitudes are more than classical uncertainty.",
    },
    "deutsch_jozsa_qiskit": {
        "title": "Quantum vs Classical: Deutsch & Deutsch-Jozsa Algorithms Explained",
        "creator": "Qiskit in the Classroom",
        "youtube_id": "QcK0GK7DUh8",
        "url": "https://www.youtube.com/watch?v=QcK0GK7DUh8",
        "duration": "Guided Walkthrough",
        "description": "Step-by-step explanation of phase kickback and how Deutsch–Jozsa beats classical query counting.",
        "objective": "Follow how phase kickback lets a single query distinguish balanced vs. constant functions.",
    },
    "deutsch_jozsa_code": {
        "title": "Implementation of Deutsch–Jozsa Algorithm in Qiskit",
        "creator": "The Quantum Explainer",
        "youtube_id": "pq2Okr_BO-Y",
        "url": "https://www.youtube.com/watch?v=pq2Okr_BO-Y",
        "duration": "Tutorial",
        "description": "Practical Qiskit coding walkthrough demonstrating Hadamards, oracles, and measurement outcomes.",
        "objective": "Connect visual quantum oracle gates directly to Qiskit execution.",
    },
    "foundational_algos_watrous": {
        "title": "Foundational Quantum Algorithms Part I: Deutsch's & Grover's Algorithms",
        "creator": "Qiskit (John Watrous — QGSS 2025)",
        "youtube_id": "PVCZb0p2FBo",
        "url": "https://www.youtube.com/watch?v=PVCZb0p2FBo",
        "duration": "Full Lecture",
        "description": "Authoritative IBM Quantum Summer School walkthrough of query models and Grover's search.",
        "objective": "Deepen intuition for oracle reflections and Grover amplitude amplification.",
    },
}


def _pack(
    beginner: str,
    intermediate: str,
    advanced: str,
    analogy_title: str,
    analogy_story: str,
    analogy_works: str,
    analogy_breaks: str,
    widget: str,
    video_key: str | None,
    quick_check: list[dict[str, Any]],
    definitions: list[dict[str, str]],
) -> Dict[str, Any]:
    return {
        "beginner_explanation": beginner.strip(),
        "intermediate_explanation": intermediate.strip(),
        "advanced_explanation": advanced.strip(),
        "analogy": {
            "title": analogy_title,
            "story": analogy_story,
            "where_it_works": analogy_works,
            "where_it_breaks": analogy_breaks,
        },
        "visual_widget_type": widget,
        "video": VERIFIED_VIDEOS.get(video_key) if video_key else None,
        "quick_check": quick_check,
        "key_definitions": definitions,
    }


LESSON_ENRICHMENT: Dict[str, Dict[str, Any]] = {
    "intro-to-quantum-computing": _pack(
        beginner=r"""Every computer you have ever used—your phone, laptop, or game console—thinks using tiny electrical switches called **bits**. Each bit can only be **0** (off) or **1** (on).

A **quantum computer** uses a new kind of building block called a **qubit** (short for *quantum bit*). By harnessing the strange rules of tiny atomic-scale physics, qubits can blend possibilities together and cancel out wrong answers like overlapping ripples on a pond.

Quantum computers will not replace your laptop for browsing or streaming. Instead, they act like specialized scientific accelerators for problems where classical supercomputers run out of memory—such as designing new medicines, battery materials, and molecular catalysts.""",
        intermediate=r"""While $n$ classical bits store strictly one bitstring out of $2^n$ possibilities at any moment, an $n$-qubit register inhabits a $2^n$-dimensional complex statevector space. Algorithms like Grover's search and Quantum Fourier Transform choreograph complex amplitudes so wrong states cancel (**destructive interference**) and target answers reinforce (**constructive interference**).""",
        advanced=r"""Formally, an isolated $n$-qubit register is described by a unit vector $|\psi\rangle \in (\mathbb{C}^2)^{\otimes n} \cong \mathbb{C}^{2^n}$. Tracking arbitrary entangled states classically demands $O(2^n)$ complex floating-point entries, explaining why exact simulation quickly saturates classical RAM around $n \approx 45\text{–}50$ qubits.""",
        analogy_title="Pond Ripples vs. Marching Soldiers",
        analogy_story="Classical computers check paths one step at a time like marching soldiers. Quantum algorithms spread waves across paths like ripples on a pond—peaks combine into tall waves (high probability) while opposite ripples flatten each other out (zero probability).",
        analogy_works="Highlights how quantum speedups rely on wave-like interference canceling wrong answers.",
        analogy_breaks="Pond ripples live in 3D physical water, whereas $n$-qubit amplitudes live in an abstract $2^n$-dimensional space.",
        widget="classical_vs_qubit",
        video_key="how_qubits_work",
        quick_check=[
            {"question": "Why are quantum computers especially exciting for chemistry and molecule design?", "options": ["They play videos faster", "Simulating interacting quantum particles classically requires exponentially growing memory", "They store text files smaller", "They eliminate electricity use"], "correct_index": 1, "explanation": "Tracking quantum interactions requires $2^n$ complex numbers, which grows exponentially for classical RAM.", "wrong_hint": "Think about what grows as 2^n when adding more quantum particles."},
            {"question": "How do quantum algorithms find right answers quickly?", "options": ["By checking every wrong answer and printing all of them", "By amplifying target amplitudes and canceling wrong ones via interference", "By running clocks at infinite speed", "By skipping measurement"], "correct_index": 1, "explanation": "Constructive and destructive interference steer probability toward the correct solution before measurement.", "wrong_hint": "Remember the pond ripples analogy!"},
            {"question": "What does 'dim = 2^n' mean for 4 qubits?", "options": ["8 numbers", "4 numbers", "16 complex amplitudes", "2 numbers"], "correct_index": 2, "explanation": "2^4 = 16 complex probability amplitudes describe a general 4-qubit pure state.", "wrong_hint": "Compute 2 multiplied by itself 4 times."},
        ],
        definitions=[
            {"term": "Bit", "meaning": "A classical binary unit strictly equal to 0 or 1."},
            {"term": "Qubit", "meaning": "A quantum two-state unit capable of coherent superposition."},
            {"term": "Interference", "meaning": "The addition or cancellation of overlapping quantum amplitudes."},
        ],
    ),
    "classical-bits-vs-qubits": _pack(
        beginner=r"""A classical computer uses **bits**. A bit can store either **0** or **1**. Quantum computers use **qubits**, which can exist in a quantum state that combines the possibilities of **0** and **1**.

Wait—what happens when we actually look at (measure) a qubit? Just like pausing a game, the qubit gives us a clean **0** or **1**. The magic happens *before* we measure it: quantum gates smoothly rotate and combine those possibilities in ways ordinary bits never can.

Notice one more cool rule: ordinary logic gates like `AND` throw away information (if `A AND B = 0`, you can't tell which input was 0). Quantum gates (except measurement and reset) never throw away information—every gate is completely **reversible**!""",
        intermediate=r"""Classical Boolean gates (`AND`, `OR`) can be many-to-one and irreversible. Every quantum gate $U$ acting on closed qubits is a **unitary** transformation satisfying $U^\dagger U = I$, guaranteeing reversibility. The quantum counterpart to `NOT` is the **Pauli-X** gate: $X|0\rangle = |1\rangle$ and $X|1\rangle = |0\rangle$.""",
        advanced=r"""In quantum circuit theory, projective measurement extracts 1 classical bit per measured qubit while collapsing coherent off-diagonal density matrix terms. Reversible computation embeds irreversible classical functions into unitary gates $U_f|x, y\rangle = |x, y \oplus f(x)\rangle$.""",
        analogy_title="Light Switch vs. Spinning Coin",
        analogy_story="A classical bit is like a wall light switch: it is strictly ON (1) or OFF (0). A qubit in superposition is often introduced like a spinning coin mid-air: until you slap your hand down to measure it, it isn't fixed to heads or tails.",
        analogy_works="Great for remembering that a qubit combines possibilities before measurement and yields one definite bit when measured.",
        analogy_breaks="A spinning coin is still classical physics—its probabilities are always positive numbers. A real qubit holds complex amplitudes with relative signs/phases that can cancel out!",
        widget="classical_vs_qubit",
        video_key="what_is_qubit_hs",
        quick_check=[
            {"question": "What happens when you measure a qubit in the standard 0/1 basis?", "options": ["You read both 0 and 1 at once", "You always obtain a single classical 0 or 1 outcome", "The qubit disappears forever", "It prints a decimal fraction"], "correct_index": 1, "explanation": "A single measurement always yields one definite classical outcome (0 or 1).", "wrong_hint": "Measuring forces the qubit to pick a side."},
            {"question": "Why is the spinning-coin analogy only an approximation of a qubit?", "options": ["Coins cannot spin fast", "Coins lack complex phases and wave interference", "Coins have three sides", "Qubits are always 1"], "correct_index": 1, "explanation": "Classical coins cannot exhibit negative/complex amplitude interference.", "wrong_hint": "What does a qubit carry besides plain probabilities?"},
            {"question": "Which quantum gate acts like the classical NOT bit-flip?", "options": ["Hadamard (H)", "Pauli-X (X)", "Pauli-Z (Z)", "Barrier"], "correct_index": 1, "explanation": "Pauli-X flips |0⟩ to |1⟩ and |1⟩ to |0⟩.", "wrong_hint": "Think of the X in bit-flip."},
        ],
        definitions=[
            {"term": "Reversible Gate", "meaning": "An operation whose input can always be uniquely recovered from its output."},
            {"term": "Pauli-X Gate", "meaning": "The quantum NOT gate that swaps |0⟩ and |1⟩."},
        ],
    ),
    "qubits-and-dirac-notation": _pack(
        beginner=r"""Physicists needed a clean shorthand for writing quantum states without drawing big brackets every time—so Paul Dirac invented **bra-ket notation**!

Whenever you see `|0⟩` or `|1⟩`, just read the vertical bar and angle bracket `| ... ⟩` (called a **ket**) as a label for a quantum state vector.
- `|0⟩` means the qubit is cleanly in state **0**.
- `|1⟩` means the qubit is cleanly in state **1**.
- When two qubits sit side by side, we write `|q1 q0⟩` (for example `|10⟩` in Qiskit means `q1 = 1` and `q0 = 0`—Qiskit reads right-to-left like ordinary decimal numbers where the ones-digit is on the right!).""",
        intermediate=r"""A **ket** $|\psi\rangle$ denotes a column vector in $\mathbb{C}^n$, and a **bra** $\langle\phi| = |\phi\rangle^\dagger$ is its conjugate-transpose row vector. Basis states $|0\rangle = [1,0]^T$ and $|1\rangle = [0,1]^T$ are orthonormal ($\langle 0|1\rangle = 0, \langle 0|0\rangle = 1$). Multi-qubit states combine via tensor product $|q_1\rangle \otimes |q_0\rangle = |q_1 q_0\rangle$.""",
        advanced=r"""Dirac notation maps directly to inner-product Hilbert space operations: $\langle\phi|\psi\rangle$ gives probability amplitudes between states, while outer products $|\psi\rangle\langle\psi|$ form rank-1 density projectors.""",
        analogy_title="Mailing Labels for State Vectors",
        analogy_story="Instead of writing out a full street address column [1, 0] every sentence, a ket like |0⟩ acts like a clean nickname tag on an envelope.",
        analogy_works="Shows that |0⟩ and |1⟩ are concise labels for orthogonal basis directions.",
        analogy_breaks="Unlike paper tags, kets can be scaled by complex numbers and added together.",
        widget="classical_vs_qubit",
        video_key="how_qubits_work",
        quick_check=[
            {"question": "In Qiskit's bitstring '10', which qubit is equal to 1?", "options": ["q0 = 1, q1 = 0", "q1 = 1, q0 = 0", "Both are 1", "Neither"], "correct_index": 1, "explanation": "Qiskit uses little-endian ordering: rightmost digit is q0 ('0'), leftmost is q1 ('1').", "wrong_hint": "Think of normal numbers: the rightmost digit is the smallest place value (q0)."},
            {"question": "What does ⟨0|1⟩ equal?", "options": ["1", "0", "-1", "i"], "correct_index": 1, "explanation": "|0⟩ and |1⟩ are orthogonal (perpendicular), so their inner product is 0.", "wrong_hint": "Can a state prepared as |0⟩ ever measure as 1 without any gates?"},
        ],
        definitions=[
            {"term": "Ket |ψ⟩", "meaning": "Dirac symbol for a quantum state column vector."},
            {"term": "Little-Endian Ordering", "meaning": "Qiskit convention placing q0 at the rightmost bit position."},
        ],
    ),
    "complex-numbers-and-quantum-states": _pack(
        beginner=r"""Why do quantum states use two numbers called **amplitudes** instead of plain percentages?

Suppose a coin has a 50% chance of heads and 50% tails—those percentages can only ever add up, never cancel out. Quantum amplitudes are like **arrows that have both a length and a direction (phase)**.
- The **squared length** of an arrow tells you the chance of measuring `0` or `1`.
- The **direction (angle)**—called **relative phase**—decides whether two arrows reinforce or cancel each other when a later gate combines them!

Multiplying *all* arrows together by the same rotation (**global phase**) makes zero difference, just like spinning a whole map doesn't change distances between cities. Only the *difference* in angle between `|0⟩` and `|1⟩` matters.""",
        intermediate=r"""For $|\psi\rangle = \alpha|0\rangle + \beta|1\rangle$, normalization demands $|\alpha|^2 + |\beta|^2 = 1$, where $P(0) = |\alpha|^2$ and $P(1) = |\beta|^2$. States like $|+\rangle = \frac{|0\rangle+|1\rangle}{\sqrt{2}}$ and $|+i\rangle = \frac{|0\rangle+i|1\rangle}{\sqrt{2}}$ both measure 50/50 in the Z-basis, yet differ by a $\pi/2$ **relative phase** detectable after applying $S^\dagger$ or $H$.""",
        advanced=r"""Global phase $e^{i\gamma}|\psi\rangle$ leaves the projective ray $\rho = |\psi\rangle\langle\psi|$ invariant. Relative phase $\phi$ in $\cos(\theta/2)|0\rangle + e^{i\phi}\sin(\theta/2)|1\rangle$ determines off-diagonal coherences $\rho_{01} = \frac{1}{2}\sin\theta e^{-i\phi}$.""",
        analogy_title="Clock Hands (Length + Angle)",
        analogy_story="Think of each quantum amplitude as a tiny clock hand: its length squared sets how likely that outcome is, while the hour it points to (its phase angle) controls how waves add or cancel later.",
        analogy_works="Captures both magnitude and relative angle intuitively without complex arithmetic.",
        analogy_breaks="Clock hands live in 2D space, whereas quantum amplitudes combine linearly in complex vector spaces.",
        widget="interference",
        video_key="superposition_qiskit",
        quick_check=[
            {"question": "If |ψ⟩ = 0.6|0⟩ + 0.8i|1⟩, what is the probability of measuring 1?", "options": ["0.80 (80%)", "0.64 (64%)", "0.36 (36%)", "1.00"], "correct_index": 1, "explanation": "P(1) = |0.8i|² = 0.64, and P(0) = 0.6² = 0.36 (0.36 + 0.64 = 1).", "wrong_hint": "Remember to square the magnitude of the amplitude!"},
            {"question": "Do |+⟩ = (|0⟩+|1⟩)/√2 and |+i⟩ = (|0⟩+i|1⟩)/√2 give different 0/1 probabilities?", "options": ["Yes, |+i⟩ never gives 0", "No—both give 50% 0 and 50% 1 in Z-basis, though their relative phases differ", "Yes, |+i⟩ gives 75% 1", "|+i⟩ is invalid"], "correct_index": 1, "explanation": "|1/√2|² = |i/√2|² = 0.5, so Z-basis probabilities match even though they sit at +X vs +Y on the Bloch sphere.", "wrong_hint": "Square both magnitudes: |1/√2|² and |i/√2|²."},
        ],
        definitions=[
            {"term": "Probability Amplitude", "meaning": "Complex weight whose squared magnitude equals measurement probability."},
            {"term": "Relative Phase", "meaning": "Phase angle difference between |0⟩ and |1⟩ components that drives interference."},
        ],
    ),
    "the-bloch-sphere": _pack(
        beginner=r"""Instead of memorizing equations, physicists draw a **3D globe** called the **Bloch Sphere** to picture what one qubit is doing!

- At the **North Pole** sits pure **|0⟩**.
- At the **South Pole** sits pure **|1⟩**.
- Around the **Equator** sit equal 50/50 superpositions! Moving east-west around the equator changes the qubit's **relative phase** (without changing its 50/50 measurement odds).

Every single-qubit gate is literally just tilting or spinning the arrow inside this globe! Try dragging the sliders in the interactive explorer below to watch the arrow move and see how probabilities respond live.""",
        intermediate=r"""Any single-qubit pure state maps onto the unit sphere surface via $|\psi\rangle = \cos(\theta/2)|0\rangle + e^{i\phi}\sin(\theta/2)|1\rangle$, with Cartesian coordinates $(x, y, z) = (\sin\theta\cos\phi, \sin\theta\sin\phi, \cos\theta)$. Note that orthogonal states $|0\rangle$ and $|1\rangle$ sit $180^\circ$ apart at $+Z$ and $-Z$.""",
        advanced=r"""For mixed or entangled subsystems described by reduced density matrix $\rho = \frac{1}{2}(I + \vec{r}\cdot\vec{\sigma})$, the Bloch vector length $|\vec{r}| = \sqrt{2\text{Tr}(\rho^2)-1} \le 1$ measures local purity: $|\vec{r}| = 1$ on the surface (pure) vs. $|\vec{r}| < 1$ inside the ball (entangled/mixed).""",
        analogy_title="A 3D Planet Compass for One Qubit",
        analogy_story="North Pole means 100% chance of 0; South Pole means 100% chance of 1; anywhere along the equator gives a 50/50 split while longitude encodes phase.",
        analogy_works="Accurately captures latitude = probability split and longitude = relative phase.",
        analogy_breaks="A multi-qubit entangled state cannot be drawn as separate arrows on two surfaces—entangled qubits shrink toward the center of the globe!",
        widget="bloch",
        video_key="how_qubits_work",
        quick_check=[
            {"question": "If the Bloch arrow points straight along the equator (Z = 0), what are P(0) and P(1)?", "options": ["100% / 0%", "0% / 100%", "50% / 50%", "75% / 25%"], "correct_index": 2, "explanation": "Along the equator, θ = 90°, so cos²(45°) = sin²(45°) = 0.5.", "wrong_hint": "Halfway between North Pole (100% |0⟩) and South Pole (100% |1⟩)."},
            {"question": "What does an arrow shrinking to length 0 at the center of the Bloch sphere mean?", "options": ["The qubit broke", "The qubit is entangled with another qubit (maximally mixed local state)", "The qubit is definitely |0⟩", "The qubit is definitely |1⟩"], "correct_index": 1, "explanation": "Partial trace over an entangled partner yields a mixed reduced state inside the sphere.", "wrong_hint": "Pure unentangled states always have arrow length 1."},
        ],
        definitions=[
            {"term": "Bloch Sphere", "meaning": "3D unit sphere mapping single-qubit states and rotations geometrically."},
            {"term": "Polar Angle θ", "meaning": "Tilt from North Pole |0⟩ toward South Pole |1⟩ determining measurement odds."},
        ],
    ),
    "quantum-superposition": _pack(
        beginner=r"""**Superposition** simply means a qubit can be in a smooth blend of `|0⟩` and `|1⟩` at the same time before measurement.

The most famous way to create superposition is the **Hadamard gate (`H`)**. Starting from `|0⟩`:
1. Apply `H` -> your qubit enters `|+⟩`, a perfectly balanced 50/50 superposition.
2. Measure it once -> you get **either** `0` **or** `1` randomly.
3. Repeat 1,000 times -> about half come back `0` and half come back `1`!

Crucially, superposition is **not** "we forgot whether the qubit is 0 or 1." Before measurement, applying a *second* `H` gate brings the qubit back to **100% `|0⟩`** every single time—proving both possibilities coexisted and interfered coherently!""",
        intermediate=r"""Applying $H$ to $|0\rangle$ creates $|+\rangle = \frac{1}{\sqrt{2}}(|0\rangle + |1\rangle)$; applying $H^{\otimes n}$ prepares a uniform superposition $\frac{1}{\sqrt{2^n}}\sum_{x}|x\rangle$. Biased superpositions can be tuned smoothly via $R_Y(\theta)|0\rangle = \cos(\theta/2)|0\rangle + \sin(\theta/2)|1\rangle$.""",
        advanced=r"""Coherent superposition preserves off-diagonal terms $\rho_{01} = \alpha\beta^*$, distinguishing a pure state $|+\rangle\langle +|$ from a maximally mixed classical coin $\frac{1}{2}(|0\rangle\langle 0| + |1\rangle\langle 1|)$.""",
        analogy_title="Two Musical Notes Played Together",
        analogy_story="Just as a musical chord blends C and G into one richer sound wave rather than playing one secret note behind a curtain, superposition blends |0⟩ and |1⟩ amplitudes into one coherent quantum wave.",
        analogy_works="Explains why coherent combinations behave differently from hidden classical randomness.",
        analogy_breaks="You can hear two frequencies in one chord simultaneously, whereas a single Z-basis qubit measurement returns only one bit.",
        widget="superposition",
        video_key="superposition_qiskit",
        quick_check=[
            {"question": "What happens if you apply Hadamard (H) twice to |0⟩ without measuring in between?", "options": ["50% 0 and 50% 1", "Always 100% |0⟩", "Always 100% |1⟩", "Error"], "correct_index": 1, "explanation": "H² = I, so applying H twice interferes amplitudes back to 100% |0⟩!", "wrong_hint": "Superposition is reversible interference, not ordinary random coin tossing."},
            {"question": "Which gate puts |0⟩ into equal superposition |+⟩?", "options": ["X", "H", "Z", "I"], "correct_index": 1, "explanation": "The Hadamard gate H maps |0⟩ to (|0⟩ + |1⟩)/√2.", "wrong_hint": "Starts with H."},
        ],
        definitions=[
            {"term": "Superposition", "meaning": "Coherent quantum linear combination of basis states with complex amplitudes."},
            {"term": "Hadamard Gate (H)", "meaning": "Single-qubit gate mapping |0⟩ → |+⟩ and |1⟩ → |-⟩."},
        ],
    ),
    "quantum-measurement": _pack(
        beginner=r"""Before measurement, a qubit carries smooth quantum amplitudes. The moment you **measure** it:
1. It gives you one ordinary classical bit: **`0`** or **`1`**.
2. Its superposition **collapses**—if you got `1`, the qubit is now strictly `|1⟩`.

Because each measurement returns only one random sample (like rolling a weighted die once), quantum engineers run the same circuit hundreds or thousands of times—each run is called a **shot**—and build a bar chart of outcomes! Try pressing **Measure 1 Shot** vs **Run 100 Shots** below to watch the histogram settle toward the true theoretical probability.""",
        intermediate=r"""By **Born's rule**, projective measurement in the computational basis yields outcome $m \in \{0,1\}^n$ with theoretical probability $P(m) = |\langle m|\psi\rangle|^2$. Over $N$ independent shots, sampled count frequencies $\hat{p} = c_m/N$ fluctuate with binomial standard error $\sigma = \sqrt{p(1-p)/N}$.""",
        advanced=r"""Generalized projective measurements correspond to orthogonal projectors $\Pi_m = |m\rangle\langle m|$ yielding post-measurement state $\frac{\Pi_m|\psi\rangle}{\sqrt{\langle\psi|\Pi_m|\psi\rangle}}$. Mid-circuit measurements convert pure ensembles into classical mixtures unless conditioned forward.""",
        analogy_title="Checking a Weighted Die Over Many Rolls",
        analogy_story="One roll of a die only tells you one face; rolling it 1,000 times reveals its underlying bias. Similarly, 1,024 quantum shots reveal the theoretical probability curve.",
        analogy_works="Explains why finite-shot counts deviate slightly from exact 50/50 theoretical bars.",
        analogy_breaks="A die already has a face hidden in mid-air, whereas measurement actively collapses a coherent quantum state.",
        widget="measurement",
        video_key="superposition_qiskit",
        quick_check=[
            {"question": "Why don't 1,000 shots of H|0⟩ always give an exact 500 / 500 split?", "options": ["The simulator is broken", "Each shot is an independent probabilistic sample following Born's rule", "Hadamard favors 0", "Shots leak memory"], "correct_index": 1, "explanation": "Just like 1,000 fair coin tosses, binomial variance causes slight fluctuations around 500.", "wrong_hint": "Think of tossing a fair coin 1,000 times."},
            {"question": "What happens if you measure a collapsed qubit a second time immediately with no gates in between?", "options": ["50/50 random again", "Same outcome 100% of the time", "Opposite outcome", "Undefined"], "correct_index": 1, "explanation": "Measurement collapses the qubit onto the observed basis eigenstate |0⟩ or |1⟩.", "wrong_hint": "Once collapsed, there is no superposition left."},
        ],
        definitions=[
            {"term": "Born's Rule", "meaning": "Law stating measurement probability equals the squared magnitude of the state's amplitude."},
            {"term": "Shots", "meaning": "Number of repeated executions used to sample measurement statistics."},
        ],
    ),
    "single-qubit-gates": _pack(
        beginner=r"""Think of single-qubit gates as precision **3D rotations** on a single qubit:
- **`X` (Bit Flip):** Flips `|0⟩ ↔ |1⟩` (quantum `NOT` gate).
- **`Z` (Phase Flip):** Leaves `|0⟩` alone and flips the sign of `|1⟩` (`|+⟩ ↔ |-⟩`).
- **`Y`:** Flips both bit and phase together.
- **`H` (Hadamard):** Creates 50/50 superposition (`|0⟩ → |+⟩`).
- **`S` & `T`:** Quarter-turn and eighth-turn phase twists around the equator.
- **`RX(θ), RY(θ), RZ(θ)`:** Smooth rotation dials for any angle you choose!

Use the interactive Gate Animator below to test any gate on `|0⟩` or `|+⟩` and watch the state transform live.""",
        intermediate=r"""All single-qubit gates are $2\times 2$ unitary matrices $U$ satisfying $U^\dagger U = I$. Pauli gates $\{X, Y, Z\}$ perform $\pi$ rotations; Clifford gates $\{H, S\}$ generate stabilizer circuits; adding non-Clifford $T = \text{diag}(1, e^{i\pi/4})$ achieves single-qubit universality alongside continuous Euler rotations $R_X, R_Y, R_Z$.""",
        advanced=r"""Any $U \in SU(2)$ decomposes exactly via ZYZ angles $U = R_Z(\beta)R_Y(\gamma)R_Z(\delta)$ up to global phase. Notice $SX = \frac{1}{2}\begin{bmatrix}1+i&1-i\\1-i&1+i\end{bmatrix}$ satisfies $SX^2 = X$.""",
        analogy_title="Precision Joystick Rotations on a Gyroscope",
        analogy_story="Just as pitch, roll, and yaw controls steer an airplane nose in 3D, RX, RY, and RZ steer a qubit arrow anywhere on the Bloch sphere.",
        analogy_works="Correctly conveys continuous reversible rotations around X, Y, Z axes.",
        analogy_breaks="Spinor rotations rotate the Bloch vector by θ while qubit amplitudes evolve by θ/2.",
        widget="gates",
        video_key="how_qubits_work",
        quick_check=[
            {"question": "What is the main difference between Pauli-X and Pauli-Z gates?", "options": ["X flips 0↔1 probabilities; Z flips relative phase of |1⟩", "Z flips 0↔1; X does nothing", "Both delete qubits", "They are identical"], "correct_index": 0, "explanation": "X is a bit-flip around the X-axis; Z is a phase-flip around the Z-axis.", "wrong_hint": "Remember which one maps |+⟩ to |-⟩ vs |0⟩ to |1⟩."},
            {"question": "Which gate squares to Pauli-X (SX² = X)?", "options": ["H", "S", "√X (SX)", "T"], "correct_index": 2, "explanation": "SX is literally the square root of X (π/2 X-rotation).", "wrong_hint": "Look at its name: Square-Root of X."},
        ],
        definitions=[
            {"term": "Unitary Gate", "meaning": "Norm-preserving reversible matrix operation (U†U = I)."},
            {"term": "Phase Gate (S, T, P)", "meaning": "Gates rotating only the relative phase of |1⟩ without altering |0⟩/|1⟩ probabilities."},
        ],
    ),
    "multi-qubit-gates": _pack(
        beginner=r"""Single-qubit gates manipulate one qubit at a time—to make qubits **work together**, we use multi-qubit gates:
- **CNOT (`CX`):** Has one **Control** dot and one **Target** `⊕`. If Control is `1`, flip Target! If Control is `0`, leave Target alone.
- **CZ:** Flips the phase sign of `|11⟩` to `-|11⟩` (symmetric!).
- **SWAP:** Trades places between two qubits (`|01⟩ ↔ |10⟩`).
- **Toffoli (`CCX`):** Has **two Controls** and one Target—flips Target *only* when both controls are `1` (quantum `AND` gate!).

Watch out for a common trap: placing `CNOT` alone on ordinary `|10⟩` does **not** entangle anything—it just outputs `|11⟩`. Entanglement happens when the Control qubit starts in superposition!""",
        intermediate=r"""Controlled unitaries apply $U$ on the target subspace conditioned on control $|1\rangle$: $\text{CNOT}|c,t\rangle = |c, t\oplus c\rangle$, $\text{CCX}|a,b,c\rangle = |a,b, c\oplus(a\cdot b)\rangle$. Together with single-qubit gates, CNOT is universal for all multi-qubit unitary operators.""",
        advanced=r"""In 4×4 matrix form, $\text{CNOT}_{c\to t} = |0\rangle\langle 0|_c \otimes I_t + |1\rangle\langle 1|_c \otimes X_t$. Note $\text{SWAP} = \text{CX}_{01}\text{CX}_{10}\text{CX}_{01}$ and $\text{CZ} = (I \otimes H)\text{CX}(I \otimes H)$.""",
        analogy_title="If-Then Teamwork Between Qubits",
        analogy_story="CNOT works like a light switch guard: 'ONLY IF switch A is ON, toggle switch B.' Toffoli checks two guards: 'ONLY IF both A and B are ON, toggle C.'",
        analogy_works="Explains conditional logic cleanly on basis states.",
        analogy_breaks="When the control guard is in superposition, the 'if-then' runs across quantum amplitudes simultaneously, creating entanglement!",
        widget="gates",
        video_key="how_qubits_work",
        quick_check=[
            {"question": "What does CNOT(q0 → q1) output when applied to |q1 q0⟩ = |01⟩ (q0=1, q1=0)?", "options": ["Entangled Bell state", "|11⟩ (separable)", "|00⟩", "|10⟩"], "correct_index": 1, "explanation": "Since control q0 is definitely |1⟩, CNOT flips q1 from 0 to 1, giving separable |11⟩.", "wrong_hint": "Is q0 in superposition? No, q0 is strictly 1."},
            {"question": "Which multi-qubit gate flips the target only when BOTH controls are |1⟩?", "options": ["SWAP", "CZ", "Toffoli (CCX)", "CH"], "correct_index": 2, "explanation": "Toffoli (CCX) is a doubly-controlled NOT gate.", "wrong_hint": "Double C = two controls!"},
        ],
        definitions=[
            {"term": "CNOT (CX)", "meaning": "Two-qubit gate flipping the target iff the control qubit is |1⟩."},
            {"term": "Toffoli (CCX)", "meaning": "Three-qubit doubly-controlled NOT gate."},
        ],
    ),
    "quantum-circuits": _pack(
        beginner=r"""A **quantum circuit** is a visual timeline showing how gates act on qubits from left to right:
- Each horizontal wire represents one qubit (`q0`, `q1`, ...), starting at `|0⟩` on the left.
- Columns (`t0, t1, t2, ...`) represent time steps. Gates stacked in the *same* column on different wires execute simultaneously!
- **Circuit Depth** counts how many sequential time layers the circuit needs—shorter depth means less noise on real quantum chips!
- **Barriers (`||`)** act as visual dividers between stages without changing the math.""",
        intermediate=r"""Circuit diagrams execute **left-to-right**, whereas matrix operator notation applies **right-to-left**: $U_2 U_1 |0\rangle$ places $U_1$ in column `t0` and $U_2$ in column `t1`. Parallel gates on disjoint wires form a tensor product $U_A \otimes U_B$ of depth 1.""",
        advanced=r"""Minimizing 2-qubit gate count and circuit depth is critical in NISQ compilation because 2-qubit entangling errors and decoherence scale exponentially with depth.""",
        analogy_title="Musical Sheet Staff for Qubits",
        analogy_story="Just as a musical staff reads time from left to right with multiple instruments playing vertically stacked notes in unison, a quantum circuit reads left to right with parallel gates stacked vertically.",
        analogy_works="Captures time flow, parallelism, and vertical multi-qubit chords accurately.",
        analogy_breaks="Unlike sheet music, quantum wires preserve reversible unitarity until measurement.",
        widget="gates",
        video_key="deutsch_jozsa_code",
        quick_check=[
            {"question": "If H is on q0 at column t0 and X is on q1 at column t0, what is the circuit depth?", "options": ["2", "1", "0", "3"], "correct_index": 1, "explanation": "Gates on separate wires in the same column run in parallel, so circuit depth is 1.", "wrong_hint": "Both gates happen at the same time step t0."},
            {"question": "In what order are quantum circuit diagrams read in time?", "options": ["Right to left", "Left to right", "Bottom to top", "Randomly"], "correct_index": 1, "explanation": "Time flows from left (initial |0⟩) to right (measurement).", "wrong_hint": "Start at |0⟩ on the left."},
        ],
        definitions=[
            {"term": "Circuit Depth", "meaning": "Longest sequential path of gate layers from input to output."},
            {"term": "Barrier", "meaning": "Visual/compiler divider preventing gate reordering across columns."},
        ],
    ),
    "quantum-entanglement": _pack(
        beginner=r"""**Quantum entanglement** is one of the coolest discoveries in physics: two qubits can become so deeply linked that they share **one joint quantum state**, even if separated by kilometers!

In a simple unentangled pair, you can describe `q0` on its own and `q1` on its own. When entangled, **neither qubit has a fixed 0 or 1 individually**—yet the moment you measure `q0`, you instantly know what `q1` will measure too!

Important science check: **entanglement NEVER sends messages faster than light.** To someone holding only `q1`, their outcomes still look completely 50/50 random until you call or text them what `q0` measured!""",
        intermediate=r"""A multi-qubit state $|\Psi\rangle_{AB}$ is **entangled** iff it cannot be factored as $|\psi_A\rangle \otimes |\psi_B\rangle$. Tracing out qubit B produces a mixed reduced density matrix $\rho_A = \text{Tr}_B(|\Psi\rangle\langle\Psi|)$ with purity $\text{Tr}(\rho_A^2) < 1$ and shrunk Bloch length $|\vec{r}_A| < 1$.""",
        advanced=r"""For maximally entangled bipartite pure states, $\rho_A = I/2$, von Neumann entanglement entropy $S(\rho_A) = -\text{Tr}(\rho_A\log_2\rho_A) = 1$ ebit, and measurement correlations violate the CHSH Bell inequality up to $2\sqrt{2}$.""",
        analogy_title="A Pair of Magic Left & Right Shoes",
        analogy_story="Put a left shoe and a right shoe into two sealed boxes and mail them far apart. Opening one box immediately reveals which shoe is in the other box.",
        analogy_works="Shows why finding out your partner's state instantaneously does not transmit a controllable faster-than-light signal.",
        analogy_breaks="Shoes already existed as left/right inside the closed boxes. Entangled qubits had no pre-assigned 0/1 outcomes prior to measurement!",
        widget="entanglement",
        video_key="how_qubits_work",
        quick_check=[
            {"question": "Can entanglement be used to send a message faster than light?", "options": ["Yes, always", "No—individual measurements look 50/50 random until classical results are compared", "Only with 3 qubits", "Only using X gates"], "correct_index": 1, "explanation": "The no-communication theorem proves local measurements never transmit signals faster than light.", "wrong_hint": "What does Bob see if Alice doesn't tell him her result? Just 50/50 randomness!"},
            {"question": "How does QCTutor verify whether qubits are truly entangled?", "options": ["Just checking if CX appears", "Computing partial-trace single-qubit purity < 1", "Guessing randomly", "Checking shot counts"], "correct_index": 1, "explanation": "Reduced density matrix purity < 1 certifies true entanglement mathematically.", "wrong_hint": "Remember CNOT on |10⟩ does NOT entangle!"},
        ],
        definitions=[
            {"term": "Entanglement", "meaning": "Non-separable multi-qubit quantum correlation that cannot factor into single-qubit states."},
            {"term": "Reduced Purity", "meaning": "Tr(ρ²); equals 1 for unentangled pure qubits and drops to 0.5 for maximally entangled Bell pairs."},
        ],
    ),
    "bell-states": _pack(
        beginner=r"""A **Bell state** is the simplest, purest example of quantum entanglement between two qubits—and you can build it in just **two gates**!

1. Put `q0` into 50/50 superposition with a **Hadamard (`H`)** gate.
2. Connect `q0` (Control) to `q1` (Target) with a **CNOT (`CX`)** gate.

Now look at the outcomes: instead of seeing `00, 01, 10, 11` equally, you **ONLY ever measure `00` (50%) or `11` (50%)**! Qubit `q0` and `q1` are locked in twin lockstep. Flip `q1` with an `X` gate beforehand, and you get the opposite twin state (`01` or `10`)! Try running the live Qiskit Bell Circuit below.""",
        intermediate=r"""The four maximally entangled Bell basis states are $|\Phi^{\pm}\rangle = \frac{|00\rangle \pm |11\rangle}{\sqrt{2}}$ and $|\Psi^{\pm}\rangle = \frac{|01\rangle \pm |10\rangle}{\sqrt{2}}$, generated by $H(0)$ followed by $\text{CX}(0\to 1)$ from the four computational basis inputs $|00\rangle, |01\rangle, |10\rangle, |11\rangle$.""",
        advanced=r"""In Qiskit: `qc = QuantumCircuit(2); qc.h(0); qc.cx(0, 1)` maps $|00\rangle \to |\Phi^+\rangle$. Each single-qubit reduced state satisfies $\rho_0 = \rho_1 = I/2$, placing both Bloch vectors at the origin $(0,0,0)$.""",
        analogy_title="Quantum Twin Dice",
        analogy_story="Imagine two quantum dice in separate rooms that each roll 0 or 1 randomly—yet every single time you compare notes, both rolled the exact same number!",
        analogy_works="Captures 50/50 local randomness paired with 100% joint correlation.",
        analogy_breaks="Works across arbitrary rotated measurement bases too, unlike ordinary correlated dice.",
        widget="entanglement",
        video_key="how_qubits_work",
        quick_check=[
            {"question": "Which two gates starting from |00⟩ create the Bell state (|00⟩ + |11⟩)/√2?", "options": ["X(0), CX(0,1)", "H(0), CX(0,1)", "H(0), H(1)", "SWAP(0,1)"], "correct_index": 1, "explanation": "H(0) creates superposition and CX(0,1) entangles q1 to match q0.", "wrong_hint": "First create superposition on q0, then conditionally flip q1."},
            {"question": "In |Φ+⟩ = (|00⟩ + |11⟩)/√2, what is the probability of measuring '01'?", "options": ["50%", "25%", "0%", "100%"], "correct_index": 2, "explanation": "'01' and '10' have zero amplitude in |Φ+⟩.", "wrong_hint": "Look at which basis states appear in (|00⟩ + |11⟩)/√2."},
        ],
        definitions=[
            {"term": "Bell State |Φ+⟩", "meaning": "Canonical two-qubit maximally entangled state (|00⟩ + |11⟩)/√2."},
        ],
    ),
    "quantum-teleportation": _pack(
        beginner=r"""No, **quantum teleportation** doesn't beam people across galaxies! Instead, it transfers an **unknown quantum state** from Alice's qubit (`q0`) to Bob's qubit (`q2`) without ever sending the physical qubit itself.

Why can't Alice just measure `q0` and email the state? Because measuring destroys the superposition! Instead, Alice and Bob follow 3 clever steps:
1. Share an entangled **Bell pair** (`q1` for Alice, `q2` for Bob).
2. Alice entangles her message qubit `q0` with `q1`, measures both, and emails her **2 ordinary classical bits** (`c0, c1`) to Bob.
3. Based on those 2 bits, Bob applies an `X` and/or `Z` correction to `q2`—and `q2` transforms into Alice's exact original state!""",
        intermediate=r"""Given $|\psi\rangle_0 |\Phi^+\rangle_{12}$, applying $\text{CX}(0\to 1)$ then $H(0)$ rewrites the 3-qubit state into four Bell outcomes on `(q0, q1)` paired with $Z^{c_0} X^{c_1}|\psi\rangle$ on `q2`. Measuring `q0 -> c0, q1 -> c1` and applying `X(2) if c1==1` and `Z(2) if c0==1` recovers exact $|\psi\rangle$ on `q2`.""",
        advanced=r"""Because Alice's original qubit `q0` collapses during Bell measurement, quantum teleportation strictly obeys the **No-Cloning Theorem** and respects special relativity via the 2-bit classical communication channel.""",
        analogy_title="Sending a Secret Recipe Using a Shared Magic Pair",
        analogy_story="Alice can't photocopy a delicate quantum state, so she compares it against half of a shared entangled pair, sends 2 classical correction clues to Bob, and Bob adjusts his partner qubit into an exact match.",
        analogy_works="Highlights why 2 classical bits must travel at normal speed and why Alice's original state is erased.",
        analogy_breaks="Bob's qubit already existed locally—only the quantum *state* was reconstructed.",
        widget="algorithms",
        video_key="how_qubits_work",
        quick_check=[
            {"question": "How many classical bits must Alice send Bob to complete teleportation?", "options": ["0 bits", "1 bit", "2 classical bits", "8 bits"], "correct_index": 2, "explanation": "Alice measures 2 qubits (q0 and q1), telling Bob whether to apply X and/or Z corrections.", "wrong_hint": "Two Pauli corrections (X and Z) each need a 0/1 flag."},
            {"question": "Does Alice keep a duplicate copy of |ψ⟩ after teleportation?", "options": ["Yes, now there are two copies", "No—Alice's measurement collapses her original qubit (no-cloning)", "Only on Tuesday", "Only if |ψ⟩ = |0⟩"], "correct_index": 1, "explanation": "Quantum states cannot be cloned; Alice's original state collapses when Bob receives it.", "wrong_hint": "Think of the No-Cloning Theorem."},
        ],
        definitions=[
            {"term": "Classical Feed-Forward", "meaning": "Applying quantum gates conditioned on earlier classical measurement results."},
        ],
    ),
    "quantum-interference": _pack(
        beginner=r"""Here is the secret sauce behind almost every quantum speedup: **quantum interference**.

When two quantum paths lead to the same measurement outcome:
- If both arrows point the **same direction**, they add up (**constructive interference**) -> higher probability!
- If they point in **opposite directions** (`+` and `-`), they wipe each other out (**destructive interference**) -> **0% probability**!

Try adjusting the **Phase Dial ($\phi$)** in the Quantum Interference Wave widget below (`H -> P(φ) -> H`): watch how turning the dial flips the qubit smoothly from 100% `|0⟩` to 100% `|1⟩` without ever using an `X` gate!""",
        intermediate=r"""In the interferometer $H P(\phi) H |0\rangle$, the first $H$ splits amplitude equally; $P(\phi)$ imparts relative phase $e^{i\phi}$ onto $|1\rangle$; the second $H$ produces $P(0) = \cos^2(\phi/2)$ and $P(1) = \sin^2(\phi/2)$. At $\phi = \pi$ ($P(\pi)=Z$), $HZH = X$ flips $|0\rangle \to |1\rangle$ deterministically.""",
        advanced=r"""In multi-qubit algorithms, **phase kickback** transfers an oracle eigenvalue $(-1)^{f(x)}$ from an ancilla in $|-\rangle$ onto the control input superposition, enabling global Hadamard interference across all $2^n$ bitstrings simultaneously.""",
        analogy_title="Noise-Canceling Headphones for Quantum Waves",
        analogy_story="Noise-canceling headphones play an upside-down sound wave so ambient noise cancels out to silence. Quantum interference uses opposite phases so wrong answers cancel to zero probability!",
        analogy_works="Explains why negative/opposite amplitudes cancel probabilities to zero.",
        analogy_breaks="Headphones cancel sound waves in air; quantum algorithms cancel complex probability amplitudes in Hilbert space.",
        widget="interference",
        video_key="deutsch_jozsa_qiskit",
        quick_check=[
            {"question": "What does the sequence H → Z → H do to |0⟩?", "options": ["Leaves it at |0⟩", "Turns it into |1⟩ with 100% probability", "Gives 50/50", "Entangles it"], "correct_index": 1, "explanation": "Destructive interference cancels |0⟩ and constructive interference amplifies |1⟩ (HZH = X).", "wrong_hint": "Remember Z flips the phase between H gates."},
            {"question": "Why can quantum amplitudes cancel out while ordinary classical probabilities cannot?", "options": ["Classical probabilities are always ≥ 0; quantum amplitudes can have opposite signs/phases", "Quantum computers round down", "Amplitudes are integers", "Measurement deletes negative states"], "correct_index": 0, "explanation": "Adding +0.5 and -0.5 equals 0 before squaring, whereas positive classical probabilities only add up.", "wrong_hint": "Can two positive numbers add to zero?"},
        ],
        definitions=[
            {"term": "Constructive Interference", "meaning": "Amplitudes aligned in phase adding together to boost probability."},
            {"term": "Destructive Interference", "meaning": "Opposite-phase amplitudes canceling out to reduce probability toward zero."},
        ],
    ),
    "deutsch-jozsa-algorithm": _pack(
        beginner=r"""Suppose someone gives you a mystery black-box machine that takes $n$ binary switches and outputs `0` or `1`, promising either:
- **Constant:** It always outputs the exact same answer (`all 0s` or `all 1s`).
- **Balanced:** It outputs `0` for half the inputs and `1` for the other half.

Classically, if $n=20$ bits, you might have to test over **500,000 inputs** before being 100% sure! The **Deutsch–Jozsa algorithm** solves it in **just ONE query** by feeding a uniform superposition into the mystery box and watching whether `00...0` cancels out via interference!""",
        intermediate=r"""Prepare $n$ inputs in $|0\rangle$ and 1 ancilla in $|1\rangle$, apply $H^{\otimes (n+1)}$, query $U_f|x\rangle|-\rangle = (-1)^{f(x)}|x\rangle|-\rangle$ (**phase kickback**), and apply $H^{\otimes n}$ to inputs. The amplitude of $|0\rangle^{\otimes n}$ equals $\frac{1}{2^n}\sum_x (-1)^{f(x)}$, which is $\pm 1$ if $f$ is constant and **strictly 0** if $f$ is balanced.""",
        advanced=r"""Deutsch–Jozsa established the first exponential separation ($O(1)$ vs $O(2^{n-1}+1)$) in the deterministic oracle query complexity model, showcasing phase kickback and Walsh–Hadamard transforms.""",
        analogy_title="Checking All Piano Keys with One Resonance Test",
        analogy_story="Instead of pressing keys one by one to hear whether all strings are identical or split 50/50, striking a chord lets matching vibrations cancel or resonate in a single test.",
        analogy_works="Illustrates querying an entire superposition in 1 oracle call and reading a global interference pattern.",
        analogy_breaks="Real-world speedups require structured circuits rather than arbitrary black boxes.",
        widget="algorithms",
        video_key="deutsch_jozsa_qiskit",
        quick_check=[
            {"question": "How many oracle queries does Deutsch–Jozsa need to decide constant vs. balanced?", "options": ["1 query", "n queries", "2^(n-1) + 1 queries", "2^n queries"], "correct_index": 0, "explanation": "Quantum interference resolves constant vs. balanced in a single oracle evaluation.", "wrong_hint": "One single pass!"},
            {"question": "In Deutsch–Jozsa, if the input qubits measure '00...0', what type of function is the oracle?", "options": ["Balanced", "Constant", "Random", "Broken"], "correct_index": 1, "explanation": "Balanced functions interfere destructively on |00...0⟩ (probability 0), so measuring 00...0 proves f is constant.", "wrong_hint": "For balanced functions, +1s and -1s cancel out on |00...0⟩."},
        ],
        definitions=[
            {"term": "Phase Kickback", "meaning": "Technique where an oracle flips the relative phase of control qubits via an ancilla in |-⟩."},
        ],
    ),
    "grovers-algorithm": _pack(
        beginner=r"""Imagine looking for one specific name inside an unsorted pile of **1,000,000** index cards. Classically, you have to flip through about 500,000 cards on average.

**Grover's Search Algorithm** finds the needle in roughly **785 steps** (square-root speedup, $O(\sqrt{N})$) by repeating two simple moves:
1. **Oracle (Tag the Target):** Flip the sign (`+` -> `-`) of the hidden target state so it stands out upside-down.
2. **Diffusion (Flip Around Average):** Reflect every amplitude around the average height—turning that upside-down target into a towering tall spike!

On 2 qubits (4 items), **just 1 Grover round** boosts the marked item to **100% probability**! Step through the interactive Grover visualizer below.""",
        intermediate=r"""Starting from $|s\rangle = H^{\otimes n}|0\rangle^{\otimes n}$, each Grover iteration applies $G = (2|s\rangle\langle s| - I)O_w$. Geometrically, $G$ rotates the state vector by $2\theta$ in the 2D plane spanned by $|w\rangle$ and unmarked states. After $\approx \frac{\pi}{4}\sqrt{N}$ iterations, $P(w) \approx 1$.""",
        advanced=r"""For $N=4$ ($n=2$), $\sin\theta = 1/\sqrt{4} = 0.5 \implies \theta = 30^\circ$; one iteration rotates from $30^\circ$ to $90^\circ$, yielding exact $P(|11\rangle) = 1.0$. Grover's $O(\sqrt{N})$ bound is provably optimal for unstructured search.""",
        analogy_title="Finding the Upside-Down Pin and Boosting It",
        analogy_story="The Oracle quietly flips just the secret card upside down (making it negative), and the Diffusion mirror flips everything over the average line—shooting the tagged card way above all others!",
        analogy_works="Accurately describes amplitude inversion about the mean.",
        analogy_breaks="If you repeat too many Grover iterations past the peak, the state rotates past 100% and probabilities drop again!",
        widget="algorithms",
        video_key="foundational_algos_watrous",
        quick_check=[
            {"question": "What speedup does Grover's algorithm achieve for unstructured search of N items?", "options": ["O(1)", "O(log N)", "O(√N) quadratic speedup", "O(N²)"], "correct_index": 2, "explanation": "Grover requires O(√N) queries instead of classical O(N).", "wrong_hint": "Square root of N!"},
            {"question": "For 2 qubits (4 items), how many Grover iterations reach 100% probability?", "options": ["1 iteration", "4 iterations", "10 iterations", "0 iterations"], "correct_index": 0, "explanation": "At N=4, 1 oracle + 1 diffusion iteration amplifies |11⟩ from 25% to 100%.", "wrong_hint": "Test 2-qubit Grover in Challenge 8 or the stepper below!"},
        ],
        definitions=[
            {"term": "Phase Oracle", "meaning": "Subroutine negating the amplitude phase of target solution states."},
            {"term": "Diffusion Operator", "meaning": "Inversion-about-the-mean reflection amplifying marked amplitudes."},
        ],
    ),
    "quantum-fourier-transform": _pack(
        beginner=r"""The **Fourier Transform** is how audio apps split a messy sound wave into pure musical notes (frequencies). The **Quantum Fourier Transform (QFT)** does the exact same trick inside a qubit register—turning binary numbers like `|101⟩` into clean swirling **phase waves**!

You don't use QFT to print out a full spreadsheet of frequencies—instead, QFT acts as the hidden turbo engine inside famous algorithms like **Quantum Phase Estimation** and **Shor's factoring algorithm**, using only $O(n^2)$ gates (`H`, controlled phase shifts, and `SWAP`).""",
        intermediate=r"""$\text{QFT}|j\rangle = \frac{1}{\sqrt{2^n}}\sum_{k=0}^{2^n-1} e^{2\pi i j k / 2^n}|k\rangle$. Each qubit receives a Hadamard followed by controlled rotations $CR_k$ with halving angles $\pi/2, \pi/4, \pi/8, \dots$, ending with bit-reversal `SWAP` gates.""",
        advanced=r"""While classical FFT runs in $O(n 2^n)$, QFT constructs the unitary Fourier basis transformation in $\frac{n(n+1)}{2}$ gates. Combined with modular exponentiation in Shor's period finding, QFT extracts hidden periods exponentially faster than known classical factoring.""",
        analogy_title="Spinning Clock Dials at Binary Speeds",
        analogy_story="QFT encodes a number by setting each qubit's phase clock spinning twice as fast as its neighbor—like an analog odometer of spinning phase hands.",
        analogy_works="Matches the binary fractional phase product representation of QFT.",
        analogy_breaks="Reading the clocks directly still collapses one bitstring; QFT reveals periodicities via interference before measurement.",
        widget="algorithms",
        video_key="foundational_algos_watrous",
        quick_check=[
            {"question": "Why does QFT end with SWAP gates?", "options": ["To create Bell pairs", "To reverse qubit bit-order into canonical order", "To erase ancillas", "To double shots"], "correct_index": 1, "explanation": "Sequential QFT stages output bits in reversed significance order, so SWAP restores canonical ordering.", "wrong_hint": "SWAP trades positions of outer and inner qubits."},
            {"question": "Which famous factoring algorithm relies on QFT as its phase-finding core?", "options": ["Shor's algorithm", "Bubble sort", "Binary search", "Dijkstra's algorithm"], "correct_index": 0, "explanation": "Shor's algorithm uses inverse QFT for Quantum Phase Estimation / period finding.", "wrong_hint": "Factoring RSA keys."},
        ],
        definitions=[
            {"term": "QFT", "meaning": "Quantum unitary analog of the discrete Fourier transform running in O(n²) gates."},
        ],
    ),
    "applications-of-quantum-computing": _pack(
        beginner=r"""Where will quantum computers actually change the real world?
- **Medicines & Materials:** Simulating molecules and battery chemistries accurately to discover new catalysts and clean-energy materials.
- **Cybersecurity (Post-Quantum Cryptography):** Because future large quantum computers could run Shor's algorithm to break RSA encryption, cryptographers worldwide are upgrading internet security to quantum-resistant math right now!
- **Optimization:** Exploring complex scheduling, logistics, and portfolio trade-offs using hybrid algorithms like QAOA and VQE.

Meanwhile, today's real quantum hardware is still in the **NISQ** (*Noisy Intermediate-Scale Quantum*) era—meaning engineers keep circuits shallow and actively develop **Quantum Error Correction**.""",
        intermediate=r"""Near-term **variational algorithms** (VQE for electronic structure ground states, QAOA for MaxCut/combinatorial optimization) pair shallow parameterized circuits (like `RY`/`RZ` + `CX` ansatz layers) with classical optimizers. Long-term **fault-tolerant** systems encode logical qubits across physical surface codes.""",
        advanced=r"""By the variational principle $E_0 \le \langle\psi(\vec{\theta})|\hat{H}|\psi(\vec{\theta})\rangle$, VQE estimates molecular eigenvalues within hardware coherence budgets, while fault-tolerant QPE + QSVT promises asymptotic advantages in Hamiltonian dynamics and cryptanalysis.""",
        analogy_title="Early Vacuum-Tube Computers to Modern Silicon",
        analogy_story="Today's noisy quantum processors are like the early 1950s era of computing—already solving specialized scientific benchmarks while engineers perfect error correction for large-scale fault tolerance.",
        analogy_works="Sets realistic, hype-free expectations about NISQ vs fault-tolerant timelines.",
        analogy_breaks="Quantum chips augment classical supercomputers rather than replacing everyday consumer CPUs.",
        widget="classical_vs_qubit",
        video_key="how_qubits_work",
        quick_check=[
            {"question": "Which application area is a natural physical match for quantum computers?", "options": ["Word processing", "Simulating quantum molecules and chemical reactions", "Static web hosting", "Video playback"], "correct_index": 1, "explanation": "Molecules themselves obey quantum mechanics, making chemical energy simulation ideal for quantum computers.", "wrong_hint": "Think of systems governed by quantum physics."},
            {"question": "What does NISQ stand for?", "options": ["New Internet Security Protocol", "Noisy Intermediate-Scale Quantum", "Non-Interactive Static Qubit", "Nuclear Ion Source"], "correct_index": 1, "explanation": "NISQ describes today's 50–1,000+ qubit processors that are not yet fully error-corrected.", "wrong_hint": "Today's quantum chips still experience physical noise."},
        ],
        definitions=[
            {"term": "NISQ", "meaning": "Noisy Intermediate-Scale Quantum era of hardware before full fault-tolerant error correction."},
            {"term": "VQE", "meaning": "Variational Quantum Eigensolver, a hybrid quantum-classical chemistry algorithm."},
        ],
    ),
}
