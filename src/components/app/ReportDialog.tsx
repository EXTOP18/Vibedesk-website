import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Flag } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { callService } from "@/services/callService";
import type { User } from "@/services/types";

interface ReportDialogProps {
  user: User;
  defaultCallId?: string;
  defaultAgentCode?: string;
  defaultAgentName?: string;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline" | "secondary";
}

const CATEGORIES = [
  "คุณภาพการให้บริการและน้ำเสียงพนักงาน",
  "ระยะเวลารอสายและการติดตามผล",
  "ข้อมูลที่ได้รับไม่ครบถ้วนหรือคลาดเคลื่อน",
  "ข้อร้องเรียนด้านมารยาทและการสื่อสาร",
  "ปัญหาทางเทคนิค / อื่น ๆ",
];

export function ReportDialog({
  user,
  defaultCallId = "",
  defaultAgentCode = "",
  defaultAgentName = "",
  triggerLabel = "ส่ง Report แจ้งปัญหา",
  triggerVariant = "outline",
}: ReportDialogProps) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [callId, setCallId] = useState(defaultCallId);
  const [agentCode, setAgentCode] = useState(defaultAgentCode);
  const [category, setCategory] = useState(CATEGORIES[0] ?? "ปัญหาทางเทคนิค / อื่น ๆ");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim()) {
      toast.error("กรุณาระบุรายละเอียดปัญหาที่ต้องการแจ้ง");
      return;
    }
    setBusy(true);
    try {
      await callService.submitReport({
        ...(callId.trim() ? { callId: callId.trim().toUpperCase() } : {}),
        reporterName: user.name,
        reporterRole: user.role,
        ...(agentCode.trim() ? { targetAgentCode: agentCode.trim().toUpperCase() } : {}),
        ...(defaultAgentName ? { targetAgentName: defaultAgentName } : {}),
        category,
        description: description.trim(),
      });
      await qc.invalidateQueries({ queryKey: ["reports"] });
      toast.success("ส่ง Report แจ้งปัญหาเรียบร้อยแล้ว");
      setDescription("");
      setOpen(false);
    } catch {
      toast.error("ไม่สามารถส่ง Report ได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant={triggerVariant}
          className={
            triggerVariant === "default"
              ? "bg-brand-gradient-hover text-white whitespace-nowrap shrink-0"
              : "whitespace-nowrap shrink-0"
          }
        >
          <Flag className="h-4 w-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>แจ้งปัญหา / ส่ง Report การให้บริการ</DialogTitle>
          <DialogDescription>
            ข้อมูลรายงานจะถูกส่งไปยังฝ่ายประกันคุณภาพบริการ (Evaluator / QA) เพื่อตรวจสอบ
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rpt-call">รหัสสายสนทนา (ถ้ามี)</Label>
              <Input
                id="rpt-call"
                placeholder="เช่น CALL-1001"
                className="font-mono"
                value={callId}
                onChange={(e) => setCallId(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rpt-agent">รหัสพนักงาน (ถ้ามี)</Label>
              <Input
                id="rpt-agent"
                placeholder="เช่น AG-101"
                className="font-mono"
                value={agentCode}
                onChange={(e) => setAgentCode(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>หมวดหมู่ปัญหา</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rpt-desc">รายละเอียดปัญหาหรือข้อเสนอแนะ</Label>
            <Textarea
              id="rpt-desc"
              rows={4}
              required
              placeholder="อธิบายเหตุการณ์ ช่วงเวลา หรือสิ่งที่ต้องการให้ทีมตรวจสอบ..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              ยกเลิก
            </Button>
            <Button type="submit" disabled={busy} className="bg-brand-gradient-hover text-white">
              {busy ? "กำลังส่ง..." : "ยืนยันส่ง Report"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
