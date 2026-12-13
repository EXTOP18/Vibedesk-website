// Mock auth service with 3 roles: Customer, Agent, Evaluator.
import type { User, UserRole } from "./types";

const USERS_KEY = "vibedesk.users";
const SESSION_KEY = "vibedesk.session";

type StoredUser = User & { password: string };

export const ROLE_LABELS: Record<UserRole, string> = {
  customer: "ลูกค้า (Customer)",
  agent: "พนักงาน (Agent)",
  evaluator: "ผู้ประเมิน (Evaluator / QA)",
};

export const DEMO_ACCOUNTS: StoredUser[] = [
  {
    id: "demo-customer",
    name: "ลลิตา สุขสวัสดิ์",
    email: "customer@vibedesk.co",
    password: "password123",
    role: "customer",
    roleLabel: ROLE_LABELS.customer,
    userCode: "CUS-204",
    joinedAt: "2025-11-18T09:00:00.000Z",
    organization: "ลูกค้าองค์กร (Enterprise Client)",
  },
  {
    id: "demo-agent",
    name: "สมชาย ใจดี",
    email: "agent@vibedesk.co",
    password: "password123",
    role: "agent",
    roleLabel: ROLE_LABELS.agent,
    userCode: "AG-101",
    agentCode: "AG-101",
    joinedAt: "2025-06-02T08:30:00.000Z",
    organization: "ทีมบริการลูกค้า Core Support",
  },
  {
    id: "demo-evaluator",
    name: "ดร.วิมลรัตน์ กาญจนานนท์",
    email: "qa@vibedesk.co",
    password: "password123",
    role: "evaluator",
    roleLabel: ROLE_LABELS.evaluator,
    userCode: "QA-008",
    joinedAt: "2024-09-10T08:00:00.000Z",
    organization: "ฝ่ายประกันคุณภาพบริการ (QA)",
  },
];

function readUsers(): StoredUser[] {
  if (typeof window === "undefined") return DEMO_ACCOUNTS;
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    if (!raw) {
      window.localStorage.setItem(USERS_KEY, JSON.stringify(DEMO_ACCOUNTS));
      return DEMO_ACCOUNTS;
    }
    const parsed = JSON.parse(raw) as StoredUser[];
    const merged = [...DEMO_ACCOUNTS];
    for (const u of parsed) {
      if (!merged.some((d) => d.id === u.id || d.email === u.email)) {
        merged.push(u);
      } else {
        const idx = merged.findIndex((d) => d.id === u.id);
        if (idx >= 0) merged[idx] = u;
      }
    }
    return merged;
  } catch {
    return DEMO_ACCOUNTS;
  }
}

function writeUsers(users: StoredUser[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

const strip = ({ password: _p, ...u }: StoredUser): User => u;

export const authService = {
  current(): User | null {
    if (typeof window === "undefined") return null;
    const id = window.localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const u = readUsers().find((x) => x.id === id);
    return u ? strip(u) : null;
  },

  async loginAsRole(role: UserRole): Promise<User> {
    const users = readUsers();
    const demo = users.find((u) => u.role === role) ?? DEMO_ACCOUNTS.find((u) => u.role === role);
    if (!demo) throw new Error("ไม่พบบัญชีทดสอบสำหรับบทบาทนี้");
    writeUsers(users);
    if (typeof window !== "undefined") window.localStorage.setItem(SESSION_KEY, demo.id);
    return strip(demo);
  },

  async register(input: {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
  }): Promise<User> {
    const users = readUsers();
    const email = input.email.trim().toLowerCase();
    if (users.some((u) => u.email === email)) throw new Error("อีเมลนี้ถูกใช้แล้ว");
    const role: UserRole = input.role ?? "evaluator";
    const nextAgentNum = 106 + users.filter((u) => u.role === "agent").length;
    const generatedCode =
      role === "agent"
        ? `AG-${nextAgentNum}`
        : role === "evaluator"
          ? `QA-${String(10 + users.length).padStart(3, "0")}`
          : `CUS-${String(210 + users.length)}`;
    const u: StoredUser = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email,
      password: input.password,
      role,
      roleLabel: ROLE_LABELS[role],
      userCode: generatedCode,
      ...(role === "agent" ? { agentCode: generatedCode } : {}),
      joinedAt: new Date().toISOString(),
      organization: role === "customer" ? "ลูกค้าทั่วไป" : "VibeDesk Operations",
    };
    writeUsers([...users, u]);
    if (typeof window !== "undefined") window.localStorage.setItem(SESSION_KEY, u.id);
    return strip(u);
  },

  async login(email: string, password: string): Promise<User> {
    const u = readUsers().find(
      (x) => x.email === email.trim().toLowerCase() && x.password === password,
    );
    if (!u) throw new Error("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
    if (typeof window !== "undefined") window.localStorage.setItem(SESSION_KEY, u.id);
    return strip(u);
  },

  logout() {
    if (typeof window !== "undefined") window.localStorage.removeItem(SESSION_KEY);
  },

  async updateProfile(
    id: string,
    patch: Partial<Pick<User, "name" | "organization">>,
  ): Promise<User> {
    const users = readUsers();
    const i = users.findIndex((u) => u.id === id);
    const cur = users[i];
    if (!cur) throw new Error("ไม่พบผู้ใช้");
    const next = { ...cur, ...patch };
    users[i] = next;
    writeUsers(users);
    return strip(next);
  },

  async changePassword(id: string, currentPassword: string, newPassword: string): Promise<void> {
    const users = readUsers();
    const i = users.findIndex((u) => u.id === id);
    const cur = users[i];
    if (!cur) throw new Error("ไม่พบผู้ใช้");
    if (cur.password !== currentPassword) {
      throw new Error("รหัสผ่านปัจจุบันไม่ถูกต้อง");
    }
    if (newPassword.length < 6) {
      throw new Error("รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร");
    }
    users[i] = { ...cur, password: newPassword };
    writeUsers(users);
  },
};
