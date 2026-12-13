import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
  CalendarDays,
  CheckCircle2,
  IdCard,
  KeyRound,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { authService } from "@/services/authService";
import { callService } from "@/services/callService";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "โปรไฟล์ · VibeDesk Service" },
      { name: "description", content: "ข้อมูลบัญชีผู้ใช้งาน VibeDesk Service" },
    ],
  }),
  component: Profile,
});

function formatJoinDate(iso?: string) {
  const d = iso ? new Date(iso) : new Date("2025-11-18T09:00:00.000Z");
  return d.toLocaleDateString("th-TH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function resolveUserCode(user: { role: string; userCode?: string; agentCode?: string }) {
  if (user.userCode) return user.userCode;
  if (user.agentCode) return user.agentCode;
  if (user.role === "evaluator") return "QA-008";
  if (user.role === "agent") return "AG-101";
  return "CUS-204";
}

function Profile() {
  const { user, setUser } = useAuth();
  const qc = useQueryClient();
  const [name, setName] = useState(user?.name ?? "");
  const [org, setOrg] = useState(user?.organization ?? "");

  // Simulated Password Change Dialog State
  const [pwOpen, setPwOpen] = useState(false);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setOrg(user.organization);
    }
  }, [user]);

  const { data: calls = [] } = useQuery({
    queryKey: ["calls"],
    queryFn: callService.listCalls,
    enabled: !!user,
  });

  const { data: allNotifications = [] } = useQuery({
    queryKey: ["notifications", "all"],
    queryFn: () => callService.listNotifications(),
    enabled: !!user,
  });

  const { data: reports = [] } = useQuery({
    queryKey: ["reports"],
    queryFn: callService.listReports,
    enabled: !!user,
  });

  const markRead = useMutation({
    mutationFn: (id: string) => callService.markNotificationRead(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("ทำเครื่องหมายว่าอ่านแล้ว");
    },
  });

  const roleNotifications = useMemo(() => {
    if (!user) return [];
    if (user.role === "agent") {
      return allNotifications.filter(
        (n) => (user.agentCode && n.agentCode === user.agentCode) || n.agentName === user.name,
      );
    }
    return allNotifications;
  }, [allNotifications, user]);

  const roleStats = useMemo(() => {
    if (!user) return [];

    if (user.role === "evaluator") {
      const evaluated = calls.filter((c) => Boolean(c.evaluatedBy));
      const avg10 = evaluated.length
        ? evaluated.reduce(
            (s, c) => s + (c.scores.empathy + c.scores.enthusiasm + c.scores.problemSolving) / 3,
            0,
          ) / evaluated.length
        : 0;
      const openReports = reports.filter((r) => r.status === "open").length;
      return [
        { label: "สายที่ประเมินแล้ว", value: String(evaluated.length), unit: "สาย" },
        { label: "เคสที่ส่งคำเตือน", value: String(allNotifications.length), unit: "เคส" },
        { label: "คะแนนประเมินเฉลี่ย", value: avg10.toFixed(1), unit: "/ 10" },
        { label: "Report รอตรวจสอบ", value: String(openReports), unit: "รายการ" },
      ];
    }

    if (user.role === "agent") {
      const myCalls = calls.filter(
        (c) => (user.agentCode && c.agentCode === user.agentCode) || c.agentName === user.name,
      );
      const avg10 = myCalls.length
        ? myCalls.reduce(
            (s, c) => s + (c.scores.empathy + c.scores.enthusiasm + c.scores.problemSolving) / 3,
            0,
          ) / myCalls.length
        : 0;
      const avgEmpathy = myCalls.length
        ? myCalls.reduce((s, c) => s + c.scores.empathy, 0) / myCalls.length
        : 0;
      const unread = roleNotifications.filter((n) => !n.read).length;
      return [
        { label: "จำนวนสายที่รับ", value: String(myCalls.length), unit: "สาย" },
        { label: "คะแนนเฉลี่ยส่วนตัว", value: avg10.toFixed(1), unit: "/ 10" },
        { label: "ความเอาใจใส่เฉลี่ย", value: avgEmpathy.toFixed(1), unit: "/ 10" },
        { label: "แจ้งเตือนที่ยังไม่อ่าน", value: String(unread), unit: "ข้อความ" },
      ];
    }

    const avgService = calls.length
      ? calls.reduce(
          (s, c) => s + (c.scores.empathy + c.scores.enthusiasm + c.scores.problemSolving) / 3,
          0,
        ) / calls.length
      : 0;
    const reviewed = reports.filter((r) => r.status === "reviewed").length;
    return [
      { label: "ประวัติการติดต่อในระบบ", value: String(calls.length), unit: "สาย" },
      { label: "คะแนนบริการเฉลี่ย", value: avgService.toFixed(1), unit: "/ 10" },
      { label: "Report ที่ส่งทั้งหมด", value: String(reports.length), unit: "รายการ" },
      { label: "Report ที่ตรวจแล้ว", value: String(reviewed), unit: "รายการ" },
    ];
  }, [user, calls, allNotifications, reports, roleNotifications]);

  if (!user) return null;

  const accountCode = resolveUserCode(user);

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setPwError("");
    if (newPw.length < 6) {
      setPwError("รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (newPw !== confirmPw) {
      setPwError("รหัสผ่านใหม่และการยืนยันไม่ตรงกัน");
      return;
    }
    setPwBusy(true);
    try {
      await authService.changePassword(user.id, curPw, newPw);
      toast.success("เปลี่ยนรหัสผ่านจำลองเรียบร้อยแล้ว");
      setCurPw("");
      setNewPw("");
      setConfirmPw("");
      setPwOpen(false);
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "ไม่สามารถเปลี่ยนรหัสผ่านได้");
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="โปรไฟล์ผู้ใช้งาน"
        subtitle="จัดการข้อมูลบัญชีส่วนตัว สถิติการใช้งาน และข้อความแจ้งเตือนใน VibeDesk Service"
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* Left Column: Account Card + Edit Profile Form */}
        <div className="space-y-6">
          <div className="rounded-xl border bg-card p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-xl font-semibold text-white">
                {user.name.slice(0, 1)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-semibold text-foreground">{user.name}</div>
                <div className="truncate text-sm text-muted-foreground">{user.email}</div>
                <div className="mt-1 text-xs font-medium text-primary">{user.roleLabel}</div>
              </div>
            </div>

            <div className="mt-5 grid gap-3 border-t pt-4 sm:grid-cols-2">
              <div className="flex items-center gap-2.5 text-sm">
                <IdCard className="h-4 w-4 shrink-0 text-primary" />
                <div>
                  <div className="text-xs text-muted-foreground">
                    รหัสประจำตัว{user.role === "agent" ? "พนักงาน" : "ผู้ใช้งาน"}
                  </div>
                  <div className="font-mono font-semibold tabular-nums text-foreground">
                    {accountCode}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-sm">
                <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
                <div>
                  <div className="text-xs text-muted-foreground">วันที่เข้าร่วม</div>
                  <div className="font-medium text-foreground">{formatJoinDate(user.joinedAt)}</div>
                </div>
              </div>
            </div>

            <div className="mt-5 border-t pt-4">
              <Dialog open={pwOpen} onOpenChange={setPwOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="w-full sm:w-auto">
                    <KeyRound className="h-4 w-4" />
                    เปลี่ยนรหัสผ่านจำลอง
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>เปลี่ยนรหัสผ่าน (โหมดจำลอง)</DialogTitle>
                    <DialogDescription>
                      อัปเดตรหัสผ่านในระบบ Mock Auth (รหัสผ่านเริ่มต้นของบัญชีทดสอบคือ{" "}
                      <span className="font-mono">password123</span>)
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handlePasswordSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="cur-pw">รหัสผ่านปัจจุบัน</Label>
                      <Input
                        id="cur-pw"
                        type="password"
                        required
                        value={curPw}
                        onChange={(e) => setCurPw(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="new-pw">รหัสผ่านใหม่</Label>
                      <Input
                        id="new-pw"
                        type="password"
                        required
                        placeholder="อย่างน้อย 6 ตัวอักษร"
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cfm-pw">ยืนยันรหัสผ่านใหม่</Label>
                      <Input
                        id="cfm-pw"
                        type="password"
                        required
                        value={confirmPw}
                        onChange={(e) => setConfirmPw(e.target.value)}
                      />
                    </div>
                    {pwError && <p className="text-sm text-destructive">{pwError}</p>}
                    <DialogFooter>
                      <Button type="button" variant="ghost" onClick={() => setPwOpen(false)}>
                        ยกเลิก
                      </Button>
                      <Button
                        type="submit"
                        disabled={pwBusy}
                        className="bg-brand-gradient-hover text-white"
                      >
                        {pwBusy ? "กำลังบันทึก..." : "ยืนยันเปลี่ยนรหัสผ่าน"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <form
            className="space-y-4 rounded-xl border bg-card p-6"
            onSubmit={async (e) => {
              e.preventDefault();
              setUser(await authService.updateProfile(user.id, { name, organization: org }));
              toast.success("บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว");
            }}
          >
            <h2 className="text-sm font-semibold text-foreground">แก้ไขข้อมูลส่วนตัว</h2>
            <div className="space-y-2">
              <Label htmlFor="pname">ชื่อ-นามสกุล</Label>
              <Input id="pname" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prole">บทบาทผู้ใช้งาน</Label>
              <Input id="prole" disabled value={`${user.roleLabel} (${accountCode})`} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="porg">หน่วยงาน / องค์กร</Label>
              <Input id="porg" value={org} onChange={(e) => setOrg(e.target.value)} />
            </div>
            <Button type="submit" className="bg-brand-gradient-hover text-white">
              บันทึกข้อมูล
            </Button>
          </form>
        </div>

        {/* Right Column: Top = Personal Stats Card, Bottom = Notifications Box */}
        <div className="space-y-6">
          {/* Top: Role-Based Personal Usage Summary */}
          <div className="rounded-xl border bg-card p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">สรุปสถิติการใช้งานส่วนตัว</h2>
              </div>
              <span className="text-xs text-muted-foreground">{user.roleLabel}</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {roleStats.map((stat, idx) => (
                <div key={stat.label} className="rounded-lg border bg-background p-4">
                  <div className="text-xs text-muted-foreground">{stat.label}</div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span
                      className={`font-mono text-2xl font-semibold tabular-nums ${
                        idx === 1 ? "text-primary" : "text-foreground"
                      }`}
                    >
                      {stat.value}
                    </span>
                    <span className="text-xs text-muted-foreground">{stat.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom: Notifications Box */}
          <div className="rounded-xl border bg-card p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">กล่องข้อความแจ้งเตือน (Notifications)</h2>
              </div>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {user.role === "customer"
                  ? `${calls.slice(0, 4).length} อัปเดต`
                  : `${roleNotifications.length} รายการ`}
              </span>
            </div>

            {user.role === "customer" ? (
              <div className="space-y-3">
                {reports.map((r) => (
                  <Link
                    key={r.id}
                    to="/calls/$callId"
                    params={{ callId: r.callId ?? "CALL-1003" }}
                    className="block rounded-lg border bg-background p-4 transition-colors hover:border-primary/60 hover:bg-accent/40"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-medium text-primary">
                        {r.callId ?? "CALL-1003"} · {r.id}
                      </span>
                      <span className="text-muted-foreground">
                        {r.status === "reviewed" ? "ทีม QA ตรวจสอบแล้ว" : "กำลังตรวจสอบ"}
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-medium text-foreground">
                      อัปเดตคำร้อง: {r.category}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{r.description}</p>
                    <div className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary">
                      เปิดดูรายละเอียดสายสนทนา <ArrowUpRight className="h-3.5 w-3.5" />
                    </div>
                  </Link>
                ))}
                {calls.slice(0, 2).map((c) => (
                  <Link
                    key={c.id}
                    to="/calls/$callId"
                    params={{ callId: c.id }}
                    className="block rounded-lg border bg-background p-4 transition-colors hover:border-primary/60 hover:bg-accent/40"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-medium text-primary">{c.id}</span>
                      <span className="text-muted-foreground">อัปเดตผลประเมินล่าสุด</span>
                    </div>
                    <div className="mt-1.5 text-sm font-medium text-foreground">
                      {c.title} · พนักงาน {c.agentName} ({c.agentCode})
                    </div>
                    <div className="mt-1 font-mono text-xs text-muted-foreground">
                      คะแนนเฉลี่ย{" "}
                      {(
                        (c.scores.empathy + c.scores.enthusiasm + c.scores.problemSolving) /
                        3
                      ).toFixed(1)}{" "}
                      / 10
                    </div>
                  </Link>
                ))}
              </div>
            ) : roleNotifications.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">ยังไม่มีข้อความแจ้งเตือนในระบบ</p>
            ) : (
              <div className="space-y-3">
                {roleNotifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-4 transition-colors ${
                      n.read ? "bg-background/70" : "bg-background"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          n.severity === "warning" ? "text-destructive" : "text-primary"
                        }`}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {n.severity === "warning" ? "ข้อความเตือนจากผู้ประเมิน" : "ข้อเสนอแนะจากผู้ประเมิน"}
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {new Date(n.createdAt).toLocaleDateString("th-TH")}
                      </span>
                    </div>

                    <Link
                      to="/calls/$callId"
                      params={{ callId: n.callId }}
                      className="mt-2 block group"
                    >
                      <div className="text-sm font-medium text-foreground group-hover:text-primary">
                        สาย {n.callId} · {n.callTitle}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {n.message}
                      </p>
                      <div className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                        เปิดดูรายละเอียดสาย {n.callId}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </div>
                    </Link>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs text-muted-foreground">
                      <span>
                        {user.role === "evaluator"
                          ? `ส่งถึง ${n.agentName} (${n.agentCode})`
                          : `ผู้ประเมิน: ${n.fromEvaluator}`}
                      </span>
                      {user.role === "agent" && !n.read ? (
                        <button
                          type="button"
                          onClick={() => markRead.mutate(n.id)}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          ทำเครื่องหมายว่าอ่านแล้ว
                        </button>
                      ) : (
                        <span>{n.read ? "อ่านแล้ว" : "ยังไม่อ่าน"}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
