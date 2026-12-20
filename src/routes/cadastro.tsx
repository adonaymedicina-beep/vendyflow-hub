/**
 * VENDY360-DOC — Cadastro de nova conta
 * Arquivo: src/routes/cadastro.tsx
 *
 * Cria usuário no Auth, provisiona loja em trial ou bloqueada para pagamento e redireciona conforme a contratação.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
// Rate limit é aplicado no server (/api/public/auth/signup) — fail-closed.
import { traduzirErro } from "@/lib/erros-pt";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/cadastro")({
  component: Cadastro,
  head: () => ({
    meta: [
      { title: "Criar conta — Vendy360" },
      {
        name: "description",
        content:
          "Crie sua conta Vendy360 e teste 7 dias grátis. Sistema completo de PDV, estoque, CRM e financeiro para lojas de moda.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Criar conta — Vendy360" },
      { property: "og:description", content: "Crie sua conta Vendy360 e teste 7 dias grátis." },
      { property: "og:type", content: "website" },
    ],
  }),
});

const inputCls =
  "h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-[15px] text-[#101828] outline-none placeholder:text-[#98A2B3] focus:border-[#1A56DB] focus:ring-4 focus:ring-[#1A56DB]/10";

function Cadastro() {
  const navigate = useNavigate();
  useEffect(() => {
    localStorage.removeItem("onboarding_completed");
  }, []);

  const [loading, setLoading] = useState(false);
  const [confirmarEmail, setConfirmarEmail] = useState(false);
  const [aceite, setAceite] = useState(false);
  const [f, setF] = useState({ nome: "", loja: "", email: "", senha: "" });
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  const criar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.nome.trim() || !f.loja.trim() || !f.email.includes("@")) {
      toast.error("Preencha seu nome, o nome da loja e um e-mail válido.");
      return;
    }
    if (f.senha.length < 8) {
      toast.error("A senha precisa ter no mínimo 8 caracteres.");
      return;
    }
    if (!aceite) {
      toast.error("Para criar a conta, aceite os termos de uso e a política de privacidade.");
      return;
    }

    setLoading(true);
    try {
      // 1. Signup via gate server-side (rate limit fail-closed por IP+email)
      const gateRes = await fetch("/api/public/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: f.email.trim(),
          password: f.senha,
          options: {
            emailRedirectTo: `${window.location.origin}/app/primeiros-passos`,
            data: {
              full_name: f.nome.trim(),
              store_name: f.loja.trim(),
              signup_mode: "trial",
              selected_plan: "profissional",
              segments: ["moda"],
            },
          },
        }),
      });
      const gateJson = await gateRes.json().catch(() => ({}));
      if (!gateRes.ok) {
        if (gateRes.status === 429) {
          toast.error(gateJson?.error || "Muitas tentativas de cadastro. Aguarde uma hora.");
          setLoading(false);
          return;
        }
        throw new Error(gateJson?.error || "Falha ao criar conta.");
      }
      const signUpData: { user: any; session: any } = gateJson;
      if (!signUpData.user) throw new Error("Falha ao criar conta.");

      // 2. Hidrata a sessão local (se veio) ou tenta login normal
      if (signUpData.session) {
        await supabase.auth.setSession({
          access_token: signUpData.session.access_token,
          refresh_token: signUpData.session.refresh_token,
        });
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: f.email.trim(),
          password: f.senha,
        });
        if (signInError) {
          toast.success("Cadastro realizado! Confirme seu e-mail para entrar.");
          setLoading(false);
          setConfirmarEmail(true);
          return;
        }
      }

      // 3. Criar tenant + vínculo via RPC SECURITY DEFINER (cidade, CNPJ e telefone
      //    ficam para o passo "Dados da loja" do primeiro uso)
      const { error: rpcError } = await supabase.rpc("create_tenant_for_signup", {
        _store_name: f.loja.trim(),
        _document: "",
        _plan: "profissional",
        _segments: ["moda"],
        _address: { start_trial: true },
        _email: f.email.trim(),
      });
      if (rpcError) throw rpcError;

      // 4. E-mail de boas-vindas (trial de 7 dias)
      supabase.functions
        .invoke("welcome-email", {
          body: {
            email: f.email.trim(),
            name: f.loja.trim(),
            planName: "Profissional",
            startDate: new Date().toLocaleDateString("pt-BR"),
            endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString("pt-BR"),
            accessLink: window.location.origin,
            supportInfo: "suporte@vendy360.com.br",
          },
        })
        .catch((err) => console.error("welcome-email:", err));

      setLoading(false);
      toast.success("Cadastro realizado!");
      navigate({ to: "/app/primeiros-passos" as never });
    } catch (error) {
      console.error(error);
      toast.error(traduzirErro(error));
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9] p-6 font-['Inter',sans-serif]">
      <div className="w-full max-w-[506px] rounded-xl border border-[#E4E7EC] bg-white p-8">
        <Link to="/" className="mb-4 inline-block">
          <Logo height={64} variant="default" />
        </Link>
        {confirmarEmail ? (
          <>
            <h1 className="text-[22px] font-semibold text-[#101828]">Confirme seu e-mail</h1>
            <p className="mt-1 text-sm text-[#475467]">
              Enviamos um link para {f.email}. Depois de confirmar, é só entrar.
            </p>
            <Link
              to="/login"
              className="mt-5 flex h-10 items-center justify-center rounded-lg bg-[#1A56DB] text-sm font-semibold text-white"
            >
              Ir para o login
            </Link>
          </>
        ) : (
          <form onSubmit={criar} className="space-y-3.5">
            <div>
              <h1 className="text-[22px] font-semibold leading-7 text-[#101828]">
                Crie a conta da sua loja
              </h1>
              <p className="text-[15px] text-[#475467]">
                Leva uns 5 minutos. Você pode mudar tudo depois.
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#344054]">Seu nome</label>
              <input
                className={inputCls}
                value={f.nome}
                onChange={(e) => set("nome", e.target.value)}
                autoComplete="name"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#344054]">Nome da loja</label>
              <input
                className={inputCls}
                value={f.loja}
                onChange={(e) => set("loja", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#344054]">E-mail</label>
              <input
                type="email"
                className={inputCls}
                placeholder="voce@suaLoja.com.br"
                value={f.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#344054]">Senha</label>
              <input
                type="password"
                className={inputCls}
                value={f.senha}
                onChange={(e) => set("senha", e.target.value)}
                autoComplete="new-password"
              />
              <p className="text-xs text-[#667085]">Mínimo de 8 caracteres</p>
            </div>
            <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-[#475467]">
              <input
                type="checkbox"
                checked={aceite}
                onChange={(e) => setAceite(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#D0D5DD] accent-[#1A56DB]"
              />
              <span>
                Li e aceito os{" "}
                <Link to="/termos" className="text-[#1A56DB] hover:underline">
                  termos de uso
                </Link>{" "}
                e a{" "}
                <Link to="/privacidade" className="text-[#1A56DB] hover:underline">
                  política de privacidade
                </Link>
                .
              </span>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="flex h-10 w-full items-center justify-center rounded-lg bg-[#1A56DB] text-sm font-semibold text-white hover:bg-[#1A44B4] disabled:opacity-70"
            >
              {loading ? "Criando…" : "Criar conta"}
            </button>
            <p className="pt-1 text-center text-[15px] text-[#475467]">
              Já tem conta?{" "}
              <Link to="/login" className="font-semibold text-[#1A56DB] hover:underline">
                Entrar
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
