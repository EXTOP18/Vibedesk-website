import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Headphones, ShieldCheck, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { VibeDeskMark } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { authService } from "@/services/authService";
import { useAuth } from "@/hooks/use-auth";
import type { UserRole } from "@/services/types";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "เข้าสู่ระบบ · VibeDesk Service" },
      { name: "description", content: "เข้าสู่ระบบ VibeDesk Service แยก 3 บทบาท" },
    ],
  }),
  component: () => <AuthForm mode="login" />,
});

const DEMO_ROLES: {
  role: UserRole;
  title: string;
  email: string;
  desc: string;
  icon: typeof UserCheck;
}[] = [
  {
    role: "customer",
    title: "ลูกค้า (Customer)",
    email: "customer@vibedesk.co",
    desc: "ดูภาพรวม ค้นหาพนักงาน/รหัสสาย และส่ง Report แจ้งปัญหา",
    icon: ShieldCheck,
  },
  {
    role: "agent",
    title: "พนักงาน (Agent · AG-101)",
    email: "agent@vibedesk.co",
    desc: "ดูสายของตนเอง อัปโหลดเสียง และดูแจ้งเตือนจากผู้ประเมิน",
    icon: Headphones,
  },
  {
    role: "evaluator",
    title: "ผู้ประเมิน (Evaluator / QA)",
    email: "qa@vibedesk.co",
    desc: "ดูทุกสาย ให้คะแนนเต็ม 10 พิมพ์คอมเมนต์ และส่งแจ้งเตือน",
    icon: UserCheck,
  },
];

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { setUser, switchRole } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("evaluator");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (!isLogin && password.length < 6) {
        throw new Error("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร");
      }
      const u = isLogin
        ? await authService.login(email, password)
        : await authService.register({ name, email, password, role });
      setUser(u);
      toast.success(`เข้าสู่ระบบในฐานะ ${u.roleLabel}`);
      void navigate({ to: "/dashboard" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setBusy(false);
    }
  }

  async function quickRoleLogin(selectedRole: UserRole) {
    setBusy(true);
    try {
      const u = await switchRole(selectedRole);
      toast.success(`เข้าสู่ระบบทดสอบ: ${u.roleLabel}`);
      void navigate({ to: "/dashboard" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      {/* Left Brand Gradient Panel */}
      <div className="hidden flex-col justify-between bg-brand-gradient p-12 text-white lg:flex">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-white">
            <VibeDeskMark className="h-4 w-4" />
            <span className="text-lg font-semibold tracking-tight">VibeDesk Service</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-white/75 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            กลับหน้าต้อนรับ
          </Link>
        </div>

        <div className="max-w-md">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">
            ฟังอารมณ์
            <br />
            ยกระดับคุณภาพทุกสายบริการ
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/80">
            วิเคราะห์อารมณ์ 5 ระดับจากเสียงสนทนา พร้อมประเมินทักษะ 3 มิติ (ความเอาใจใส่, ความกระตือรือร้น,
            การแก้ไขปัญหา) เต็ม 10 คะแนน
          </p>
          <div className="mt-8 space-y-2 border-t border-white/15 pt-6 text-xs text-white/85">
            <div>01 · ลูกค้า (Customer): ตรวจสอบคุณภาพบริการ &amp; ส่ง Report</div>
            <div>02 · พนักงาน (Agent): อัปโหลดเสียง &amp; รับข้อความแจ้งเตือน QA</div>
            <div>03 · ผู้ประเมิน (Evaluator): ให้คะแนน 3 ด้าน &amp; ส่งข้อเสนอแนะ</div>
          </div>
        </div>

        <span className="font-mono text-xs text-white/55">
          VibeDesk Service · AI Deep Learning Call QA
        </span>
      </div>

      {/* Right Auth & Quick Role Switcher Panel */}
      <div className="flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between lg:hidden">
            <Link to="/" className="flex items-center gap-2">
              <VibeDeskMark className="h-4 w-4" />
              <span className="font-semibold">VibeDesk Service</span>
            </Link>
            <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">
              หน้าแรก
            </Link>
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {isLogin ? "เข้าสู่ระบบ VibeDesk Service" : "สมัครสมาชิกใหม่"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {isLogin
                ? "เลือกบทบาทจำลองเพื่อทดสอบทันที หรือเข้าสู่ระบบด้วยอีเมล"
                : "สร้างบัญชีและเลือกบทบาทผู้ใช้งาน"}
            </p>
          </div>

          {/* 1-Click Role Switcher for Demo/Testing */}
          <div className="rounded-xl border bg-card p-4">
            <div className="mb-3 text-xs font-medium text-muted-foreground">
              เข้าสู่ระบบด่วนแบบ Mock Auth (สลับ Role ทดสอบได้ทันที)
            </div>
            <div className="space-y-2">
              {DEMO_ROLES.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.role}
                    type="button"
                    disabled={busy}
                    onClick={() => void quickRoleLogin(item.role)}
                    className="flex w-full items-start gap-3 rounded-lg border bg-background p-3 text-left transition-colors hover:border-primary/50 hover:bg-accent/60 cursor-pointer"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand-gradient text-white">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">{item.title}</span>
                        <span className="font-mono text-[11px] text-primary">เข้าสู่ระบบ →</span>
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">{item.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Standard Email / Password Form */}
          <form onSubmit={submit} className="space-y-4 rounded-xl border bg-card p-5">
            {!isLogin && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="name">ชื่อ-นามสกุล</Label>
                  <Input
                    id="name"
                    required
                    placeholder="เช่น ธนากร วัฒนา"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>บทบาทผู้ใช้งาน</Label>
                  <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="customer">ลูกค้า (Customer)</SelectItem>
                      <SelectItem value="agent">พนักงาน (Agent / Call Center)</SelectItem>
                      <SelectItem value="evaluator">ผู้ประเมิน (Evaluator / QA)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">อีเมล</Label>
              <Input
                id="email"
                type="email"
                required
                placeholder="customer@vibedesk.co / agent@vibedesk.co / qa@vibedesk.co"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">รหัสผ่าน</Label>
              <Input
                id="password"
                type="password"
                required
                placeholder={isLogin ? "รหัสผ่านทดสอบ: password123" : "อย่างน้อย 6 ตัวอักษร"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button
              type="submit"
              disabled={busy}
              className="w-full bg-brand-gradient-hover text-white"
            >
              {isLogin ? "เข้าสู่ระบบด้วยอีเมล" : "สมัครสมาชิก"}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              {isLogin ? (
                <>
                  ยังไม่มีบัญชี?{" "}
                  <Link to="/register" className="font-medium text-primary hover:underline">
                    สมัครสมาชิก
                  </Link>
                </>
              ) : (
                <>
                  มีบัญชีแล้ว?{" "}
                  <Link to="/login" className="font-medium text-primary hover:underline">
                    เข้าสู่ระบบ
                  </Link>
                </>
              )}
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
