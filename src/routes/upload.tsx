import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Lock, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/app/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { callService } from "@/services/callService";
import { getApiConfig } from "@/services/config";

export const Route = createFileRoute("/upload")({
  head: () => ({
    meta: [
      { title: "อัปโหลดเสียง · VibeDesk Service" },
      { name: "description", content: "อัปโหลดไฟล์เสียงสนทนาเพื่อวิเคราะห์อารมณ์" },
    ],
  }),
  component: UploadPage,
});

const ACCEPT = [".wav", ".mp3", ".flac", ".m4a"];
const STAGE_LABEL: Record<string, string> = {
  queued: "รอคิว",
  resampling: "Resample 16kHz",
  diarization: "Diarization แยกผู้พูด",
  inference: "AI Emotion Deep Learning",
  scoring: "คำนวณคะแนน 3 มิติ",
  done: "วิเคราะห์เสร็จสิ้น",
  failed: "ล้มเหลว",
};

function UploadPage() {
  const { user } = useAuth();
  const [forceMono, setForceMono] = useState(false);
  const [jobs, setJobs] = useState<string[]>([]);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  if (user?.role === "customer") {
    return (
      <div className="max-w-xl rounded-xl border bg-card p-8 text-center">
        <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
        <h1 className="mt-3 text-lg font-semibold">เฉพาะพนักงานและผู้ประเมินเท่านั้น</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          บัญชีลูกค้าสามารถดูภาพรวม ค้นหาสายสนทนา และส่ง Report แจ้งปัญหาได้
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/dashboard">กลับสู่แดชบอร์ด</Link>
        </Button>
      </div>
    );
  }

  async function handle(files: FileList | null) {
    for (const f of Array.from(files ?? [])) {
      if (!ACCEPT.some((e) => f.name.toLowerCase().endsWith(e))) {
        toast.error(`${f.name}: รองรับเฉพาะ .wav .mp3 .flac .m4a`);
        continue;
      }
      const { jobId } = await callService.upload(
        f,
        forceMono,
        user?.role === "agent"
          ? { agentName: user.name, ...(user.agentCode ? { agentCode: user.agentCode } : {}) }
          : undefined,
      );
      setJobs((j) => [jobId, ...j]);
      toast.success(`อัปโหลด ${f.name} เข้าคิววิเคราะห์แล้ว`);
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="อัปโหลดไฟล์เสียงสนทนา"
        subtitle="รองรับ .wav .mp3 .flac .m4a เพื่อวิเคราะห์อารมณ์ 5 ระดับและให้คะแนนบริการ"
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void handle(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center rounded-xl border-2 border-dashed bg-card px-6 py-14 text-center transition-colors ${
          drag ? "border-primary bg-accent" : ""
        }`}
      >
        <UploadCloud className="mb-3 h-10 w-10 text-primary" />
        <p className="text-sm font-medium">ลากไฟล์เสียงมาวางที่นี่ หรือเลือกจากเครื่อง</p>
        <p className="mt-1 text-xs text-muted-foreground">
          ระบบจะแยกฝั่งพนักงานและลูกค้า พร้อมคำนวณคะแนน 3 มิติให้อัตโนมัติ
        </p>
        <Button
          className="mt-4 bg-brand-gradient-hover text-white"
          onClick={() => input.current?.click()}
        >
          เลือกไฟล์เสียง
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT.join(",")}
          className="hidden"
          onChange={(e) => void handle(e.target.files)}
        />
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-xl border bg-card px-5 py-4">
        <Switch id="mono" checked={forceMono} onCheckedChange={setForceMono} />
        <Label htmlFor="mono" className="cursor-pointer">
          Force-Mono{" "}
          <span className="font-normal text-muted-foreground">
            — บังคับใช้ Auto Role Assignment แม้ไฟล์เป็น Stereo
          </span>
        </Label>
      </div>

      <h2 className="mb-3 mt-8 text-sm font-semibold">คิวประมวลผล</h2>
      <div className="space-y-3">
        {jobs.map((id) => (
          <JobRow key={id} jobId={id} />
        ))}
        {!jobs.length && <p className="text-sm text-muted-foreground">ยังไม่มีไฟล์ในคิวประมวลผล</p>}
      </div>
    </div>
  );
}

function JobRow({ jobId }: { jobId: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => callService.getStatus(jobId),
    refetchInterval: (q) =>
      q.state.data?.status === "done" ? false : Math.min(1000, getApiConfig().pollIntervalMs),
  });

  useEffect(() => {
    if (data?.status === "done") {
      void qc.invalidateQueries({ queryKey: ["calls"] });
    }
  }, [data?.status, qc]);

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
        <span className="truncate font-medium">
          {data?.fileName ?? jobId}{" "}
          <span className="font-mono text-xs text-muted-foreground">{jobId}</span>
        </span>
        <span className={data?.status === "done" ? "text-primary font-medium" : "text-customer"}>
          {STAGE_LABEL[data?.status ?? "queued"]}
        </span>
      </div>
      <Progress value={data?.progress ?? 0} />
      {data?.status === "done" && (
        <Link
          to="/calls/$callId"
          params={{ callId: data.callId }}
          className="mt-2.5 inline-block text-xs font-medium text-primary hover:underline"
        >
          ดูผลการวิเคราะห์ ({data.callId}) →
        </Link>
      )}
    </div>
  );
}
