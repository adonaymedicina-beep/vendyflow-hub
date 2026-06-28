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
import { useState, useEffect } from "react";
import { IconEye, IconEyeOff, IconMail, IconLock, IconShield, IconLayoutDashboard, IconPackage, IconUsers, IconClock, IconCurrencyDollar, IconRobot, IconArrowRight, IconCheck } from "@tabler/icons-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/login")({
  component: Login,
  head: () => ({
    meta: [
      { title: "Entrar — Vendy360" },
      { name: "description", content: "Acesse sua conta Vendy360 para gerenciar PDV, estoque, CRM e financeiro da sua loja de moda." },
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

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!email || !password) {
      toast.error("Por favor, preencha todos os campos.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      toast.success("Login realizado com sucesso!");
      navigate({ to: "/app" });
    } catch (error: any) {
      console.error("Erro no login:", error);
      toast.error(error.message || "Erro ao realizar login.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/app`,
        }
      });
      if (error) throw error;
    } catch (error: any) {
      toast.error("Erro ao entrar com Google.");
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
        <div className="hidden md:flex bg-[linear-gradient(150deg,#0D2563_0%,#1A3FA8_50%,#1746C0_100%)] p-12 flex-col relative overflow-hidden">
          {/* Decorative Orbs */}
          <div className="absolute -top-20 -right-20 w-[340px] h-[340px] rounded-full bg-[radial-gradient(circle,rgba(96,165,250,0.18),transparent_70%)] pointer-events-none" />
          <div className="absolute -bottom-15 -left-10 w-[260px] h-[260px] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.14),transparent_70%)] pointer-events-none" />
          
          {/* Grid Lines */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] bg-[size:40px_40px]" />

          <div className="flex items-center gap-2.5 mb-13 relative z-10">
            <div className="rounded-xl px-0 py-2">
              <Logo height={108} variant="white" />
            </div>
          </div>

          <div className="mb-4.5 relative z-10">
            <h1 className="text-[36px] font-semibold text-white leading-[1.15] tracking-[-0.8px] mb-3.5">
              Gestão completa<br />
              para o seu <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#93C5FD] to-[#60A5FA]">negócio</span>
            </h1>
            <p className="text-[14px] text-white/55 leading-[1.65] max-w-[280px]">
              O sistema inteligente que conecta vendas, clientes, estoque e financeiro em um só lugar.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 mt-auto relative z-10">
            <div className="grid grid-cols-2 gap-2.5">
              <FeatureItem icon={<IconPackage className="w-[15px] h-[15px] text-[#93C5FD]" />} title="PDV Inteligente" desc="Vendas rápidas" />
              <FeatureItem icon={<IconLayoutDashboard className="w-[15px] h-[15px] text-[#93C5FD]" />} title="Estoque" desc="Sempre atualizado" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <FeatureItem icon={<IconUsers className="w-[15px] h-[15px] text-[#93C5FD]" />} title="CRM de Clientes" desc="Relacionamento" />
              <FeatureItem icon={<IconClock className="w-[15px] h-[15px] text-[#93C5FD]" />} title="Metas" desc="Acompanhe metas" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <FeatureItem icon={<IconCurrencyDollar className="w-[15px] h-[15px] text-[#93C5FD]" />} title="Financeiro" desc="Gestão completa" />
              <FeatureItem icon={<IconRobot className="w-[15px] h-[15px] text-[#93C5FD]" />} title="Lu-IconRobot IA" desc="Assistente" />
            </div>
          </div>

          <div className="flex mt-5 relative z-10 border border-white/10 rounded-3.5 overflow-hidden backdrop-blur-md">
            <StatItem value="60+" label="Lojistas ativos" />
            <StatItem value="99,9%" label="Disponibilidade" />
            <StatItem value="100" label="NPS Score" />
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="p-12 flex flex-col justify-center bg-white">
          {/* Mobile Logo */}
          <div className="flex md:hidden items-center gap-2 mb-8">
            <Logo height={108} variant="default" />
          </div>

          <div className="mb-7">
            <div className="w-11 h-11 bg-[#EBF5FF] rounded-xl flex items-center justify-center mb-4">
              <IconLayoutDashboard className="w-5.5 h-5.5 text-[#1A56DB]" />
            </div>
            <h2 className="text-[24px] font-extrabold text-[#0D1117] tracking-[-0.4px] mb-1.5">Bem-vindo de volta!</h2>
            <p className="text-[14px] text-[#94A3B8]">Faça login para acessar sua conta</p>
          </div>

          {/* Google Button */}
          <button 
            onClick={handleGoogleLogin}
            className="flex items-center justify-center gap-2.5 w-full py-3.25 bg-[#0D1117] hover:bg-[#1a1f26] active:scale-[0.99] text-white rounded-xl text-[14px] font-semibold transition-all mb-5 relative overflow-hidden group"
          >
            <div className="w-5 h-5 bg-white rounded-[4px] flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
            </div>
            Continuar com Google
          </button>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-[1px] bg-[#E2E8F0]" />
            <span className="text-[12px] text-[#94A3B8] font-medium">ou entre com e-mail</span>
            <div className="flex-1 h-[1px] bg-[#E2E8F0]" />
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-semibold text-[#0D1117]" htmlFor="email">E-mail</label>
              <div className="relative flex items-center group">
                <IconMail className="absolute left-3.5  text-[#94A3B8] group-focus-within:text-[#1A56DB] transition-colors" size={16} />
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
                <label className="text-[13px] font-semibold text-[#0D1117]" htmlFor="password">Senha</label>
                <IconLink to="/" className="text-[12px] font-semibold text-[#1A56DB] hover:underline">Esqueceu sua senha?</IconLink>
              </div>
              <div className="relative flex items-center group">
                <IconLock className="absolute left-3.5  text-[#94A3B8] group-focus-within:text-[#1A56DB] transition-colors" size={16} />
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
                >
                  {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer group w-fit">
              <div 
                onClick={() => setRememberMe(!rememberMe)}
                className={`w-4.5 h-4.5 border-[1.5px] rounded-[5px] flex items-center justify-center transition-all ${rememberMe ? 'bg-[#1A56DB] border-[#1A56DB]' : 'bg-[#FAFBFC] border-[#E2E8F0] group-hover:border-[#CBD5E1]'}`}
              >
                {rememberMe && <IconCheck className="text-white" size={12} />}
              </div>
              <span className="text-[13px] text-[#475569] font-medium">Lembrar de mim</span>
            </label>

            <button 
              type="submit"
              disabled={loading}
              className="h-12.5 bg-[linear-gradient(135deg,#1A56DB_0%,#1240B8_100%)] hover:translate-y-[-1px] active:translate-y-0 text-white rounded-xl text-[15px] font-semibold shadow-[0_4px_20px_rgba(26,86,219,0.35)] hover:shadow-[0_8px_28px_rgba(26,86,219,0.4)] transition-all flex items-center justify-center relative overflow-hidden disabled:opacity-70"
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
              <IconShield className="w-3.75 h-3.75 text-[#1A56DB]" />
            </div>
            <div>
              <div className="text-[12px] font-semibold text-[#0D1117] mb-0.5">Segurança e Privacidade</div>
              <p className="text-xs text-[#94A3B8] leading-[1.5]">
                Seus dados estão protegidos conforme a Lei Geral de Proteção de Dados (LGPD). Conexão criptografada com SSL.
              </p>
            </div>
          </div>

          <div className="text-center text-[13px] text-[#94A3B8] mt-4">
            Não tem uma conta? <IconLink to="/cadastro" className="text-[#1A56DB] font-semibold hover:underline">Criar conta grátis</IconLink>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureItem({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-2.5 bg-white/6 border border-white/9 rounded-xl p-3 backdrop-blur-[4px] hover:bg-white/10 transition-colors cursor-default">
      <div className="w-8 h-8 rounded-lg bg-[#60A5FA]/20 border border-[#60A5FA]/25 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <div className="text-[12px] font-semibold text-white mb-0.5">{title}</div>
        <div className="text-[10.5px] text-white/45 leading-[1.4]">{desc}</div>
      </div>
    </div>
  );
}

function StatItem({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex-1 p-3.5 text-center border-r border-white/8 last:border-r-0">
      <div className="text-[20px] font-semibold text-white tracking-[-0.5px] mb-0.5">{value}</div>
      <div className="text-xs text-white/45 font-medium uppercase tracking-wider">{label}</div>
    </div>
  );
}
