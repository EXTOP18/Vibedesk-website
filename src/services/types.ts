export type Emotion = "Angry" | "Frustrated" | "Neutral" | "Happy" | "Sad";

export const EMOTIONS: Emotion[] = ["Angry", "Frustrated", "Neutral", "Happy", "Sad"];

export const EMOTION_LABELS: Record<Emotion, string> = {
  Angry: "โกรธ (Angry)",
  Frustrated: "หงุดหงิด (Frustrated)",
  Neutral: "ปกติ (Neutral)",
  Happy: "มีความสุข (Happy)",
  Sad: "เศร้า (Sad)",
};

export type ChannelMode = "stereo" | "mono";
export type SmoothMode = "raw" | "ma" | "ema";
export type CallStatus =
  "queued" | "resampling" | "diarization" | "inference" | "scoring" | "done" | "failed";

export type UserRole = "customer" | "agent" | "evaluator";

export interface ServiceScores {
  empathy: number; // 0 - 10
  enthusiasm: number; // 0 - 10
  problemSolving: number; // 0 - 10
}

export interface CallSummary {
  id: string;
  title: string;
  agentName: string;
  agentCode: string;
  customerName: string;
  durationSec: number;
  mode: ChannelMode;
  createdAt: string;
  status: CallStatus;
  hybridScore: number;
  scores: ServiceScores;
  evaluatorComment?: string;
  evaluatedBy?: string;
  evaluatedAt?: string;
}

export interface ValencePoint {
  t: number;
  agent: number;
  customer: number;
  angry: number;
  frustrated: number;
  neutral: number;
  happy: number;
  sad: number;
}

export interface CriticalMoment {
  t: number;
  speaker: "agent" | "customer";
  label: string;
  valence: number;
  emotion: Emotion;
}

export interface FormulaScore {
  key: "f1" | "f2" | "f3";
  name: string;
  description: string;
  score: number;
}

export interface CallAnalysis {
  call: CallSummary;
  series: Record<SmoothMode, ValencePoint[]>;
  formulas: FormulaScore[];
  segments: { start: number; middle: number; end: number };
  distribution: { emotion: Emotion; label: string; agent: number; customer: number }[];
  criticalMoments: CriticalMoment[];
  audioUrl: string | null;
  rolesSwapped: boolean;
}

export interface UploadJob {
  jobId: string;
  callId: string;
  fileName: string;
  forceMono: boolean;
  status: CallStatus;
  progress: number;
}

export interface AgentNotification {
  id: string;
  callId: string;
  callTitle: string;
  agentCode: string;
  agentName: string;
  fromEvaluator: string;
  severity: "feedback" | "warning";
  message: string;
  createdAt: string;
  read: boolean;
}

export interface IssueReport {
  id: string;
  callId?: string;
  reporterName: string;
  reporterRole: UserRole;
  targetAgentCode?: string;
  targetAgentName?: string;
  category: string;
  description: string;
  createdAt: string;
  status: "open" | "reviewed";
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  userCode?: string;
  agentCode?: string;
  joinedAt?: string;
  organization: string;
}
