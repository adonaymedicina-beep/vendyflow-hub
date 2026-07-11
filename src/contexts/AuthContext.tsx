/**
 * VENDY360-DOC — Auth Context
 * Arquivo: src/contexts/AuthContext.tsx
 *
 * Provider de autenticação Supabase: sessão, login, logout, eventos.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { SESSION_COOKIE_NAME } from "@/lib/auth-ssr.functions";

/**
 * Espelha o access_token da sessão Supabase em um cookie same-site.
 * Necessário para que o beforeLoad rodando no servidor (SSR) consiga verificar
 * a sessão em /app antes de renderizar o shell autenticado. Não é httpOnly
 * porque o próprio cliente precisa escrevê-lo — o cookie carrega apenas o
 * access_token curto (já expirável), e o servidor revalida via Supabase Auth.
 */
function syncSessionCookie(session: Session | null) {
  if (typeof document === "undefined") return;
  const isHttps = typeof window !== "undefined" && window.location.protocol === "https:";
  const secure = isHttps ? "; Secure" : "";
  if (session?.access_token) {
    const expMs = (session.expires_at ?? 0) * 1000;
    const maxAge = Math.max(0, Math.floor((expMs - Date.now()) / 1000));
    document.cookie = `${SESSION_COOKIE_NAME}=${session.access_token}; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`;
  } else {
    document.cookie = `${SESSION_COOKIE_NAME}=; Path=/; SameSite=Lax; Max-Age=0${secure}`;
  }
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listener FIRST — never async work inside
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user ?? null);
        syncSessionCookie(newSession);
      },
    );

    // THEN check existing session. Be defensive because auth can briefly return
    // an empty/undefined result during startup or storage recovery.
    supabase.auth
      .getSession()
      .then((result) => {
        const s = result?.data?.session ?? null;
        setSession(s);
        setUser(s?.user ?? null);
        syncSessionCookie(s);
      })
      .catch(() => {
        setSession(null);
        setUser(null);
        syncSessionCookie(null);
      })
      .finally(() => setLoading(false));

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
