/**
 * VENDY360-DOC — Login
 * Arquivo: src/routes/login.tsx
 *
 * Tela de autenticação via Supabase (email/senha + Google OAuth). Redireciona para /app após sucesso.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useState, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/login")({
  component: Login,
  validateSearch: zodValidator(
    z.object({
      redirect: fallback(z.string(), "").default(""),
      mfa_required: fallback(z.string().optional(), undefined),
    }),
  ),
  head: () => ({
    meta: [
      { title: "Entrar — Vendy360" },
      {
        name: "description",
        content:
          "Acesse sua conta Vendy360 para gerenciar PDV, estoque, CRM e financeiro da sua loja de moda.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Entrar — Vendy360" },
      { property: "og:description", content: "Acesse sua conta Vendy360." },
    ],
  }),
});

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { redirect: redirectTo } = Route.useSearch();
  const isSafeRedirect = (p: string) => p.startsWith("/") && !p.startsWith("//");
  const goAfterAuth = () => {
    if (redirectTo && isSafeRedirect(redirectTo)) {
      window.location.href = redirectTo;
    } else {
      navigate({ to: "/app" });
    }
  };

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!email || !password) {
      toast.error("Por favor, preencha todos os campos.");
      return;
    }

    setLoading(true);
    try {
      // Login via gate server-side (rate limit fail-closed por IP+email)
      const res = await fetch("/api/public/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.session) {
        throw new Error(json?.error || "Erro ao realizar login.");
      }
      await supabase.auth.setSession({
        access_token: json.session.access_token,
        refresh_token: json.session.refresh_token,
      });

      toast.success("Login realizado com sucesso!");
      goAfterAuth();
    } catch (error: any) {
      console.error("Erro no login:", error);
      toast.error(error.message || "Erro ao realizar login.");
    } finally {
      setLoading(false);
    }
  };

  // Login com Google pelo OAuth nativo do Supabase (precisa do provider Google
  // habilitado em Authentication → Providers e da URL do site em URL Configuration).
  const handleGoogleLogin = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (error) throw error;
      // O navegador é redirecionado para o Google; o retorno é tratado pelo Supabase.
    } catch (error: any) {
      console.error("Erro Google login:", error);
      toast.error(error?.message || "Erro ao entrar com Google.");
    }
  };

  const inputCls =
    "h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#101828] outline-none placeholder:text-[#98A2B3] focus:border-[#1A56DB] focus:ring-4 focus:ring-[#1A56DB]/10";
  return (
    <div className="grid min-h-screen grid-cols-1 bg-white font-['Inter',sans-serif] md:grid-cols-[1fr_1fr]">
      <div className="hidden flex-col justify-between bg-[#0A1B40] p-12 text-white md:flex">
        <Logo height={110} variant="white" />
        <div>
          <h1 className="mb-3 text-[34px] font-semibold leading-tight tracking-tight">
            A loja inteira num só lugar.
          </h1>
          <p className="max-w-[420px] text-base leading-relaxed text-white/70">
            Vendas, estoque, clientes e financeiro conectados, para você decidir com os números do
            dia.
          </p>
        </div>
        <div className="text-xs text-white/60">© 2026 Vendy360</div>
      </div>

      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-[380px]">
          <div className="mb-8 flex justify-center md:hidden">
            <Logo height={110} variant="default" />
          </div>
          <h2 className="text-[28px] font-semibold leading-9 tracking-tight text-[#101828]">
            Entrar
          </h2>
          <p className="mb-6 text-sm text-[#475467]">Acesse com o e-mail da sua conta.</p>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[#344054]" htmlFor="email">
                E-mail
              </label>
              <input
                type="email"
                id="email"
                value={email}
                autoComplete="email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@loja.com.br"
                className={inputCls}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-medium text-[#344054]" htmlFor="password">
                  Senha
                </label>
                <Link
                  to="/esqueci-senha"
                  className="text-[13px] font-medium text-[#1A56DB] hover:underline"
                >
                  Esqueci a senha
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  value={password}
                  autoComplete="current-password"
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha"
                  className={inputCls + " pr-11"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#98A2B3] hover:text-[#475467]"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-[#344054]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[#D0D5DD] accent-[#1A56DB]"
              />
              Manter conectado neste aparelho
            </label>

            <button
              type="submit"
              disabled={loading}
              className="flex h-11 items-center justify-center rounded-lg bg-[#1A56DB] text-sm font-semibold text-white hover:bg-[#1A44B4] disabled:opacity-70"
            >
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                "Entrar"
              )}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-[#667085]">
            <span className="h-px flex-1 bg-[#E4E7EC]" />
            ou
            <span className="h-px flex-1 bg-[#E4E7EC]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="h-11 w-full rounded-lg border border-[#D0D5DD] bg-white text-sm font-semibold text-[#344054] hover:bg-[#F9FAFB]"
          >
            Continuar com Google
          </button>

          <p className="mt-5 text-center text-xs leading-relaxed text-[#667085]">
            Seus dados são protegidos conforme a LGPD.{" "}
            <Link to="/termos" className="text-[#1A56DB] hover:underline">
              Termos
            </Link>{" "}
            ·{" "}
            <Link to="/privacidade" className="text-[#1A56DB] hover:underline">
              Privacidade
            </Link>
          </p>
          <p className="mt-3 text-center text-[13px] text-[#667085]">
            Não tem conta?{" "}
            <Link to="/cadastro" className="font-semibold text-[#1A56DB] hover:underline">
              Criar conta
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
