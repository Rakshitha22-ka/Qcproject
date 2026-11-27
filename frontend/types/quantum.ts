export type GateType =
  | "I"
  | "X"
  | "Y"
  | "Z"
  | "H"
  | "S"
  | "SDG"
  | "T"
  | "TDG"
  | "SX"
  | "RX"
  | "RY"
  | "RZ"
  | "P"
  | "CX"
  | "CY"
  | "CZ"
  | "SWAP"
  | "CH"
  | "CCX"
  | "MEASURE"
  | "BARRIER"
  | "RESET";

export interface GateParam {
  angle?: number | null;
  expression?: string | null;
  unit: "rad" | "deg";
}

export interface ClassicalCondition {
  classical_bit: number;
  value: number;
}

export interface CircuitOperation {
  id: string;
  gate: GateType;
  column: number;
  targets: number[];
  controls: number[];
  params?: GateParam | null;
  classical_bit?: number | null;
  condition?: ClassicalCondition | null;
}

export interface CircuitDefinition {
  num_qubits: number;
  num_clbits: number;
  operations: CircuitOperation[];
  name?: string | null;
  description?: string | null;
}

export interface ComplexAmplitude {
  basis_state: string;
  real: number;
  imag: number;
  magnitude: number;
  phase_rad: number;
  probability: number;
}

export interface BlochVectorResult {
  qubit: number;
  x: number;
  y: number;
  z: number;
  bloch_length: number;
  purity: number;
  is_entangled: boolean;
  theta: number;
  phi: number;
  state_label: string;
}

export interface QSphereNode {
  basis_state: string;
  probability: number;
  phase_rad: number;
  phase_norm: number;
  hamming_weight: number;
  x: number;
  y: number;
  z: number;
}

export interface CircuitStats {
  num_qubits: number;
  num_clbits: number;
  depth: number;
  total_gates: number;
  gate_counts: Record<string, number>;
  execution_time_ms: number;
  shots: number;
  has_entanglement: boolean;
  has_measurements: boolean;
  has_resets: boolean;
  has_classical_control: boolean;
}

export interface SimulationResponse {
  valid: boolean;
  errors: string[];
  warnings: string[];
  counts: Record<string, number>;
  sampled_probabilities: Record<string, number>;
  theoretical_probabilities: Record<string, number>;
  statevector: ComplexAmplitude[];
  statevector_note: string;
  beginner_explanation?: string;
  bloch_vectors: BlochVectorResult[];
  qsphere_nodes: QSphereNode[];
  stats: CircuitStats | null;
  qiskit_code: string;
  openqasm_code: string;
}

export interface StepTraceItem {
  step_index: number;
  column: number | null;
  gate_labels: string[];
  explanation: string;
  theoretical_probabilities: Record<string, number>;
  bloch_vectors: BlochVectorResult[];
  has_entanglement: boolean;
  is_pure_state: boolean;
  state_note: string;
}

export interface StepTraceResponse {
  valid: boolean;
  errors: string[];
  steps: StepTraceItem[];
}

export interface ExampleCircuit {
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  summary: string;
  explanation: string;
  circuit: CircuitDefinition;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  skill_level: "beginner" | "intermediate" | "advanced";
  learning_goal: string;
  preferred_tutor_mode:
    | "simply"
    | "step_by_step"
    | "example"
    | "mathematics"
    | "circuit"
    | "practice_question"
    | "beginner"
    | "intermediate"
    | "advanced"
    | "mathematical"
    | "examples";
  created_at: string;
  updated_at: string;
  auth_mode: string;
}

export interface SavedCircuitRecord {
  id: string;
  user_id: string;
  name: string;
  description: string;
  num_qubits: number;
  num_clbits: number;
  circuit: CircuitDefinition;
  qiskit_code: string;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface LessonSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: string;
  estimated_minutes: number;
  order_index: number;
  topic_id: string;
  topic_slug: string;
  topic_title: string;
  completed: boolean;
}

export interface LessonAnalogy {
  title?: string;
  story?: string;
  where_it_works?: string;
  where_it_breaks?: string;
}

export interface LessonVideo {
  title: string;
  creator: string;
  youtube_id: string;
  url: string;
  duration: string;
  description: string;
  objective: string;
}

export interface LessonQuickCheckItem {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
  wrong_hint?: string;
}

export interface LessonDetail extends LessonSummary {
  objectives: string[];
  content_markdown: string;
  beginner_explanation: string;
  intermediate_explanation: string;
  advanced_explanation: string;
  analogy: LessonAnalogy;
  visual_widget_type: string;
  video: LessonVideo | null;
  quick_check: LessonQuickCheckItem[];
  key_definitions: { term: string; meaning: string }[];
  equations: string[];
  takeaways: string[];
  practice_questions: { q: string; a: string }[];
  sample_circuit: CircuitDefinition | null;
  related_challenge_slug?: string | null;
  prev_lesson: { slug: string; title: string } | null;
  next_lesson: { slug: string; title: string } | null;
}

export interface QuizTopicSummary {
  topic_id: string;
  topic_slug: string;
  title: string;
  description: string;
  difficulty: string;
  question_count: number;
  attempts_count: number;
  best_percentage: number | null;
  latest_percentage: number | null;
}

export interface QuizQuestionPublic {
  id: string;
  difficulty: string;
  question_text: string;
  options: string[];
}

export interface ChallengeItem {
  id: string;
  topic_id: string;
  topic_slug: string;
  topic_title: string;
  slug: string;
  title: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  problem_statement: string;
  learning_objective: string;
  expected_result_description: string;
  num_qubits: number;
  starter_circuit: CircuitDefinition;
  evaluation_type: string;
  hints: string[];
  order_index: number;
  passed?: boolean;
  best_score?: number | null;
  attempts_count?: number;
  solution_explanation?: string;
  reference_circuit?: CircuitDefinition;
  attempts?: {
    id: string;
    passed: boolean;
    score: number;
    fidelity: number;
    feedback: string;
    created_at: string;
  }[];
}

export interface TopicMasteryItem {
  topic_id: string;
  topic_slug: string;
  topic_title: string;
  mastery_score: number;
  status: "unexplored" | "needs_revision" | "developing" | "proficient" | "mastered";
  lesson_completion_pct: number;
  quiz_avg_pct: number;
  challenge_pass_pct: number;
}

export interface RecommendationItem {
  topic_id: string | null;
  recommendation_type: string;
  title: string;
  message: string;
  reason: string;
  target_url: string;
  priority: number;
}

export interface DashboardData {
  stats: {
    overall_progress_pct: number;
    completed_lessons: number;
    total_lessons: number;
    avg_quiz_score: number;
    quiz_attempts_count: number;
    completed_challenges: number;
    total_challenges: number;
    saved_circuits: number;
    total_simulations: number;
  };
  topic_mastery: TopicMasteryItem[];
  recommendations: RecommendationItem[];
  recommended_next_lesson: {
    slug: string;
    title: string;
    summary: string;
    estimated_minutes: number;
    topic_title: string;
  } | null;
  recent_circuits: {
    id: string;
    name: string;
    description: string;
    num_qubits: number;
    updated_at: string;
    is_favorite: boolean;
  }[];
  recent_activities: {
    type: string;
    title: string;
    timestamp: string;
    url: string;
  }[];
  achievements: {
    id: string;
    title: string;
    description: string;
    unlocked: boolean;
  }[];
}

export interface TutorCitation {
  index?: number;
  chunk_id: string;
  source_slug: string;
  source_title: string;
  source_path: string;
  source_url?: string;
  topic?: string;
  heading: string;
  page_number?: number | null;
  similarity: number;
  semantic_score?: number;
  lexical_score?: number;
  excerpt: string;
}

export interface TutorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode: string;
  citations: TutorCitation[];
  suggested_circuit?: CircuitDefinition | null;
  generation_mode?: string;
  llm_provider?: string;
  llm_error?: string | null;
  created_at?: string;
}
