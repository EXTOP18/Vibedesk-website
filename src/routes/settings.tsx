import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/app/AppShell";
import { defaultConfig, getApiConfig, saveApiConfig, type ApiConfig } from "@/services/config";
import { pingApi } from "@/services/http";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "ตั้งค่า API · VibeDesk Service" },
      { name: "description", content: "ตั้งค่า Endpoint ของโมเดลวิเคราะห์เสียง VibeDesk Service" },
    ],
  }),
  component: Settings,
});

const endpoints = [
  ["POST", "/api/calls/upload"],
  ["GET", "/api/calls/{call_id}/status"],
  ["GET", "/api/calls/{call_id}/analysis"],
  ["GET", "/api/calls/{call_id}/audio"],
  ["POST", "/api/calls/{call_id}/evaluation"],
  ["POST", "/api/calls/{call_id}/swap-roles"],
];

function Settings() {
  const [cfg, setCfg] = useState<ApiConfig>(defaultConfig);
  const [test, setTest] = useState<string>("");
  useEffect(() => setCfg(getApiConfig()), []);

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="ตั้งค่า API โมเดลวิเคราะห์เสียง"
        subtitle="เชื่อมต่อ Backend AI Deep Learning ของ VibeDesk Service — เว้นว่างเพื่อใช้โหมดข้อมูลจำลอง (Mock Data)"
      />
      <form
        className="space-y-4 rounded-xl border bg-card p-6"
        onSubmit={(e) => {
          e.preventDefault();
          saveApiConfig(cfg);
          toast.success("บันทึกการตั้งค่าเรียบร้อยแล้ว");
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="url">API Endpoint URL</Label>
          <Input
            id="url"
            placeholder="http://localhost:8000"
            className="font-mono"
            value={cfg.baseUrl}
            onChange={(e) => setCfg({ ...cfg, baseUrl: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="key">API Key (ถ้ามี)</Label>
          <Input
            id="key"
            type="password"
            className="font-mono"
            value={cfg.apiKey}
            onChange={(e) => setCfg({ ...cfg, apiKey: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="poll">ช่วงเวลา Polling (ms)</Label>
          <Input
            id="poll"
            type="number"
            min={500}
            className="font-mono"
            value={cfg.pollIntervalMs}
            onChange={(e) => setCfg({ ...cfg, pollIntervalMs: Number(e.target.value) || 2000 })}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <Button type="submit" className="bg-brand-gradient-hover text-white">
            บันทึกการตั้งค่า
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!cfg.baseUrl}
            onClick={async () => {
              setTest("กำลังทดสอบการเชื่อมต่อ...");
              const r = await pingApi(cfg.baseUrl);
              setTest(`${r.ok ? "✓ เชื่อมต่อได้" : "✕ เชื่อมต่อไม่ได้"} · ${r.message} · ${r.ms}ms`);
            }}
          >
            ทดสอบการเชื่อมต่อ
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              saveApiConfig(defaultConfig);
              setCfg(defaultConfig);
              toast("สลับกลับไปใช้ Mock Data แล้ว");
            }}
          >
            ใช้ Mock Data
          </Button>
        </div>
        {test && <p className="font-mono text-xs text-muted-foreground">{test}</p>}
      </form>

      <div className="mt-6 rounded-xl border bg-card p-6">
        <h2 className="mb-3 text-sm font-semibold">API Contract ที่ VibeDesk Service รองรับ</h2>
        <ul className="space-y-2 font-mono text-xs">
          {endpoints.map(([m, p]) => (
            <li key={p} className="flex gap-3">
              <span
                className={`w-12 font-semibold ${m === "POST" ? "text-customer" : "text-agent"}`}
              >
                {m}
              </span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
