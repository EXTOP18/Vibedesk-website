import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { authService } from "@/services/authService";
import type { User, UserRole } from "@/services/types";

interface AuthCtx {
  user: User | null;
  ready: boolean;
  setUser: (u: User | null) => void;
  switchRole: (role: UserRole) => Promise<User>;
  logout: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(authService.current());
    setReady(true);
  }, []);

  async function switchRole(role: UserRole) {
    const next = await authService.loginAsRole(role);
    setUser(next);
    return next;
  }

  return (
    <Ctx.Provider
      value={{
        user,
        ready,
        setUser,
        switchRole,
        logout: () => {
          authService.logout();
          setUser(null);
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
}
