import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Bell, CheckCircle2, Search, Upload } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Stars } from "@/components/app/AppShell";
import { ReportDialog } from "@/components/app/ReportDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { callService } from "@/services/callService";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "แดชบอร์ด · VibeDesk Service" },
      { name: "description", content: "ภาพรวมคุณภาพงานบริการ VibeDesk Service" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [query, setQuery] = useState("");

  const { data: calls = [] } = useQuery({
    queryKey: ["calls"],
    queryFn: callService.listCalls,
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", user?.agentCode],
    queryFn: () => callService.listNotifications(user?.agentCode),
    enabled: user?.role === "agent",
  });

  const { data: reports = [] } = useQuery({
    queryKey: ["reports"],
    queryFn: callService.listReports,
    enabled: user?.role === "customer" || user?.role === "evaluator",
  });

  const markRead = useMutation({
    mutationFn: (id: string) => callService.markNotificationRead(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("ทำเครื่องหมายว่าอ่านแล้ว");
    },
  });

  const markReportReviewed = useMutation({
    mutationFn: (id: string) => callService.markReportReviewed(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["reports"] });
      toast.success("อัปเดตสถานะ Report เป็นตรวจสอบแล้ว");
    },
  });

  const scopedCalls = useMemo(() => {
    if (!user) return calls;
    if (user.role === "agent") {
      return calls.filter(
        (c) => (user.agentCode && c.agentCode === user.agentCode) || c.agentName === user.name,
      );
    }
    return calls;
  }, [calls, user]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return scopedCalls.filter(
      (c) =>
        c.agentName.toLowerCase().includes(q) ||
        c.agentCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q),
    );
  }, [scopedCalls, query]);

  if (!user) return null;

  const avgHybrid = scopedCalls.length
    ? scopedCalls.reduce((s, c) => s + c.hybridScore, 0) / scopedCalls.length
    : 0;
  const avg10 = scopedCalls.length
    ? scopedCalls.reduce(
        (s, c) => s + (c.scores.empathy + c.scores.enthusiasm + c.scores.problemSolving) / 3,
        0,
      ) / scopedCalls.length
    : 0;
  const lowCalls = scopedCalls.filter((c) => c.hybridScore < 3.4);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const openReports = reports.filter((r) => r.status === "open");

  const byAgent = Object.values(
    calls.reduce<Record<string, { name: string; code: string; score: number; n: number }>>(
      (acc, c) => {
        const a = acc[c.agentCode] ?? {
          name: c.agentName,
          code: c.agentCode,
          score: 0,
          n: 0,
        };
        a.score += (c.scores.empathy + c.scores.enthusiasm + c.scores.problemSolving) / 3;
        a.n += 1;
        acc[c.agentCode] = a;
        return acc;
      },
      {},
    ),
  ).map((a) => ({
    name: `${a.name.split(" ")[0] ?? a.name} (${a.code})`,
    score: Math.round((a.score / a.n) * 10) / 10,
  }));

  const stats =
    user.role === "agent"
      ? [
          ["สายสนทนาของฉัน", String(scopedCalls.length)],
          ["คะแนนเฉลี่ย (เต็ม 10)", avg10.toFixed(1)],
          ["แจ้งเตือนที่ยังไม่อ่าน", String(unreadCount)],
          ["คะแนน Hybrid (เต็ม 5)", avgHybrid.toFixed(2)],
        ]
      : user.role === "customer"
        ? [
            ["สายสนทนาในระบบ", String(scopedCalls.length)],
            ["คะแนนบริการเฉลี่ย", `${avg10.toFixed(1)} / 10`],
            ["ความพึงพอใจรวม", `${avgHybrid.toFixed(2)} / 5`],
            ["Report ที่ส่งแล้ว", String(reports.length)],
          ]
        : [
            ["สายสนทนาทั้งหมด", String(scopedCalls.length)],
            ["คะแนนเฉลี่ย (เต็ม 10)", avg10.toFixed(1)],
            ["สายที่ต้อง Coaching", String(lowCalls.length)],
            ["Report รอตรวจสอบ", String(openReports.length)],
          ];

  const headerAction = (
    <>
      {(user.role === "customer" || user.role === "evaluator") && (
        <ReportDialog
          user={user}
          triggerVariant={user.role === "customer" ? "default" : "outline"}
        />
      )}
      {(user.role === "agent" || user.role === "evaluator") && (
        <Button asChild className="bg-brand-gradient-hover text-white whitespace-nowrap shrink-0">
          <Link to="/upload">
            <Upload className="h-4 w-4" />
            อัปโหลดเสียง
          </Link>
        </Button>
      )}
    </>
  );

  return (
    <>
      <PageHeader
        title="แดชบอร์ดภาพรวม"
        subtitle={`ยินดีต้อนรับ ${user.name} · บทบาท ${user.roleLabel}${
          user.agentCode ? ` (${user.agentCode})` : ""
        }`}
        action={headerAction}
      />

      {/* Real Search Bar across Agent Name, Agent Code, Topic, Call ID */}
      <div className="mb-6 rounded-xl border bg-card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อพนักงาน, รหัสพนักงาน (เช่น AG-101), หัวข้อสนทนา หรือรหัสสาย (CALL-1001)..."
              className="pl-9"
            />
          </div>
          <Button asChild variant="outline" className="whitespace-nowrap shrink-0">
            <Link to="/calls" search={query.trim() ? { q: query.trim() } : {}}>
              ค้นหาในคลังสายสนทนา
            </Link>
          </Button>
        </div>

        {query.trim() !== "" && (
          <div className="mt-3 border-t pt-3">
            <div className="mb-2 text-xs text-muted-foreground">
              พบผลการค้นหา {searchResults.length} รายการ
            </div>
            {searchResults.length === 0 ? (
              <p className="text-sm text-muted-foreground">ไม่พบสายสนทนาหรือพนักงานที่ตรงกับ "{query}"</p>
            ) : (
              <ul className="divide-y">
                {searchResults.slice(0, 6).map((c) => (
                  <li key={c.id}>
                    <Link
                      to="/calls/$callId"
                      params={{ callId: c.id }}
                      className="flex flex-col justify-between gap-2 py-2.5 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center px-2 rounded-md"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-foreground">
                          {c.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
                          <span>{c.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {c.agentName} ({c.agentCode})
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="font-mono text-xs tabular-nums text-primary">
                          {(
                            (c.scores.empathy + c.scores.enthusiasm + c.scores.problemSolving) /
                            3
                          ).toFixed(1)}{" "}
                          / 10
                        </span>
                        <Stars value={c.hybridScore} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, value], i) => (
          <div key={label} className="rounded-xl border bg-card p-5">
            <div className="text-xs text-muted-foreground">{label}</div>
            <div
              className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${
                i === 2 ? "text-primary" : "text-foreground"
              }`}
            >
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* Role-Specific Content Panels */}
      {user.role === "agent" && (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          {/* Notifications from Evaluator */}
          <div className="rounded-xl border bg-card p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">ข้อความแจ้งเตือนจากผู้ประเมิน (QA)</h2>
              </div>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                ยังไม่อ่าน {unreadCount} รายการ
              </span>
            </div>

            {notifications.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">ยังไม่มีข้อความแจ้งเตือนจากผู้ประเมิน</p>
            ) : (
              <ul className="space-y-3">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className={`rounded-lg border p-4 ${
                      n.read ? "bg-background/60 opacity-80" : "bg-background"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          n.severity === "warning" ? "text-destructive" : "text-primary"
                        }`}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {n.severity === "warning" ? "แจ้งเตือนปรับปรุง" : "ข้อเสนอแนะ"}
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {new Date(n.createdAt).toLocaleDateString("th-TH")}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-foreground">{n.message}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs">
                      <div className="text-muted-foreground">
                        จาก {n.fromEvaluator} · สาย{" "}
                        <Link
                          to="/calls/$callId"
                          params={{ callId: n.callId }}
                          className="font-mono text-primary hover:underline"
                        >
                          {n.callId}
                        </Link>
                      </div>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => markRead.mutate(n.id)}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          ทำเครื่องหมายว่าอ่านแล้ว
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Agent Own Recent Calls */}
          <div className="rounded-xl border bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold">สายสนทนาของฉัน ({user.agentCode})</h2>
              <Link to="/calls" className="text-xs text-primary hover:underline">
                ดูทั้งหมด →
              </Link>
            </div>
            <ul className="divide-y">
              {scopedCalls.slice(0, 6).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <Link to="/calls/$callId" params={{ callId: c.id }} className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium hover:text-primary">{c.title}</div>
                    <div className="font-mono text-xs text-muted-foreground">
                      {c.id} · Empathy {c.scores.empathy}/10
                    </div>
                  </Link>
                  <Stars value={c.hybridScore} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {user.role === "customer" && (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="rounded-xl border bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold">ประวัติการให้บริการล่าสุด</h2>
              <Link to="/calls" className="text-xs text-primary hover:underline">
                ค้นหาทั้งหมด →
              </Link>
            </div>
            <ul className="divide-y">
              {scopedCalls.slice(0, 6).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <Link to="/calls/$callId" params={{ callId: c.id }} className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium hover:text-primary">{c.title}</div>
                    <div className="font-mono text-xs text-muted-foreground">
                      {c.id} · {c.agentName} ({c.agentCode})
                    </div>
                  </Link>
                  <Stars value={c.hybridScore} />
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold">รายการ Report แจ้งปัญหาของคุณ</h2>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {reports.length} รายการ
              </span>
            </div>
            {reports.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">ยังไม่มีประวัติการส่ง Report แจ้งปัญหา</p>
            ) : (
              <ul className="space-y-3">
                {reports.slice(0, 5).map((r) => (
                  <li key={r.id} className="rounded-lg border bg-background p-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-muted-foreground">
                        {r.id}
                        {r.callId ? ` · ${r.callId}` : ""}
                      </span>
                      <span
                        className={
                          r.status === "reviewed"
                            ? "font-medium text-primary"
                            : "font-medium text-customer"
                        }
                      >
                        {r.status === "reviewed" ? "ตรวจสอบแล้ว" : "รอตรวจสอบ"}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-medium">{r.category}</div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {r.description}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {user.role === "evaluator" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
            <div className="rounded-xl border bg-card p-5">
              <h2 className="mb-4 text-sm font-semibold">คะแนนเฉลี่ยรายพนักงาน (เต็ม 10 คะแนน)</h2>
              <div className="h-64">
                <ResponsiveContainer>
                  <BarChart data={byAgent}>
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 10]}
                      tick={{ fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      width={28}
                    />
                    <Tooltip cursor={{ fill: "var(--muted)" }} />
                    <Bar dataKey="score" fill="var(--agent)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-5">
              <h2 className="mb-4 text-sm font-semibold">สายที่ต้องติดตาม / Coaching</h2>
              <ul className="divide-y">
                {lowCalls.slice(0, 6).map((c) => (
                  <li
                    key={c.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5"
                  >
                    <Link to="/calls/$callId" params={{ callId: c.id }} className="min-w-0">
                      <div className="truncate text-sm font-medium hover:text-primary">
                        {c.title}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {c.id} · {c.agentName} ({c.agentCode})
                      </div>
                    </Link>
                    <Stars value={c.hybridScore} />
                  </li>
                ))}
                {lowCalls.length === 0 && (
                  <li className="py-4 text-sm text-muted-foreground">ไม่มีสายที่ต้อง Coaching เพิ่มเติม</li>
                )}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold">รายงานปัญหา (Reports) จากลูกค้าและทีม QA</h2>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                รอตรวจสอบ {openReports.length} รายการ
              </span>
            </div>
            <ul className="divide-y">
              {reports.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
                      <span>{r.id}</span>
                      {r.callId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <Link
                            to="/calls/$callId"
                            params={{ callId: r.callId }}
                            className="text-primary hover:underline"
                          >
                            {r.callId}
                          </Link>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>ผู้แจ้ง: {r.reporterName}</span>
                    </div>
                    <div className="mt-1 text-sm font-medium">{r.category}</div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                  </div>
                  <div className="shrink-0">
                    {r.status === "open" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markReportReviewed.mutate(r.id)}
                      >
                        ทำเครื่องหมายว่าตรวจสอบแล้ว
                      </Button>
                    ) : (
                      <span className="text-xs font-medium text-primary">ตรวจสอบแล้ว</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
