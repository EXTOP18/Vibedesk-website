import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, AudioLines, BarChart3, ShieldCheck } from "lucide-react";
import heroWaveImg from "@/assets/images/vibedesk_hero_acoustic_1797151670588.jpg";
import { VibeDeskMark } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ยินดีต้อนรับสู่ VibeDesk Service" },
      {
        name: "description",
        content:
          "ยกระดับการประเมินคุณภาพงานบริการด้วย AI Deep Learning วิเคราะห์อารมณ์จากเสียงสนทนาทั้งฝั่งลูกค้าและพนักงาน",
      },
      { property: "og:title", content: "VibeDesk Service" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: WelcomePage,
});

const CAPABILITIES = [
  {
    num: "01",
    title: "วิเคราะห์อารมณ์ 5 ระดับแบบต่อเนื่อง",
    desc: "จำแนกอารมณ์โกรธ หงุดหงิด ปกติ มีความสุข และเศร้า พร้อมเส้นแนวโน้ม Valence แยกฝั่งลูกค้าและพนักงานตลอดสาย",
  },
  {
    num: "02",
    title: "ประเมินทักษะบริการ 3 มิติ เต็ม 10 คะแนน",
    desc: "วัดผลด้านความเอาใจใส่ (Empathy) ความกระตือรือร้น (Enthusiasm) และการแก้ไขปัญหา (Problem Solving) อย่างเป็นระบบ",
  },
  {
    num: "03",
    title: "เชื่อมโยง 3 บทบาทในเวิร์กโฟลว์เดียว",
    desc: "ลูกค้าติดตามคุณภาพและส่ง Report ได้ พนักงานรับ Feedback และพัฒนาตนเอง ผู้ประเมิน QA ให้คะแนนและส่งคำเตือนได้ทันที",
  },
];

const ROLES = [
  {
    title: "ลูกค้า (Customer)",
    summary:
      "ตรวจสอบภาพรวมมาตรฐานบริการ ค้นหาประวัติสายสนทนาของพนักงาน และส่ง Report แจ้งปัญหาได้อย่างโปร่งใส",
  },
  {
    title: "พนักงาน (Agent / Call Center)",
    summary: "อัปโหลดไฟล์เสียง ทบทวนผลวิเคราะห์อารมณ์สายของตนเอง และรับข้อความแจ้งเตือนคำแนะนำจากผู้ประเมิน",
  },
  {
    title: "ผู้ประเมิน (Evaluator / QA)",
    summary:
      "ตรวจสอบคลังสายทั้งหมด ให้คะแนน 3 ด้านเต็ม 10 พิมพ์คอมเมนต์ประเมิน และส่งข้อความเตือนไปยังพนักงานเจ้าของสาย",
  },
];

function WelcomePage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <VibeDeskMark className="h-4 w-4" />
            <span className="text-lg font-semibold tracking-tight text-foreground">
              VibeDesk Service
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <a
              href="#capabilities"
              className="transition-colors hover:text-foreground whitespace-nowrap shrink-0"
            >
              ความสามารถระบบ
            </a>
            <a
              href="#roles"
              className="transition-colors hover:text-foreground whitespace-nowrap shrink-0"
            >
              บทบาทผู้ใช้งาน
            </a>
            <Link
              to={user ? "/dashboard" : "/login"}
              className="transition-colors hover:text-foreground whitespace-nowrap shrink-0"
            >
              แดชบอร์ด
            </Link>
            <Link
              to="/login"
              className="transition-colors hover:text-foreground whitespace-nowrap shrink-0"
            >
              เข้าสู่ระบบ
            </Link>
          </nav>

          <div className="shrink-0">
            <Button
              asChild
              className="bg-brand-gradient-hover text-white whitespace-nowrap shrink-0"
            >
              <Link to={user ? "/dashboard" : "/login"}>
                {user ? "ไปยังแดชบอร์ด" : "เริ่มต้นใช้งาน (Get Started)"}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-12 lg:pb-24 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
          <div>
            <p className="text-sm font-medium text-primary">
              AI Voice Emotion &amp; Service Quality Intelligence
            </p>
            <h1
              className="mt-3 text-balance font-semibold tracking-tight text-foreground"
              style={{ fontSize: "clamp(2.25rem, 4vw, 3.35rem)", lineHeight: 1.15 }}
            >
              ยินดีต้อนรับสู่ <span className="text-brand-gradient">VibeDesk Service</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              ยกระดับการประเมินคุณภาพงานบริการด้วย AI Deep Learning
              วิเคราะห์อารมณ์จากเสียงสนทนาทั้งฝั่งลูกค้าและพนักงาน เพื่อวัดทักษะการรับมือ ความเอาใจใส่
              และสรุปผลเป็นคะแนนอย่างแม่นยำ
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button
                asChild
                size="lg"
                className="h-12 bg-brand-gradient-hover px-6 text-base text-white shadow-sm"
              >
                <Link to="/login">
                  เริ่มต้นใช้งาน (Get Started)
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              {user && (
                <Button asChild variant="outline" size="lg" className="h-12 px-6 text-base">
                  <Link to="/dashboard">เข้าสู่แดชบอร์ด ({user.name})</Link>
                </Button>
              )}
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t pt-6">
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                  5 ระดับ
                </div>
                <div className="mt-1 text-xs text-muted-foreground">จำแนกอารมณ์เสียงสนทนา</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                  3 มิติ / 10
                </div>
                <div className="mt-1 text-xs text-muted-foreground">คะแนนทักษะงานบริการ</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                  3 บทบาท
                </div>
                <div className="mt-1 text-xs text-muted-foreground">ลูกค้า · พนักงาน · ผู้ประเมิน</div>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-xl border bg-brand-gradient shadow-sm aspect-[16/10]">
            <img
              src={heroWaveImg}
              alt="ภาพคลื่นเสียงวิเคราะห์อารมณ์ของ VibeDesk Service"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Capabilities Section */}
      <section id="capabilities" className="border-t bg-card py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              วิเคราะห์น้ำเสียงเชิงลึก เปลี่ยนทุกสายสนทนาให้วัดผลได้จริง
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              โครงสร้างการประเมินที่ออกแบบมาเพื่อทีม Call Center และฝ่ายประกันคุณภาพบริการ
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {CAPABILITIES.map((item) => (
              <div key={item.num} className="rounded-xl border bg-background p-6">
                <div className="font-mono text-sm font-semibold text-primary">{item.num}.</div>
                <h3 className="mt-3 text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Role Section */}
      <section id="roles" className="border-t py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                สิทธิ์การใช้งานแยกตามบทบาทอย่างชัดเจน
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                สามารถทดสอบสลับบทบาทได้ทันทีในหน้าเข้าสู่ระบบ
              </p>
            </div>
            <Button asChild variant="outline" className="whitespace-nowrap shrink-0">
              <Link to="/login">ทดลองใช้งานทั้ง 3 บทบาท</Link>
            </Button>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {ROLES.map((role, idx) => {
              const Icon = idx === 0 ? ShieldCheck : idx === 1 ? AudioLines : BarChart3;
              return (
                <div key={role.title} className="rounded-xl border bg-card p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-foreground">{role.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {role.summary}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t bg-card py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-xs text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <span>VibeDesk Service</span>
            <span aria-hidden="true">·</span>
            <span className="font-normal text-muted-foreground">
              AI Voice Emotion &amp; Call Quality Platform
            </span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:text-foreground">
              เข้าสู่ระบบ
            </Link>
            <Link to="/register" className="hover:text-foreground">
              สมัครสมาชิก
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
