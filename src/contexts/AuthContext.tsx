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

/**
 * Sincroniza o access_token com um cookie httpOnly gerenciado pelo servidor
 * (POST/DELETE em /api/session). O cookie é usado pelo SSR guard em /app
 * (verifyServerSession) para validar a sessão antes de renderizar.
 *
 * Em vez de gravar via document.cookie (legível por qualquer script → XSS),
 * o token só circula até o endpoint e volta como Set-Cookie httpOnly+Secure.
 */
async function syncSessionCookie(session: Session | null) {
  if (typeof window === "undefined") return;
  try {
    if (session?.access_token) {
      await fetch("/api/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          access_token: session.access_token,
          expires_at: session.expires_at,
        }),
        credentials: "same-origin",
        keepalive: true,
      });
    } else {
      await fetch("/api/session", {
        method: "DELETE",
        credentials: "same-origin",
        keepalive: true,
      });
    }
  } catch {
    // Falha de rede aqui não bloqueia o app; o guard do cliente ainda vale.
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
        void syncSessionCookie(newSession);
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
        void syncSessionCookie(s);
      })
      .catch(() => {
        setSession(null);
        setUser(null);
        void syncSessionCookie(null);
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
