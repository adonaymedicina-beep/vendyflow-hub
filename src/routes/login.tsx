/**
 * VENDY360-DOC — Login
 * Arquivo: src/routes/login.tsx
 *
 * Tela de autenticação via Supabase (email/senha + Google OAuth). Redireciona para /app após sucesso.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useState, useEffect } from "react";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  Shield,
  LayoutDashboard,
  Monitor,
  Package,
  Users,
  Target,
  DollarSign,
  Bot,
  ArrowRight,
  Check,
} from "lucide-react";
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

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F0F4FF] relative overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Background Gradients */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 left-0 w-[80%] h-[60%] bg-[radial-gradient(ellipse_at_bottom_left,rgba(26,86,219,0.07),transparent_60%)]" />
        <div className="absolute top-0 right-0 w-[60%] h-[50%] bg-[radial-gradient(ellipse_at_top_right,rgba(26,86,219,0.06),transparent_55%)]" />
      </div>

      <div className="max-w-[1020px] w-full bg-white rounded-[28px] overflow-hidden shadow-[0_0_0_1px_rgba(26,86,219,0.08),0_24px_64px_rgba(0,0,0,0.10),0_4px_16px_rgba(0,0,0,0.05)] grid grid-cols-1 md:grid-cols-2 relative z-10">
        {/* LEFT PANEL */}
        <div className="hidden md:flex bg-[linear-gradient(160deg,#0D2563_0%,#1A3FA8_55%,#1746C0_100%)] px-10 py-11 flex-col justify-between relative overflow-hidden">
          {/* Grid Overlay */}
          <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:32px_32px]" />

          {/* Glows */}
          <div className="absolute -top-[120px] -left-[120px] w-[400px] h-[400px] bg-[radial-gradient(circle,rgba(255,255,255,0.12)_0%,transparent_65%)] pointer-events-none" />
          <div className="absolute -bottom-[80px] -right-[80px] w-[280px] h-[280px] bg-[radial-gradient(circle,rgba(93,202,165,0.15)_0%,transparent_65%)] pointer-events-none" />

          <div className="flex items-center gap-2.5 mb-13 relative z-10">
            <div className="rounded-xl px-0 py-2">
              <Logo height={108} variant="white" />
            </div>
          </div>

          <div className="mb-4.5 relative z-10">
            <h1 className="text-[36px] font-black text-white leading-[1.15] tracking-[-0.8px] mb-3.5">
              Gestão completa
              <br />
              para o seu{" "}
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#93C5FD] to-[#60A5FA]">
                negócio
              </span>
            </h1>
            <p className="text-[14px] text-white/55 leading-[1.65] max-w-[280px]">
              O sistema inteligente que conecta vendas, clientes, estoque e financeiro em um só
              lugar.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-auto relative z-10">
            <FeatureItem
              icon={<Monitor className="w-4 h-4 text-white/85" />}
              title="PDV Inteligente"
              desc="Vendas rápidas"
            />
            <FeatureItem
              icon={<Package className="w-4 h-4 text-white/85" />}
              title="Estoque"
              desc="Sempre atualizado"
            />
            <FeatureItem
              icon={<Users className="w-4 h-4 text-white/85" />}
              title="CRM de Clientes"
              desc="Relacionamento"
            />
            <FeatureItem
              icon={<Target className="w-4 h-4 text-white/85" />}
              title="Metas"
              desc="Acompanhe metas"
            />
            <FeatureItem
              icon={<DollarSign className="w-4 h-4 text-white/85" />}
              title="Financeiro"
              desc="Gestão completa"
            />
            <FeatureItem
              icon={<Bot className="w-4 h-4 text-white/85" />}
              title="Lu-Bot IA"
              desc="Assistente"
            />
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="p-12 flex flex-col justify-center bg-white">
          {/* Mobile Logo */}
          <div className="flex md:hidden items-center justify-center mb-8">
            <Logo height={108} variant="default" />
          </div>

          <div className="mb-7">
            <div className="w-11 h-11 bg-[#EBF5FF] rounded-xl flex items-center justify-center mb-4">
              <LayoutDashboard className="w-5.5 h-5.5 text-[#1A56DB]" />
            </div>
            <h2 className="text-[24px] font-extrabold text-[#0D1117] tracking-[-0.4px] mb-1.5">
              Bem-vindo de volta!
            </h2>
            <p className="text-[14px] text-[#94A3B8]">Faça login para acessar sua conta</p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-semibold text-[#0D1117]" htmlFor="email">
                E-mail
              </label>
              <div className="relative flex items-center group">
                <Mail className="absolute left-3.5 w-4 h-4 text-[#94A3B8] group-focus-within:text-[#1A56DB] transition-colors" />
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full h-12 pl-10.5 pr-4 border-[1.5px] border-[#E2E8F0] rounded-xl text-[14px] bg-[#FAFBFC] focus:bg-white focus:border-[#1A56DB] focus:shadow-[0_0_0_4px_rgba(26,86,219,0.08)] outline-none transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-semibold text-[#0D1117]" htmlFor="password">
                  Senha
                </label>
                <Link
                  to="/esqueci-senha"
                  className="text-[12px] font-semibold text-[#1A56DB] hover:underline"
                >
                  Esqueceu sua senha?
                </Link>
              </div>
              <div className="relative flex items-center group">
                <Lock className="absolute left-3.5 w-4 h-4 text-[#94A3B8] group-focus-within:text-[#1A56DB] transition-colors" />
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 pl-10.5 pr-11 border-[1.5px] border-[#E2E8F0] rounded-xl text-[14px] bg-[#FAFBFC] focus:bg-white focus:border-[#1A56DB] focus:shadow-[0_0_0_4px_rgba(26,86,219,0.08)] outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-[#94A3B8] hover:text-[#475569] p-1 rounded-md transition-colors"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer group w-fit">
              <div
                onClick={() => setRememberMe(!rememberMe)}
                className={`w-4.5 h-4.5 border-[1.5px] rounded-[5px] flex items-center justify-center transition-all ${rememberMe ? "bg-[#1A56DB] border-[#1A56DB]" : "bg-[#FAFBFC] border-[#E2E8F0] group-hover:border-[#CBD5E1]"}`}
              >
                {rememberMe && <Check className="w-3 h-3 text-white" />}
              </div>
              <span className="text-[13px] text-[#475569] font-medium">Lembrar de mim</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="h-12.5 bg-[linear-gradient(135deg,#1A56DB_0%,#1240B8_100%)] hover:translate-y-[-1px] active:translate-y-0 text-white rounded-xl text-[15px] font-bold shadow-[0_4px_20px_rgba(26,86,219,0.35)] hover:shadow-[0_8px_28px_rgba(26,86,219,0.4)] transition-all flex items-center justify-center relative overflow-hidden disabled:opacity-70"
            >
              {loading ? (
                <div className="w-4.5 h-4.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                "Entrar"
              )}
            </button>
          </form>

          <div className="flex items-start gap-2.75 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 mt-4.5">
            <div className="w-8 h-8 bg-[#EBF5FF] rounded-lg flex items-center justify-center shrink-0">
              <Shield className="w-3.75 h-3.75 text-[#1A56DB]" />
            </div>
            <div>
              <div className="text-[12px] font-bold text-[#0D1117] mb-0.5">
                Segurança e Privacidade
              </div>
              <p className="text-[11px] text-[#94A3B8] leading-[1.5]">
                Seus dados estão protegidos conforme a Lei Geral de Proteção de Dados (LGPD).
                Conexão criptografada com SSL.
              </p>
            </div>
          </div>

          <div className="text-center text-[13px] text-[#94A3B8] mt-4">
            Não tem uma conta?{" "}
            <Link to="/cadastro" className="text-[#1A56DB] font-bold hover:underline">
              Criar conta grátis
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureItem({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-center gap-2.5 bg-white/[0.06] border-[0.5px] border-white/10 rounded-xl px-3.5 py-[13px] hover:bg-white/10 transition-colors cursor-default">
      <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-white leading-tight">{title}</div>
        <div className="text-[11px] text-white/[0.38] leading-tight mt-0.5">{desc}</div>
      </div>
    </div>
  );
}

function StatItem({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex-1 p-3.5 text-center border-r border-white/8 last:border-r-0">
      <div className="text-[20px] font-black text-white tracking-[-0.5px] mb-0.5">{value}</div>
      <div className="text-[10px] text-white/45 font-medium uppercase tracking-wider">{label}</div>
    </div>
  );
}
