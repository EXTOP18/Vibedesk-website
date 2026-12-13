// Service layer: every call to the analysis backend goes through here.
// When no API endpoint is set in Settings, localStorage-backed mock data is used.
import { isMockMode } from "./config";
import { apiFetch, apiUrl } from "./http";
import { buildMockAnalysis, initialNotifications, initialReports, mockCalls } from "./mock";
import type {
  AgentNotification,
  CallAnalysis,
  CallSummary,
  IssueReport,
  ServiceScores,
  UploadJob,
  UserRole,
} from "./types";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const swapped = new Set<string>();
const jobs = new Map<string, UploadJob & { startedAt: number }>();
const STAGES: UploadJob["status"][] = [
  "queued",
  "resampling",
  "diarization",
  "inference",
  "scoring",
  "done",
];

const EVAL_KEY = "vibedesk.evaluations";
const UPLOADED_KEY = "vibedesk.uploaded_calls";
const NOTIF_KEY = "vibedesk.notifications";
const REPORT_KEY = "vibedesk.reports";

type StoredEvaluation = {
  scores: ServiceScores;
  evaluatorComment: string;
  evaluatedBy: string;
  evaluatedAt: string;
};

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function getAllMockCalls(): CallSummary[] {
  const uploaded = readStorage<CallSummary[]>(UPLOADED_KEY, []);
  const evals = readStorage<Record<string, StoredEvaluation>>(EVAL_KEY, {});
  return [...uploaded, ...mockCalls].map((call) => {
    const saved = evals[call.id];
    if (!saved) return call;
    const avg10 =
      (saved.scores.empathy + saved.scores.enthusiasm + saved.scores.problemSolving) / 3;
    return {
      ...call,
      scores: saved.scores,
      evaluatorComment: saved.evaluatorComment,
      evaluatedBy: saved.evaluatedBy,
      evaluatedAt: saved.evaluatedAt,
      hybridScore: Math.round((avg10 / 10) * 5 * 10) / 10,
    };
  });
}

export const callService = {
  async listCalls(): Promise<CallSummary[]> {
    if (isMockMode()) {
      await delay(150);
      return getAllMockCalls();
    }
    return apiFetch<CallSummary[]>("/api/calls");
  },

  async getAnalysis(callId: string): Promise<CallAnalysis> {
    if (isMockMode()) {
      await delay(180);
      const call = getAllMockCalls().find((c) => c.id === callId);
      if (!call) throw new Error("ไม่พบข้อมูลสายสนทนาที่ระบุ");
      return buildMockAnalysis(call, swapped.has(callId));
    }
    const data = await apiFetch<CallAnalysis>(`/api/calls/${callId}/analysis`);
    return { ...data, audioUrl: apiUrl(`/api/calls/${callId}/audio`) };
  },

  async swapRoles(callId: string): Promise<void> {
    if (isMockMode()) {
      await delay(150);
      if (swapped.has(callId)) swapped.delete(callId);
      else swapped.add(callId);
      return;
    }
    await apiFetch(`/api/calls/${callId}/swap-roles`, { method: "POST" });
  },

  async saveEvaluation(
    callId: string,
    payload: {
      scores: ServiceScores;
      evaluatorComment: string;
      evaluatedBy: string;
    },
  ): Promise<CallSummary> {
    if (isMockMode()) {
      await delay(200);
      const evals = readStorage<Record<string, StoredEvaluation>>(EVAL_KEY, {});
      evals[callId] = {
        scores: payload.scores,
        evaluatorComment: payload.evaluatorComment,
        evaluatedBy: payload.evaluatedBy,
        evaluatedAt: new Date().toISOString(),
      };
      writeStorage(EVAL_KEY, evals);
      const updated = getAllMockCalls().find((c) => c.id === callId);
      if (!updated) throw new Error("ไม่พบสายสนทนา");
      return updated;
    }
    return apiFetch<CallSummary>(`/api/calls/${callId}/evaluation`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  async upload(
    file: File,
    forceMono: boolean,
    uploader?: { agentName?: string; agentCode?: string },
  ): Promise<{ jobId: string; callId: string }> {
    if (isMockMode()) {
      await delay(300);
      const suffix = String(1013 + readStorage<CallSummary[]>(UPLOADED_KEY, []).length);
      const callId = `CALL-${suffix}`;
      const jobId = `JOB-${Date.now().toString(36).toUpperCase()}`;
      const newCall: CallSummary = {
        id: callId,
        title: file.name.replace(/\.[^.]+$/, ""),
        agentName: uploader?.agentName ?? "สมชาย ใจดี",
        agentCode: uploader?.agentCode ?? "AG-101",
        customerName: "ลูกค้าสายเรียกเข้าใหม่",
        durationSec: 185,
        mode: forceMono ? "mono" : "stereo",
        createdAt: new Date().toISOString(),
        status: "done",
        hybridScore: 4.1,
        scores: { empathy: 8.2, enthusiasm: 8.0, problemSolving: 8.4 },
      };
      const existing = readStorage<CallSummary[]>(UPLOADED_KEY, []);
      writeStorage(UPLOADED_KEY, [newCall, ...existing]);
      jobs.set(jobId, {
        jobId,
        callId,
        fileName: file.name,
        forceMono,
        status: "queued",
        progress: 0,
        startedAt: Date.now(),
      });
      return { jobId, callId };
    }
    const fd = new FormData();
    fd.append("file", file);
    fd.append("force_mono", String(forceMono));
    const res = await apiFetch<{ job_id: string; call_id?: string }>("/api/calls/upload", {
      method: "POST",
      body: fd,
    });
    return { jobId: res.job_id, callId: res.call_id ?? res.job_id };
  },

  async getStatus(jobId: string): Promise<UploadJob> {
    if (isMockMode()) {
      const j = jobs.get(jobId);
      if (!j) throw new Error("ไม่พบงาน");
      const elapsed = (Date.now() - j.startedAt) / 1000;
      const idx = Math.min(STAGES.length - 1, Math.floor(elapsed / 1.2));
      return {
        ...j,
        status: STAGES[idx] ?? "done",
        progress: Math.min(100, Math.round((elapsed / 6) * 100)),
      };
    }
    return apiFetch<UploadJob>(`/api/calls/${jobId}/status`);
  },

  async listNotifications(agentCode?: string): Promise<AgentNotification[]> {
    await delay(100);
    const items = readStorage<AgentNotification[]>(NOTIF_KEY, initialNotifications);
    if (!agentCode) return items;
    return items.filter((n) => n.agentCode === agentCode);
  },

  async sendNotification(input: {
    callId: string;
    callTitle: string;
    agentCode: string;
    agentName: string;
    fromEvaluator: string;
    severity: "feedback" | "warning";
    message: string;
  }): Promise<AgentNotification> {
    await delay(150);
    const items = readStorage<AgentNotification[]>(NOTIF_KEY, initialNotifications);
    const created: AgentNotification = {
      id: `NOTIF-${Date.now().toString(36).toUpperCase()}`,
      ...input,
      createdAt: new Date().toISOString(),
      read: false,
    };
    writeStorage(NOTIF_KEY, [created, ...items]);
    return created;
  },

  async markNotificationRead(id: string): Promise<void> {
    const items = readStorage<AgentNotification[]>(NOTIF_KEY, initialNotifications);
    writeStorage(
      NOTIF_KEY,
      items.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
  },

  async listReports(): Promise<IssueReport[]> {
    await delay(100);
    return readStorage<IssueReport[]>(REPORT_KEY, initialReports);
  },

  async submitReport(input: {
    callId?: string;
    reporterName: string;
    reporterRole: UserRole;
    targetAgentCode?: string;
    targetAgentName?: string;
    category: string;
    description: string;
  }): Promise<IssueReport> {
    await delay(180);
    const items = readStorage<IssueReport[]>(REPORT_KEY, initialReports);
    const created: IssueReport = {
      id: `RPT-${Date.now().toString(36).toUpperCase()}`,
      ...input,
      createdAt: new Date().toISOString(),
      status: "open",
    };
    writeStorage(REPORT_KEY, [created, ...items]);
    return created;
  },

  async markReportReviewed(id: string): Promise<void> {
    const items = readStorage<IssueReport[]>(REPORT_KEY, initialReports);
    writeStorage(
      REPORT_KEY,
      items.map((r) => (r.id === id ? { ...r, status: "reviewed" } : r)),
    );
  },
};
