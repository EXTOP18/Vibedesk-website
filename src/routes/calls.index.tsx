import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Search, X } from "lucide-react";
import { z } from "zod";
import { PageHeader, Stars } from "@/components/app/AppShell";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { callService } from "@/services/callService";

export const Route = createFileRoute("/calls/")({
  validateSearch: z.object({
    mode: z.string().optional(),
    q: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "คลังสายสนทนา · VibeDesk Service" },
      { name: "description", content: "ค้นหาและตรวจสอบสายสนทนาที่วิเคราะห์แล้ว" },
    ],
  }),
  component: Calls,
});

export const fmtDur = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Calls() {
  const { user } = useAuth();
  const { mode, q = "" } = Route.useSearch();
  const navigate = useNavigate();

  const { data = [], isLoading } = useQuery({
    queryKey: ["calls"],
    queryFn: callService.listCalls,
  });

  const rows = useMemo(() => {
    let list = data;
    if (user?.role === "agent") {
      list = list.filter(
        (c) => (user.agentCode && c.agentCode === user.agentCode) || c.agentName === user.name,
      );
    }
    if (mode) {
      list = list.filter((c) => c.mode === mode);
    }
    const term = q.trim().toLowerCase();
    if (term) {
      list = list.filter(
        (c) =>
          c.agentName.toLowerCase().includes(term) ||
          c.agentCode.toLowerCase().includes(term) ||
          c.title.toLowerCase().includes(term) ||
          c.id.toLowerCase().includes(term),
      );
    }
    return list;
  }, [data, user, mode, q]);

  const tabs = [
    [undefined, "ทั้งหมด"],
    ["stereo", "Stereo"],
    ["mono", "Mono"],
  ] as const;

  function setSearchParam(nextQ: string, nextMode = mode) {
    void navigate({
      to: "/calls",
      search: {
        ...(nextMode ? { mode: nextMode } : {}),
        ...(nextQ ? { q: nextQ } : {}),
      },
      replace: true,
    });
  }

  return (
    <>
      <PageHeader
        title="คลังสายสนทนา"
        subtitle={
          user?.role === "agent"
            ? `แสดงเฉพาะสายสนทนาของ ${user.name} (${user.agentCode ?? "Agent"}) · ${rows.length} สาย`
            : `พบ ${rows.length} สายสนทนา`
        }
      />

      {/* Search Bar & Mode Filter */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setSearchParam(e.target.value)}
            placeholder="ค้นหาด้วย ชื่อพนักงาน, รหัสพนักงาน (AG-101), หัวข้อสนทนา หรือรหัสสาย..."
            className="bg-card pl-9 pr-9"
          />
          {q && (
            <button
              type="button"
              onClick={() => setSearchParam("")}
              aria-label="ล้างคำค้นหา"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg border bg-card p-1 self-start">
          {tabs.map(([m, l]) => (
            <button
              key={l}
              type="button"
              onClick={() => setSearchParam(q, m)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === m
                  ? "bg-secondary text-secondary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Calls Data Table */}
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[740px] text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">รหัสสาย</th>
              <th className="px-4 py-3 font-medium">หัวข้อสนทนา</th>
              <th className="px-4 py-3 font-medium">พนักงาน (รหัส)</th>
              <th className="px-4 py-3 font-medium">โหมด</th>
              <th className="px-4 py-3 font-medium">ความยาว</th>
              <th className="px-4 py-3 font-medium">เฉลี่ย 3 ด้าน (/10)</th>
              <th className="px-4 py-3 font-medium">คะแนนรวม</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  กำลังโหลดข้อมูลสายสนทนา...
                </td>
              </tr>
            )}
            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  ไม่พบสายสนทนาที่ตรงกับเงื่อนไขการค้นหา
                </td>
              </tr>
            )}
            {rows.map((c) => {
              const avg10 = (c.scores.empathy + c.scores.enthusiasm + c.scores.problemSolving) / 3;
              return (
                <tr key={c.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-4 py-3 font-mono text-xs">
                    <Link
                      to="/calls/$callId"
                      params={{ callId: c.id }}
                      className="font-medium text-primary hover:underline"
                    >
                      {c.id}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to="/calls/$callId"
                      params={{ callId: c.id }}
                      className="font-medium text-foreground hover:text-primary"
                    >
                      {c.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <span>{c.agentName}</span>{" "}
                    <span className="font-mono text-xs text-muted-foreground/80">
                      ({c.agentCode})
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs uppercase text-muted-foreground">
                    {c.mode}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">{fmtDur(c.durationSec)}</td>
                  <td className="px-4 py-3 font-mono tabular-nums font-medium text-foreground">
                    {avg10.toFixed(1)} / 10
                  </td>
                  <td className="px-4 py-3">
                    <Stars value={c.hybridScore} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
