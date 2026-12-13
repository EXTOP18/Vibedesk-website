import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import {
  AudioWaveform,
  LayoutDashboard,
  ListMusic,
  LogOut,
  Menu,
  Settings,
  Upload,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import type { UserRole } from "@/services/types";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const PUBLIC_PATHS = ["/", "/login", "/register"];

const ROLE_SHORT: { role: UserRole; label: string }[] = [
  { role: "customer", label: "ลูกค้า" },
  { role: "agent", label: "พนักงาน" },
  { role: "evaluator", label: "ผู้ประเมิน" },
];

export function VibeDeskMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-gradient text-white shadow-xs">
      <AudioWaveform className={className} />
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, ready, logout, switchRole } = useAuth();
  const loc = useLocation();
  const navigate = useNavigate();
  const isPublic = PUBLIC_PATHS.includes(loc.pathname);

  useEffect(() => {
    if (ready && !user && !isPublic) {
      void navigate({ to: "/login" });
    }
  }, [ready, user, isPublic, navigate]);

  if (isPublic) return <>{children}</>;
  if (!ready || !user) return <div className="min-h-screen bg-background" />;

  const nav = [
    { to: "/dashboard", label: "แดชบอร์ด", icon: LayoutDashboard, show: true },
    { to: "/calls", label: "คลังสายสนทนา", icon: ListMusic, show: true },
    {
      to: "/upload",
      label: "อัปโหลดเสียง",
      icon: Upload,
      show: user.role === "agent" || user.role === "evaluator",
    },
    {
      to: "/settings",
      label: "ตั้งค่า API",
      icon: Settings,
      show: user.role === "evaluator" || user.role === "agent",
    },
    { to: "/profile", label: "โปรไฟล์", icon: User, show: true },
  ] as const;

  async function handleRoleSwitch(role: UserRole) {
    if (role === user?.role) return;
    const next = await switchRole(role);
    toast.success(`สลับบทบาทเป็น ${next.roleLabel}`);
    void navigate({ to: "/dashboard" });
  }

  const sidebarBody = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2.5 border-b border-sidebar-border px-5 py-5">
        <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap">
          <VibeDeskMark className="h-4 w-4" />
          <span className="text-base font-semibold tracking-tight">VibeDesk Service</span>
        </Link>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
        {nav
          .filter((item) => item.show)
          .map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/dashboard" }}
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground whitespace-nowrap"
              activeProps={{
                className: "bg-sidebar-accent !text-sidebar-foreground font-medium",
              }}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </Link>
          ))}
      </nav>

      <div className="border-t border-sidebar-border p-4 space-y-3">
        <div>
          <div className="truncate text-sm font-medium">{user.name}</div>
          <div className="truncate text-xs text-sidebar-foreground/65">
            {user.roleLabel}
            {user.agentCode ? ` · ${user.agentCode}` : ""}
          </div>
          <div className="truncate text-[11px] text-sidebar-foreground/50">{user.email}</div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] text-sidebar-foreground/60">สลับ Role ทดสอบด่วน</div>
          <div className="grid grid-cols-3 gap-1 rounded-md bg-sidebar-accent/70 p-1">
            {ROLE_SHORT.map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => void handleRoleSwitch(item.role)}
                className={`rounded px-1.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  user.role === item.role
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground/75 hover:text-sidebar-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            void navigate({ to: "/login" });
          }}
          className="flex w-full items-center gap-2 rounded-md py-1.5 text-xs text-sidebar-foreground/75 transition-colors hover:text-sidebar-foreground cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" /> ออกจากระบบ
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background md:flex-row">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-sidebar px-4 py-3 text-sidebar-foreground md:hidden">
        <Link to="/" className="flex items-center gap-2 whitespace-nowrap">
          <VibeDeskMark className="h-4 w-4" />
          <span className="text-sm font-semibold">VibeDesk Service</span>
        </Link>
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-sidebar-foreground hover:bg-sidebar-accent"
              aria-label="เปิดเมนู"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 border-sidebar-border bg-sidebar p-0">
            {sidebarBody}
          </SheetContent>
        </Sheet>
      </header>

      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 md:block">{sidebarBody}</aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{action}</div>}
    </div>
  );
}

export function Stars({ value }: { value: number }) {
  const filled = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className="text-primary" aria-hidden="true">
        {"★".repeat(filled)}
        <span className="text-muted-foreground/30">{"★".repeat(5 - filled)}</span>
      </span>
      <span className="font-mono text-sm tabular-nums">{value.toFixed(1)}</span>
    </span>
  );
}
