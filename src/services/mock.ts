import type {
  AgentNotification,
  CallAnalysis,
  CallSummary,
  CriticalMoment,
  Emotion,
  IssueReport,
  SmoothMode,
  ValencePoint,
} from "./types";
import { EMOTIONS, EMOTION_LABELS } from "./types";

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const round = (v: number) => Math.round(v * 1000) / 1000;
const round1 = (v: number) => Math.round(v * 10) / 10;

const agents = [
  { name: "สมชาย ใจดี", code: "AG-101" },
  { name: "วิภาวรรณ ศรีสุข", code: "AG-102" },
  { name: "ณัฐพล แก้วมณี", code: "AG-103" },
  { name: "กมลชนก ทองคำ", code: "AG-104" },
  { name: "ธีรวัฒน์ บุญมา", code: "AG-105" },
];

const customers = [
  "คุณปวีณา วรรณชัย",
  "คุณธนกร อุดมทรัพย์",
  "คุณศิริพร รัตนกุล",
  "คุณเอกชัย มั่นคง",
  "คุณนภัสวรรณ ชื่นใจ",
  "คุณกิตติพงษ์ จันทร์เพ็ญ",
];

const topics = [
  "แจ้งปัญหาอินเทอร์เน็ตขัดข้อง",
  "สอบถามรายละเอียดค่าบริการรายเดือน",
  "ขอยกเลิกแพ็กเกจเสริม",
  "ติดตามสถานะการจัดส่งล่าช้า",
  "ขอเปลี่ยนที่อยู่ออกใบกำกับภาษี",
  "แจ้งเคลมสินค้าชำรุดระหว่างขนส่ง",
];

const sampleComments = [
  "พนักงานรับฟังปัญหาอย่างใจเย็น ใช้น้ำเสียงสุภาพและเสนอทางออกชัดเจน",
  "ช่วงกลางสายลูกค้ามีอารมณ์หงุดหงิด พนักงานตอบสนองไวและลดความตึงเครียดได้ดี",
  "ควรเพิ่มความกระตือรือร้นในการทวนรายละเอียดก่อนปิดสาย",
  "การแก้ไขปัญหาทำได้ครบถ้วนตามขั้นตอน ลูกค้าพึงพอใจในช่วงท้ายสาย",
];

export const mockCalls: CallSummary[] = Array.from({ length: 12 }, (_, i) => {
  const r = rng(`vibedesk-call-${i}`);
  const agent = agents[i % agents.length] ?? agents[0]!;
  const empathy = round1(5.8 + r() * 3.8);
  const enthusiasm = round1(5.5 + r() * 4.0);
  const problemSolving = round1(5.6 + r() * 4.1);
  const avg10 = (empathy + enthusiasm + problemSolving) / 3;
  return {
    id: `CALL-${String(1001 + i)}`,
    title: topics[i % topics.length] ?? "สายสนทนา",
    agentName: agent.name,
    agentCode: agent.code,
    customerName: customers[i % customers.length] ?? "ลูกค้าทั่วไป",
    durationSec: 120 + Math.floor(r() * 260),
    mode: r() > 0.45 ? "stereo" : "mono",
    createdAt: new Date(Date.UTC(2026, 11, 12 - i, 9 + (i % 8), 15)).toISOString(),
    status: "done",
    hybridScore: round1((avg10 / 10) * 5),
    scores: {
      empathy,
      enthusiasm,
      problemSolving,
    },
    evaluatorComment: sampleComments[i % sampleComments.length] ?? "การบริการเป็นไปตามมาตรฐาน",
    evaluatedBy: "ดร.วิมลรัตน์ กาญจนานนท์",
    evaluatedAt: new Date(Date.UTC(2026, 11, 12 - i, 14, 30)).toISOString(),
  };
});

export const initialNotifications: AgentNotification[] = [
  {
    id: "NOTIF-001",
    callId: "CALL-1001",
    callTitle: "แจ้งปัญหาอินเทอร์เน็ตขัดข้อง",
    agentCode: "AG-101",
    agentName: "สมชาย ใจดี",
    fromEvaluator: "ดร.วิมลรัตน์ กาญจนานนท์",
    severity: "feedback",
    message: "ช่วงต้นสายรับฟังได้ดีมาก แนะนำให้ทวนหมายเลขอ้างอิงซ้ำอีกครั้งก่อนวางสายเพื่อให้คะแนนความชัดเจนเต็ม 10",
    createdAt: "2026-12-12T10:15:00.000Z",
    read: false,
  },
  {
    id: "NOTIF-002",
    callId: "CALL-1006",
    callTitle: "แจ้งเคลมสินค้าชำรุดระหว่างขนส่ง",
    agentCode: "AG-101",
    agentName: "สมชาย ใจดี",
    fromEvaluator: "ดร.วิมลรัตน์ กาญจนานนท์",
    severity: "warning",
    message:
      "พบจังหวะที่น้ำเสียงตึงเครียดช่วงนาทีที่ 01:40 ขณะลูกค้าแสดงความไม่พอใจ ควรเว้นจังหวะหายใจและใช้ถ้อยคำแสดงความเห็นอกเห็นใจเพิ่ม",
    createdAt: "2026-12-11T15:40:00.000Z",
    read: false,
  },
  {
    id: "NOTIF-003",
    callId: "CALL-1005",
    callTitle: "ขอเปลี่ยนที่อยู่ออกใบกำกับภาษี",
    agentCode: "AG-105",
    agentName: "ธีรวัฒน์ บุญมา",
    fromEvaluator: "ดร.วิมลรัตน์ กาญจนานนท์",
    severity: "warning",
    message:
      "เตือนเรื่องน้ำเสียงในสาย CALL-1005: ช่วงกลางสายมีจังหวะพูดแทรกลูกค้า ควรปรับโทนเสียงให้นุ่มนวลและรอให้ลูกค้าพูดจบก่อนตอบ",
    createdAt: "2026-12-10T11:20:00.000Z",
    read: true,
  },
];

export const initialReports: IssueReport[] = [
  {
    id: "RPT-2026-01",
    callId: "CALL-1003",
    reporterName: "ลลิตา สุขสวัสดิ์",
    reporterRole: "customer",
    targetAgentCode: "AG-103",
    targetAgentName: "ณัฐพล แก้วมณี",
    category: "ระยะเวลารอสายและการติดตามผล",
    description: "ยังไม่ได้รับ SMS ยืนยันการยกเลิกแพ็กเกจหลังวางสายตามที่แจ้งไว้ภายใน 15 นาที",
    createdAt: "2026-12-12T08:20:00.000Z",
    status: "open",
  },
];

function smooth(raw: number[], mode: SmoothMode): number[] {
  if (mode === "raw") return raw;
  if (mode === "ma") {
    return raw.map((_, i) => {
      const w = raw.slice(Math.max(0, i - 3), i + 1);
      return w.reduce((a, b) => a + b, 0) / w.length;
    });
  }
  const alpha = 0.35;
  const out: number[] = [];
  raw.forEach((v, i) => out.push(i === 0 ? v : alpha * v + (1 - alpha) * (out[i - 1] ?? v)));
  return out;
}

const toStars = (v: number) => Math.round(((v + 1) / 2) * 5 * 10) / 10;
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

function emotionWeights(customerValence: number, agentValence: number) {
  const avg = customerValence * 0.65 + agentValence * 0.35;
  const angry = Math.max(2, Math.round(Math.max(0, -customerValence - 0.15) * 75));
  const frustrated = Math.max(4, Math.round(Math.max(0, 0.25 - customerValence) * 52));
  const sad = Math.max(3, Math.round(Math.max(0, -avg) * 28));
  const happy = Math.max(5, Math.round(Math.max(0, avg + 0.35) * 58));
  const neutral = Math.max(10, 100 - Math.min(85, angry + frustrated + sad + happy));
  const total = angry + frustrated + neutral + happy + sad;
  return {
    angry: Math.round((angry / total) * 100),
    frustrated: Math.round((frustrated / total) * 100),
    neutral: Math.round((neutral / total) * 100),
    happy: Math.round((happy / total) * 100),
    sad: Math.max(
      0,
      100 -
        (Math.round((angry / total) * 100) +
          Math.round((frustrated / total) * 100) +
          Math.round((neutral / total) * 100) +
          Math.round((happy / total) * 100)),
    ),
  };
}

function classifyValence(v: number): Emotion {
  if (v <= -0.45) return "Angry";
  if (v <= -0.15) return "Frustrated";
  if (v < 0.25) return "Neutral";
  return "Happy";
}

export function buildMockAnalysis(call: CallSummary, swapped: boolean): CallAnalysis {
  const r = rng(call.id);
  const n = Math.max(30, Math.floor(call.durationSec / 2)); // 2s step for smooth chart readability
  const crisis = 0.28 + r() * 0.32;
  let a = 0.22;
  let c = -0.08;
  const rawA: number[] = [];
  const rawC: number[] = [];

  for (let i = 0; i < n; i++) {
    const p = i / n;
    const dip = Math.exp(-((p - crisis) ** 2) / 0.008);
    c = clamp(c * 0.85 + (r() - 0.48) * 0.32 - dip * 0.52 + (p > crisis + 0.16 ? 0.08 : 0));
    a = clamp(a * 0.9 + (r() - 0.48) * 0.18 + 0.04 - dip * 0.14);
    rawA.push(a);
    rawC.push(c);
  }

  const [A, C] = swapped ? [rawC, rawA] : [rawA, rawC];
  const stepSec = Math.max(1, Math.round(call.durationSec / n));
  const series = {} as Record<SmoothMode, ValencePoint[]>;

  (["raw", "ma", "ema"] as SmoothMode[]).forEach((m) => {
    const sa = smooth(A, m);
    const sc = smooth(C, m);
    series[m] = sa.map((v, i) => {
      const av = round(v);
      const cv = round(sc[i] ?? 0);
      const w = emotionWeights(cv, av);
      return {
        t: i * stepSec,
        agent: av,
        customer: cv,
        ...w,
      };
    });
  });

  const ema = smooth(C, "ema");
  const emaA = smooth(A, "ema");
  const third = Math.floor(n / 3);
  const start = toStars(mean(ema.slice(0, third)));
  const middle = toStars(mean(ema.slice(third, third * 2)));
  const end = toStars(mean(ema.slice(third * 2)));
  const f1 = Math.round(((start + end) / 2) * 10) / 10;
  const f2 = toStars(mean(ema));
  const f3 = Math.round((0.2 * start + 0.3 * middle + 0.5 * end) * 10) / 10;

  let minI = 0;
  ema.forEach((v, i) => {
    if (v < (ema[minI] ?? 0)) minI = i;
  });

  const early = Math.floor(n * 0.1);
  const rec = Math.min(n - 1, minI + Math.floor(n * 0.18));

  const moments: CriticalMoment[] = (
    [
      {
        t: early * stepSec,
        speaker: "customer",
        label: "ลูกค้าเริ่มแสดงความกังวลต่อปัญหา",
        valence: round(ema[early] ?? 0),
        emotion: classifyValence(ema[early] ?? -0.2),
      },
      {
        t: minI * stepSec,
        speaker: "customer",
        label: "จุดตึงเครียดสูงสุดของบทสนทนา",
        valence: round(ema[minI] ?? 0),
        emotion: "Angry",
      },
      {
        t: rec * stepSec,
        speaker: "agent",
        label: "พนักงานปรับโทนเสียงและคลี่คลายสถานการณ์",
        valence: round(emaA[rec] ?? 0),
        emotion: "Happy",
      },
    ] satisfies CriticalMoment[]
  ).sort((x, y) => x.t - y.t);

  const dist = EMOTIONS.map(() => [0.15 + r(), 0.15 + r()] as const);
  const sumA = dist.reduce((s, d) => s + d[0], 0);
  const sumC = dist.reduce((s, d) => s + d[1], 0);

  return {
    call: { ...call, hybridScore: call.hybridScore || f3 },
    series,
    formulas: [
      { key: "f1", name: "สูตรที่ 1 · ต้น+ท้าย", description: "เฉลี่ยช่วงต้นและท้ายสาย", score: f1 },
      { key: "f2", name: "สูตรที่ 2 · เฉลี่ยทั้งสาย", description: "ค่าเฉลี่ย Valence ทั้งสาย", score: f2 },
      { key: "f3", name: "สูตรที่ 3 · Hybrid", description: "ถ่วงน้ำหนัก 0.2 / 0.3 / 0.5", score: f3 },
    ],
    segments: { start, middle, end },
    distribution: EMOTIONS.map((e, i) => ({
      emotion: e,
      label: EMOTION_LABELS[e],
      agent: Math.round(((dist[i]?.[0] ?? 0) / sumA) * 100),
      customer: Math.round(((dist[i]?.[1] ?? 0) / sumC) * 100),
    })),
    criticalMoments: moments,
    audioUrl: null,
    rolesSwapped: swapped,
  };
}
