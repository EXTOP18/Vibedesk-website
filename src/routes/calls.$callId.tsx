import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeft,
  ArrowLeftRight,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Send,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Stars } from "@/components/app/AppShell";
import { ReportDialog } from "@/components/app/ReportDialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { callService } from "@/services/callService";
import type { SmoothMode } from "@/services/types";

export const Route = createFileRoute("/calls/$callId")({
  head: () => ({
    meta: [
      { title: "รายละเอียดและวิเคราะห์อารมณ์ · VibeDesk Service" },
      { name: "description", content: "ผลวิเคราะห์อารมณ์ 5 ระดับและคะแนนบริการ 3 ด้าน" },
    ],
  }),
  component: CallDetailPage,
});

const fmtTime = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

const EMOTION_META = [
  { key: "angry", name: "โกรธ (Angry)", color: "#DC2626" },
  { key: "frustrated", name: "หงุดหงิด (Frustrated)", color: "#D97706" },
  { key: "neutral", name: "ปกติ (Neutral)", color: "#64748B" },
  { key: "happy", name: "มีความสุข (Happy)", color: "#0D9488" },
  { key: "sad", name: "เศร้า (Sad)", color: "#4F46E5" },
] as const;

function CallDetailPage() {
  const { callId } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["call-analysis", callId],
    queryFn: () => callService.getAnalysis(callId),
  });

  // Simulated Audio Player State
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [speed, setSpeed] = useState<1 | 1.25 | 1.5>(1);
  const [smoothMode, setSmoothMode] = useState<SmoothMode>("ema");
  const [chartView, setChartView] = useState<"emotions" | "valence">("emotions");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Evaluator Form State
  const [empathy, setEmpathy] = useState(8);
  const [enthusiasm, setEnthusiasm] = useState(8);
  const [problemSolving, setProblemSolving] = useState(8);
  const [comment, setComment] = useState("");
  const [severity, setSeverity] = useState<"feedback" | "warning">("feedback");
  const [warningMsg, setWarningMsg] = useState("");

  useEffect(() => {
    if (!data) return;
    setEmpathy(data.call.scores.empathy);
    setEnthusiasm(data.call.scores.enthusiasm);
    setProblemSolving(data.call.scores.problemSolving);
    setComment(data.call.evaluatorComment ?? "");
    setCurrentTime(0);
    setPlaying(false);
  }, [
    data?.call.id,
    data?.call.scores.empathy,
    data?.call.scores.enthusiasm,
    data?.call.scores.problemSolving,
    data?.call.evaluatorComment,
  ]);

  // Simulated playback timer (syncs smoothly with chart & waveform)
  useEffect(() => {
    if (!playing || !data) return;
    const duration = data.call.durationSec;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + speed;
        if (next >= duration) {
          setPlaying(false);
          return duration;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [playing, speed, data]);

  // Pseudo-waveform bars deterministic per callId
  const waveformBars = useMemo(() => {
    let seed = 0;
    for (const ch of callId) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
    return Array.from({ length: 64 }, (_, i) => {
      const x = Math.sin(seed + i * 0.45) * 0.5 + 0.5;
      const y = Math.cos(seed * 0.3 + i * 0.22) * 0.3 + 0.7;
      return Math.max(18, Math.min(96, Math.round(x * y * 92)));
    });
  }, [callId]);

  const swapMutation = useMutation({
    mutationFn: () => callService.swapRoles(callId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["call-analysis", callId] });
      toast.success("สลับช่องเสียงผู้พูดเรียบร้อยแล้ว");
    },
  });

  const saveEvalMutation = useMutation({
    mutationFn: () =>
      callService.saveEvaluation(callId, {
        scores: {
          empathy: Math.round(empathy * 10) / 10,
          enthusiasm: Math.round(enthusiasm * 10) / 10,
          problemSolving: Math.round(problemSolving * 10) / 10,
        },
        evaluatorComment: comment.trim(),
        evaluatedBy: user?.name ?? "ผู้ประเมิน QA",
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["call-analysis", callId] });
      void qc.invalidateQueries({ queryKey: ["calls"] });
      toast.success("บันทึกคะแนนและคอมเมนต์ประเมินเรียบร้อยแล้ว");
    },
  });

  const sendWarningMutation = useMutation({
    mutationFn: () => {
      if (!data) throw new Error("ไม่มีข้อมูลสาย");
      return callService.sendNotification({
        callId: data.call.id,
        callTitle: data.call.title,
        agentCode: data.call.agentCode,
        agentName: data.call.agentName,
        fromEvaluator: user?.name ?? "ผู้ประเมิน QA",
        severity,
        message: warningMsg.trim(),
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      setWarningMsg("");
      toast.success("ส่งข้อความแจ้งเตือนไปยังพนักงานเรียบร้อยแล้ว");
    },
  });

  if (isLoading) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
        กำลังโหลดผลการวิเคราะห์เสียงสนทนา...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center">
        <h2 className="text-lg font-semibold">ไม่พบสายสนทนา</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "รหัสสายสนทนาไม่ถูกต้อง"}
        </p>
        <Button asChild className="mt-4" variant="outline">
          <Link to="/calls">กลับสู่คลังสายสนทนา</Link>
        </Button>
      </div>
    );
  }

  const { call } = data;

  // Agent role restriction: can only view own calls
  if (
    user?.role === "agent" &&
    user.agentCode &&
    call.agentCode !== user.agentCode &&
    call.agentName !== user.name
  ) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center">
        <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
        <h2 className="mt-3 text-lg font-semibold">จำกัดสิทธิ์การเข้าถึง</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          บัญชีพนักงาน ({user.agentCode}) สามารถเข้าดูรายละเอียดสายสนทนาของตนเองเท่านั้น
        </p>
        <Button asChild className="mt-4" variant="outline">
          <Link to="/calls">กลับไปยังคลังสายสนทนาของฉัน</Link>
        </Button>
      </div>
    );
  }

  const timeline = data.series[smoothMode];
  const duration = call.durationSec;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const avg10 = (call.scores.empathy + call.scores.enthusiasm + call.scores.problemSolving) / 3;
  const isEvaluator = user?.role === "evaluator";

  // Nearest timeline point to playback cursor
  const currentPoint =
    timeline.reduce(
      (best, pt) => (Math.abs(pt.t - currentTime) < Math.abs(best.t - currentTime) ? pt : best),
      timeline[0]!,
    ) ?? timeline[0];

  function seekTo(sec: number) {
    const clamped = Math.max(0, Math.min(duration, sec));
    setCurrentTime(clamped);
    if (audioRef.current) {
      audioRef.current.currentTime = clamped;
    }
  }

  function togglePlay() {
    if (currentTime >= duration) setCurrentTime(0);
    setPlaying((p) => !p);
  }

  const dimensionCards = [
    {
      label: "1. ความเอาใจใส่ (Empathy)",
      desc: "การรับฟัง น้ำเสียงอบอุ่น และเข้าใจความรู้สึกของลูกค้า",
      score: call.scores.empathy,
    },
    {
      label: "2. ความกระตือรือร้น (Enthusiasm)",
      desc: "ความพร้อมให้บริการ พลังงานบวก และความเอาใจใส่ต่อเนื่อง",
      score: call.scores.enthusiasm,
    },
    {
      label: "3. การแก้ไขปัญหา (Problem Solving)",
      desc: "ความแม่นยำในการให้ข้อมูลและการคลี่คลายปัญหาได้สำเร็จ",
      score: call.scores.problemSolving,
    },
  ];

  return (
    <>
      <div className="mb-4">
        <Link
          to="/calls"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          กลับไปยังคลังสายสนทนา
        </Link>
      </div>

      <PageHeader
        title={`${call.id} · ${call.title}`}
        subtitle={`พนักงาน: ${call.agentName} (${call.agentCode}) · ลูกค้า: ${call.customerName} · โหมด ${call.mode.toUpperCase()}`}
        action={
          <>
            {isEvaluator && (
              <Button
                variant="outline"
                onClick={() => swapMutation.mutate()}
                disabled={swapMutation.isPending}
                className="whitespace-nowrap shrink-0"
              >
                <ArrowLeftRight className="h-4 w-4" />
                สลับช่องผู้พูด
              </Button>
            )}
            {user && (user.role === "customer" || user.role === "evaluator") && (
              <ReportDialog
                user={user}
                defaultCallId={call.id}
                defaultAgentCode={call.agentCode}
                defaultAgentName={call.agentName}
                triggerLabel="ส่ง Report สายนี้"
                triggerVariant="default"
              />
            )}
          </>
        }
      />

      {/* Simulated Audio Player */}
      <div className="mb-6 rounded-xl bg-brand-gradient p-5 text-white shadow-sm">
        {data.audioUrl && <audio ref={audioRef} src={data.audioUrl} className="hidden" />}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "หยุดชั่วคราว" : "เล่นเสียงสนทนา"}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-secondary shadow transition-transform hover:scale-105 cursor-pointer"
            >
              {playing ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 translate-x-0.5" />
              )}
            </button>
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Volume2 className="h-4 w-4 text-white/80" />
                <span>เครื่องเล่นไฟล์เสียงจำลอง · {call.id}</span>
              </div>
              <div className="mt-0.5 font-mono text-xs text-white/75 tabular-nums">
                {fmtTime(currentTime)} / {fmtTime(duration)} · ความเร็ว {speed}x
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {([1, 1.25, 1.5] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors cursor-pointer ${
                  speed === sp
                    ? "bg-white text-secondary font-semibold"
                    : "bg-white/15 text-white hover:bg-white/25"
                }`}
              >
                {sp}x
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                seekTo(0);
              }}
              aria-label="รีเซ็ตเวลาเล่น"
              className="rounded-md bg-white/15 p-1.5 text-white hover:bg-white/25 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Interactive Waveform Bars */}
        <div
          className="mt-4 flex h-14 items-end gap-1 select-none"
          role="slider"
          aria-label="แถบเวลาเล่นไฟล์เสียง"
          aria-valuemin={0}
          aria-valuemax={duration}
          aria-valuenow={Math.round(currentTime)}
        >
          {waveformBars.map((height, idx) => {
            const barPct = ((idx + 1) / waveformBars.length) * 100;
            const active = barPct <= progressPct;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => seekTo((idx / waveformBars.length) * duration)}
                style={{ height: `${height}%` }}
                aria-label={`ข้ามไปยังวินาทีที่ ${Math.round((idx / waveformBars.length) * duration)}`}
                className={`flex-1 rounded-sm transition-colors cursor-pointer ${
                  active ? "bg-white" : "bg-white/30 hover:bg-white/55"
                }`}
              />
            );
          })}
        </div>

        <div className="mt-3">
          <input
            type="range"
            min={0}
            max={duration}
            value={Math.round(currentTime)}
            onChange={(e) => seekTo(Number(e.target.value))}
            aria-label="เลื่อนเวลาเสียง"
            className="w-full accent-white cursor-pointer"
          />
        </div>
      </div>

      {/* 3-Dimension Scores (Out of 10) */}
      <div className="mb-6 grid gap-4 md:grid-cols-4">
        {dimensionCards.map((d) => (
          <div key={d.label} className="rounded-xl border bg-card p-5">
            <div className="text-xs font-medium text-muted-foreground">{d.label}</div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-semibold tabular-nums text-foreground">
                {d.score.toFixed(1)}
              </span>
              <span className="font-mono text-sm text-muted-foreground">/ 10</span>
            </div>
            <Progress value={d.score * 10} className="mt-3 h-2" />
            <p className="mt-2 text-xs text-muted-foreground">{d.desc}</p>
          </div>
        ))}

        <div className="rounded-xl border bg-card p-5">
          <div className="text-xs font-medium text-muted-foreground">คะแนนเฉลี่ยรวม</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-semibold tabular-nums text-primary">
              {avg10.toFixed(1)}
            </span>
            <span className="font-mono text-sm text-muted-foreground">/ 10</span>
          </div>
          <div className="mt-3">
            <Stars value={call.hybridScore} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">คำนวณจาก 3 ทักษะหลักและ Hybrid Valence</p>
        </div>
      </div>

      {/* Emotion Analytics Charts */}
      <div className="mb-6 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        {/* Timeline Chart: 5-Level Emotion Timeline + Valence */}
        <div className="rounded-xl border bg-card p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold">
                {chartView === "emotions"
                  ? "ไทม์ไลน์อารมณ์ 5 ระดับตลอดบทสนทนา"
                  : "ไทม์ไลน์ Valence แยกฝั่งพนักงานและลูกค้า"}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                ซิงค์กับตำแหน่งเวลาที่ {fmtTime(currentTime)} (เส้นประแนวตั้ง)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setChartView("emotions")}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    chartView === "emotions"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground"
                  }`}
                >
                  อารมณ์ 5 ระดับ
                </button>
                <button
                  type="button"
                  onClick={() => setChartView("valence")}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    chartView === "valence"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground"
                  }`}
                >
                  Valence พนักงาน/ลูกค้า
                </button>
              </div>

              {chartView === "valence" && (
                <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
                  {(["ema", "ma", "raw"] as SmoothMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSmoothMode(m)}
                      className={`rounded-md px-2 py-1 font-mono text-[11px] uppercase cursor-pointer ${
                        smoothMode === m
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="h-72">
            <ResponsiveContainer>
              {chartView === "emotions" ? (
                <AreaChart data={timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="t"
                    tickFormatter={(v) => fmtTime(Number(v))}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} width={36} />
                  <Tooltip
                    labelFormatter={(v) => `เวลา ${fmtTime(Number(v))}`}
                    formatter={(val, name) => [`${val}%`, String(name)]}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <ReferenceLine
                    x={currentPoint?.t}
                    stroke="#0F172A"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                  />
                  {EMOTION_META.map((em) => (
                    <Area
                      key={em.key}
                      type="monotone"
                      dataKey={em.key}
                      name={em.name}
                      stackId="1"
                      stroke={em.color}
                      fill={em.color}
                      fillOpacity={0.68}
                    />
                  ))}
                </AreaChart>
              ) : (
                <LineChart data={timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="t"
                    tickFormatter={(v) => fmtTime(Number(v))}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis domain={[-1, 1]} tick={{ fontSize: 11 }} width={32} />
                  <Tooltip labelFormatter={(v) => `เวลา ${fmtTime(Number(v))}`} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <ReferenceLine y={0} stroke="var(--border)" />
                  <ReferenceLine
                    x={currentPoint?.t}
                    stroke="#0F172A"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="agent"
                    name="พนักงาน (Agent)"
                    stroke="#0D9488"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="customer"
                    name="ลูกค้า (Customer)"
                    stroke="#1D4ED8"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5-Emotion Distribution Chart */}
        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold">สัดส่วนอารมณ์ 5 ระดับ (% ตลอดสาย)</h2>
          <p className="mt-0.5 mb-4 text-xs text-muted-foreground">
            เปรียบเทียบสัดส่วนอารมณ์ของพนักงานและลูกค้า
          </p>

          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={data.distribution} layout="vertical" margin={{ left: 12 }}>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis
                  type="category"
                  dataKey="emotion"
                  tick={{ fontSize: 11 }}
                  width={76}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(val) => `${val}%`} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="agent" name="พนักงาน" fill="#0D9488" radius={[0, 3, 3, 0]} />
                <Bar dataKey="customer" name="ลูกค้า" fill="#1D4ED8" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 space-y-1.5 border-t pt-3">
            {data.distribution.map((row) => (
              <div key={row.emotion} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{row.label}</span>
                <span className="font-mono tabular-nums text-foreground">
                  พนักงาน {row.agent}% · ลูกค้า {row.customer}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Critical Moments */}
      <div className="mb-6 rounded-xl border bg-card p-5">
        <h2 className="mb-3 text-sm font-semibold">จุดเปลี่ยนอารมณ์สำคัญ (คลิกเพื่อข้ามไปฟังในช่วงเวลานั้น)</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {data.criticalMoments.map((m) => (
            <button
              key={`${m.t}-${m.speaker}`}
              type="button"
              onClick={() => {
                seekTo(m.t);
                setPlaying(true);
              }}
              className="rounded-lg border bg-background p-3.5 text-left transition-colors hover:border-primary/60 hover:bg-accent/50 cursor-pointer"
            >
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="font-semibold text-primary">{fmtTime(m.t)}</span>
                <span className="text-muted-foreground">
                  {m.speaker === "agent" ? "พนักงาน" : "ลูกค้า"} · {m.emotion}
                </span>
              </div>
              <div className="mt-1.5 text-sm font-medium text-foreground">{m.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Section: Evaluator Scoring & Warning Box OR Read-Only Mode */}
      <div className="rounded-xl border bg-card p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b pb-4">
          <div>
            <h2 className="text-base font-semibold">
              {isEvaluator
                ? "กล่องบันทึกคะแนนประเมินและส่งข้อความเตือน (Evaluator)"
                : "สรุปผลการประเมินและข้อเสนอแนะจากผู้ประเมิน"}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {isEvaluator
                ? "ให้คะแนนเต็ม 10 แยก 3 ด้าน พิมพ์คอมเมนต์ และส่งข้อความเตือนไปยังพนักงานเจ้าของสายได้โดยตรง"
                : `โหมดอ่านอย่างเดียว · ประเมินโดย ${call.evaluatedBy ?? "ผู้ประเมิน QA"}`}
            </p>
          </div>
          {!isEvaluator && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
              โหมดอ่านอย่างเดียว
            </span>
          )}
        </div>

        {isEvaluator ? (
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Left: 3-Dimension Scoring + Evaluator Comment */}
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                saveEvalMutation.mutate();
              }}
            >
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <Label>1. ความเอาใจใส่ (Empathy)</Label>
                    <span className="font-mono font-semibold tabular-nums text-primary">
                      {empathy.toFixed(1)} / 10
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={10}
                    step={0.5}
                    value={[empathy]}
                    onValueChange={(v) => setEmpathy(v[0] ?? 0)}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <Label>2. ความกระตือรือร้น (Enthusiasm)</Label>
                    <span className="font-mono font-semibold tabular-nums text-primary">
                      {enthusiasm.toFixed(1)} / 10
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={10}
                    step={0.5}
                    value={[enthusiasm]}
                    onValueChange={(v) => setEnthusiasm(v[0] ?? 0)}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <Label>3. การแก้ไขปัญหา (Problem Solving)</Label>
                    <span className="font-mono font-semibold tabular-nums text-primary">
                      {problemSolving.toFixed(1)} / 10
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={10}
                    step={0.5}
                    value={[problemSolving]}
                    onValueChange={(v) => setProblemSolving(v[0] ?? 0)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="eval-comment">คอมเมนต์ประเมินสายสนทนา</Label>
                <Textarea
                  id="eval-comment"
                  rows={3}
                  placeholder="พิมพ์ข้อสังเกต จุดเด่น และคำแนะนำในการปรับปรุงบริการ..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                disabled={saveEvalMutation.isPending}
                className="bg-brand-gradient-hover text-white"
              >
                {saveEvalMutation.isPending ? "กำลังบันทึก..." : "บันทึกคะแนนและคอมเมนต์"}
              </Button>
            </form>

            {/* Right: Send Warning / Feedback to Agent */}
            <form
              className="space-y-4 rounded-xl border bg-background p-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!warningMsg.trim()) {
                  toast.error("กรุณาพิมพ์ข้อความก่อนส่งไปยังพนักงาน");
                  return;
                }
                sendWarningMutation.mutate();
              }}
            >
              <div>
                <h3 className="text-sm font-semibold">
                  ส่งข้อความแจ้งเตือนไปยังพนักงาน ({call.agentName} · {call.agentCode})
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  ข้อความนี้จะแสดงในกล่องแจ้งเตือนของพนักงานเจ้าของสายทันที
                </p>
              </div>

              <div className="space-y-1.5">
                <Label>ระดับข้อความ</Label>
                <Select
                  value={severity}
                  onValueChange={(v) => setSeverity(v as "feedback" | "warning")}
                >
                  <SelectTrigger className="bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="feedback">ข้อเสนอแนะเชิงบวก / Coaching</SelectItem>
                    <SelectItem value="warning">ข้อความแจ้งเตือน (Warning)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="agent-warning">ข้อความถึงพนักงาน</Label>
                <Textarea
                  id="agent-warning"
                  rows={4}
                  placeholder="ระบุช่วงเวลาหรือพฤติกรรมที่ต้องการให้พนักงานรับทราบและปรับปรุง..."
                  className="bg-card"
                  value={warningMsg}
                  onChange={(e) => setWarningMsg(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                variant="secondary"
                disabled={sendWarningMutation.isPending}
                className="w-full"
              >
                <Send className="h-4 w-4" />
                {sendWarningMutation.isPending ? "กำลังส่งข้อความ..." : "ส่งข้อความเตือนไปยังพนักงาน"}
              </Button>
            </form>
          </div>
        ) : (
          /* Read-Only View for Agent & Customer */
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border bg-background p-4">
                <div className="text-xs text-muted-foreground">ความเอาใจใส่ (Empathy)</div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {call.scores.empathy.toFixed(1)} / 10
                </div>
              </div>
              <div className="rounded-lg border bg-background p-4">
                <div className="text-xs text-muted-foreground">ความกระตือรือร้น (Enthusiasm)</div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {call.scores.enthusiasm.toFixed(1)} / 10
                </div>
              </div>
              <div className="rounded-lg border bg-background p-4">
                <div className="text-xs text-muted-foreground">การแก้ไขปัญหา (Problem Solving)</div>
                <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {call.scores.problemSolving.toFixed(1)} / 10
                </div>
              </div>
            </div>

            <div className="rounded-lg border bg-background p-4">
              <div className="text-xs font-medium text-muted-foreground">ความคิดเห็นจากผู้ประเมิน</div>
              <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                {call.evaluatorComment?.trim()
                  ? call.evaluatorComment
                  : "ยังไม่มีความคิดเห็นเพิ่มเติมจากผู้ประเมิน"}
              </p>
            </div>

            {user?.role === "customer" && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="text-xs text-muted-foreground">
                  พบข้อผิดพลาดในการให้บริการหรือไม่? คุณสามารถแจ้ง Report เพื่อให้ทีม QA ตรวจสอบได้
                </p>
                <ReportDialog
                  user={user}
                  defaultCallId={call.id}
                  defaultAgentCode={call.agentCode}
                  defaultAgentName={call.agentName}
                  triggerLabel="แจ้งปัญหา / ส่ง Report"
                  triggerVariant="default"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
