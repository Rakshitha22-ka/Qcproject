from __future__ import annotations

from enum import Enum
from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class GateType(str, Enum):
    I = "I"
    X = "X"
    Y = "Y"
    Z = "Z"
    H = "H"
    S = "S"
    SDG = "SDG"
    T = "T"
    TDG = "TDG"
    SX = "SX"
    RX = "RX"
    RY = "RY"
    RZ = "RZ"
    P = "P"
    CX = "CX"
    CY = "CY"
    CZ = "CZ"
    SWAP = "SWAP"
    CH = "CH"
    CCX = "CCX"
    MEASURE = "MEASURE"
    BARRIER = "BARRIER"
    RESET = "RESET"


class GateParam(BaseModel):
    angle: Optional[float] = None
    expression: Optional[str] = None
    unit: Literal["rad", "deg"] = "rad"


class ClassicalCondition(BaseModel):
    classical_bit: int = Field(..., ge=0, le=7)
    value: int = Field(1, ge=0, le=1)


class CircuitOperation(BaseModel):
    id: str = Field(..., min_length=1, max_length=64)
    gate: GateType
    column: int = Field(..., ge=0, le=63)
    targets: List[int] = Field(..., min_length=1)
    controls: List[int] = Field(default_factory=list)
    params: Optional[GateParam] = None
    classical_bit: Optional[int] = Field(default=None, ge=0, le=7)
    condition: Optional[ClassicalCondition] = None


class CircuitDefinition(BaseModel):
    num_qubits: int = Field(2, ge=1, le=8)
    num_clbits: int = Field(2, ge=0, le=8)
    operations: List[CircuitOperation] = Field(default_factory=list)
    name: Optional[str] = Field(default=None, max_length=120)
    description: Optional[str] = Field(default=None, max_length=1000)


class SimulationRequest(BaseModel):
    circuit: CircuitDefinition
    shots: int = Field(default=1024, ge=1, le=8192)
    seed: Optional[int] = Field(default=None, ge=0, le=2_147_483_647)
    include_statevector: bool = True
    include_bloch: bool = True
    include_qsphere: bool = True
    save_run: bool = False
    circuit_id: Optional[str] = None


class ComplexAmplitude(BaseModel):
    basis_state: str
    real: float
    imag: float
    magnitude: float
    phase_rad: float
    probability: float


class BlochVectorResult(BaseModel):
    qubit: int
    x: float
    y: float
    z: float
    bloch_length: float
    purity: float
    is_entangled: bool
    theta: float
    phi: float
    state_label: str


class QSphereNode(BaseModel):
    basis_state: str
    probability: float
    phase_rad: float
    phase_norm: float
    hamming_weight: int
    x: float
    y: float
    z: float


class CircuitStats(BaseModel):
    num_qubits: int
    num_clbits: int
    depth: int
    total_gates: int
    gate_counts: Dict[str, int]
    execution_time_ms: float
    shots: int
    has_entanglement: bool
    has_measurements: bool
    has_resets: bool
    has_classical_control: bool


class ValidationResponse(BaseModel):
    valid: bool
    errors: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)


class SimulationResponse(BaseModel):
    valid: bool
    errors: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    counts: Dict[str, int] = Field(default_factory=dict)
    sampled_probabilities: Dict[str, float] = Field(default_factory=dict)
    theoretical_probabilities: Dict[str, float] = Field(default_factory=dict)
    statevector: List[ComplexAmplitude] = Field(default_factory=list)
    statevector_note: str = ""
    beginner_explanation: str = ""
    bloch_vectors: List[BlochVectorResult] = Field(default_factory=list)
    qsphere_nodes: List[QSphereNode] = Field(default_factory=list)
    stats: Optional[CircuitStats] = None
    qiskit_code: str = ""
    openqasm_code: str = ""


class StepTraceItem(BaseModel):
    step_index: int
    column: Optional[int] = None
    gate_labels: List[str] = Field(default_factory=list)
    explanation: str
    theoretical_probabilities: Dict[str, float] = Field(default_factory=dict)
    bloch_vectors: List[BlochVectorResult] = Field(default_factory=list)
    has_entanglement: bool = False
    is_pure_state: bool = True
    state_note: str = ""


class StepTraceResponse(BaseModel):
    valid: bool
    errors: List[str] = Field(default_factory=list)
    steps: List[StepTraceItem] = Field(default_factory=list)
