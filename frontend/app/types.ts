export type QuestionType = 'multiple-choice' | 'short-answer' | 'fill-in-the-blank';
export type ExamMode = 'theory' | 'formula_practice';
export type GroundingStatus = 'evidence_linked' | 'needs_review' | 'not_checked';

export interface EvidenceReference {
  sourceId: string;
  quote: string;
  sourceFile?: string;
  verified: boolean;
  reason?: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  questionText: string;
  options?: string[]; // Used for multiple-choice
  correctAnswer: string; // The exact answer text or index representation
  citation: string; // The paragraph identifier, e.g., "P1", "P3"
  explanation: string;
  evidence?: EvidenceReference[];
  groundingStatus?: GroundingStatus;
  groundingReason?: string;
  citationVerified?: boolean;
  schemaValid?: boolean;
  outOfBounds?: boolean; // Compatibility flag: true means quarantine from Student View
  curriculumAligned?: boolean; // Legacy display field; groundingStatus is authoritative
}

export interface SourceParagraph {
  id: string; // e.g. "P1", "P2"
  text: string;
  sourceFile?: string;
}

export interface ApiEvidenceReference {
  source_id?: string;
  quote?: string;
  source_file?: string;
  verified?: boolean;
  reason?: string;
}

export interface ApiQuestion {
  id?: number | string;
  type?: string;
  question?: string;
  questionText?: string;
  options?: Record<string, string> | string[];
  correct_answer?: string;
  correctAnswer?: string;
  citation?: string;
  evidence_quote?: string;
  evidence?: ApiEvidenceReference[];
  explanation?: string;
  grounding_status?: GroundingStatus;
  grounding_reason?: string;
  citation_verified?: boolean;
  schema_valid?: boolean;
  out_of_bounds?: boolean;
}

export interface GenerateQuizResponse {
  success?: boolean;
  error?: string;
  questions?: ApiQuestion[];
  total?: number;
  files_processed?: string[];
  files_count?: number;
  source_segments?: Array<{
    id: string;
    text: string;
    source_file: string;
  }>;
  grounding_summary?: {
    total: number;
    evidence_linked: number;
    needs_review: number;
    evidence_coverage_rate: number;
  };
  context?: {
    characters_included: number;
    segments_included: number;
    segments_available: number;
    truncated: boolean;
  };
}

export interface MockDocument {
  id: string;
  title: string;
  description: string;
  fileName: string;
  fileSize: string;
  paragraphs: SourceParagraph[];
  questions: Question[];
  contextInfo?: {
    charactersIncluded: number;
    segmentsIncluded: number;
    segmentsAvailable: number;
    truncated: boolean;
  };
}

export interface ExamConfig {
  questionCount: number;
  difficulty: 'easy' | 'medium' | 'hard';
  strictness: 'standard' | 'high-rigor' | 'absolute-grounded';
  mode: ExamMode;
  types: {
    multipleChoice: boolean;
    shortAnswer: boolean;
    fillInTheBlank: boolean;
  };
}

export type AppState = 'upload' | 'analyzing' | 'config' | 'workspace';
export type WorkspaceRole = 'student' | 'educator';
export type QuizStatus = 'idle' | 'taking' | 'submitted';
