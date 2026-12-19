/**
 * VENDY360-DOC — Cadastro de nova conta
 * Arquivo: src/routes/cadastro.tsx
 *
 * Cria usuário no Auth, provisiona loja em trial ou bloqueada para pagamento e redireciona conforme a contratação.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
// navigate is used after signup to send the user to /checkout
import { useState, useEffect } from "react";
import { ArrowRight, Check, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
// Rate limit é aplicado no server (/api/public/auth/signup) — fail-closed.
import { traduzirErro } from "@/lib/erros-pt";
import { Logo } from "@/components/Logo";
import {
  IconDeviceDesktop,
  IconPackage,
  IconUsers,
  IconTarget,
  IconCurrencyDollar,
  IconRobot,
} from "@tabler/icons-react";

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

const CSS = `
.reg-page{
  --pink:#1A56DB;
  --pink2:#0EA5E9;
  --pink-bg:#EFF6FF;
  --navy:#0D1B3E;
  --text:#101828;
  --muted:#667085;
  --border:#E4E7EC;
  --white:#fff;
  --success:#16A34A;
  --success-bg:#F0FFF4;
  --error:#DC2626;
  --r-sm:8px;
  --r-md:12px;
  --r-lg:20px;
  --r-xl:28px;
}
.reg-page .btn-next{
  width:100%;
  padding:15px;
  background:var(--pink);
  color:#fff;
  border:none;
  border-radius:var(--r-sm);
  font-size:15px;font-weight:700;
  cursor:pointer;
  display:flex;align-items:center;justify-content:center;gap:8px;
  transition:all .2s;
  box-shadow:0 4px 20px rgba(26,86,219,.3);
  margin-top:8px;
}
.reg-page .btn-next:hover{background:#1e429f;transform:translateY(-1px);box-shadow:0 8px 28px rgba(26,86,219,.4)}
.reg-page .seg-card{
  border:1.5px solid var(--border);
  border-radius:var(--r-md);
  padding:16px 12px;
  text-align:center;
  cursor:pointer;
  transition:all .2s;
  background:#fff;
}
.reg-page .seg-card:hover{border-color:var(--pink2);background:var(--pink-bg)}
.reg-page .seg-card.selected{
  border-color:var(--pink);
  background:var(--pink-bg);
  box-shadow:0 0 0 3px rgba(26,86,219,.12);
}
.reg-page .plan-opt{
  display:flex;align-items:center;gap:16px;
  padding:18px 20px;
  border:1.5px solid var(--border);
  border-radius:var(--r-md);
  cursor:pointer;
  transition:all .2s;
  background:#fff;
  position:relative;
}
.reg-page .plan-opt.selected{
  border-color:var(--pink);
  background:var(--pink-bg);
}
`;

function Cadastro() {
  const navigate = useNavigate();
  useEffect(() => {
    localStorage.removeItem("onboarding_completed");
  }, []);

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedSegs, setSelectedSegs] = useState<string[]>(["moda"]);
  const [selectedPlan, setSelectedPlan] = useState("profissional");
  const [modoContratacao, setModoContratacao] = useState<"trial" | "pagar">("trial");
  const [ufs, setUfs] = useState<{ sigla: string; nome: string }[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [formData, setFormData] = useState({
    nomeLoja: "",
    cnpj: "",
    cidade: "",
    estado: "",
    telefone: "",
    email: "",
    senha: "",
    confirmaSenha: "",
    funcionarios: "",
    faturamento: "",
    filiais: "1 loja",
  });

  useEffect(() => {
    fetch("https://servicodados.ibge.gov.br/api/v1/localidades/estados?orderBy=nome")
      .then((res) => res.json())
      .then((data) => setUfs(Array.isArray(data) ? data : []))
      .catch((err) => {
        console.error("Erro ao buscar UFs:", err);
        setUfs([]);
      });
  }, []);

  useEffect(() => {
    if (formData.estado) {
      setLoadingCities(true);
      setCities([]);
      fetch(
        `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${formData.estado}/municipios?orderBy=nome`,
      )
        .then((res) => res.json())
        .then((data) => {
          setCities(Array.isArray(data) ? data.map((c: any) => c.nome) : []);
          setLoadingCities(false);
        })
        .catch((err) => {
          console.error("Erro ao buscar cidades:", err);
          setCities([]);
          setLoadingCities(false);
        });
    }
  }, [formData.estado]);

  const toggleSeg = (id: string) => {
    setSelectedSegs((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const segLabels: any = {
    moda: "Moda & Roupas",
    calcados: "Calçados",
    cosmeticos: "Cosméticos",
    acessorios: "Acessórios",
    infantil: "Moda Infantil",
    outros: "Outros",
  };
  const planLabels: any = {
    starter: "Starter — R$129,90/mês",
    profissional: "Profissional — R$249,90/mês",
    empresarial: "Empresarial — R$399,90/mês",
  };

  const goStep = (n: number) => {
    if (n > currentStep && !validateStep(currentStep)) return;
    setCurrentStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validateStep = (s: number) => {
    if (s === 1) {
      if (!formData.nomeLoja.trim() || !formData.email.includes("@")) {
        toast.error("Por favor, preencha os campos obrigatórios.");
        return false;
      }
    }
    return true;
  };

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const finalizar = async () => {
    if (!formData.cidade || !formData.estado) {
      toast.error("Por favor, selecione seu estado e cidade.");
      return;
    }
    if (!formData.senha || formData.senha.length < 6) {
      toast.error("Crie uma senha com pelo menos 6 caracteres.");
      return;
    }
    if (formData.senha !== formData.confirmaSenha) {
      toast.error("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    try {
      const isPagamentoImediato = modoContratacao === "pagar";

      // 1. Signup via gate server-side (rate limit fail-closed por IP+email)
      const signupPayload = {
        email: formData.email,
        password: formData.senha,
        options: {
          emailRedirectTo: `${window.location.origin}${isPagamentoImediato ? `/checkout?plano=${selectedPlan}` : "/onboarding"}`,
          data: {
            store_name: formData.nomeLoja,
            signup_mode: isPagamentoImediato ? "pagar" : "trial",
            selected_plan: selectedPlan,
            document: formData.cnpj,
            segments: selectedSegs,
            address: {
              cidade: formData.cidade,
              estado: formData.estado,
              telefone: formData.telefone,
            },
          },
        },
      };

      const gateRes = await fetch("/api/public/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupPayload),
      });
      const gateJson = await gateRes.json().catch(() => ({}));
      if (!gateRes.ok) {
        if (gateRes.status === 429) {
          toast.error(gateJson?.error || "Muitas tentativas de cadastro. Aguarde uma hora.");
        } else {
          throw new Error(gateJson?.error || "Falha ao criar conta.");
        }
        setLoading(false);
        return;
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
          email: formData.email,
          password: formData.senha,
        });
        if (signInError) {
          toast.success("Cadastro realizado! Confirme seu e-mail para entrar.");
          setLoading(false);
          setCurrentStep(4);
          return;
        }
      }

      // 4. Criar tenant + vínculo via RPC SECURITY DEFINER
      const { error: rpcError } = await supabase.rpc("create_tenant_for_signup", {
        _store_name: formData.nomeLoja,
        _document: formData.cnpj,
        _plan: selectedPlan,
        _segments: selectedSegs,
        _address: {
          cidade: formData.cidade,
          estado: formData.estado,
          telefone: formData.telefone,
          start_trial: !isPagamentoImediato,
        },
        _email: formData.email,
      });
      if (rpcError) throw rpcError;

      // 5. E-mail de boas-vindas somente para trial. Em pagamento imediato,
      // a conta fica sem trial até o webhook confirmar a transação.
      if (!isPagamentoImediato) {
        const startDate = new Date().toLocaleDateString("pt-BR");
        const endDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString("pt-BR");
        supabase.functions
          .invoke("welcome-email", {
            body: {
              email: formData.email,
              name: formData.nomeLoja,
              planName: planLabels[selectedPlan],
              startDate,
              endDate,
              accessLink: window.location.origin,
              supportInfo: "suporte@vendy360.com.br",
            },
          })
          .catch((err) => console.error("welcome-email:", err));
      }

      setLoading(false);
      toast.success("Cadastro realizado!");
      // Trial gratuito vai direto para onboarding; "pagar agora" vai para checkout
      if (!isPagamentoImediato) {
        navigate({ to: "/onboarding", search: { phase: undefined } });
      } else {
        navigate({ to: "/checkout", search: { plano: selectedPlan, ciclo: undefined } });
      }
      return;
    } catch (error) {
      console.error(error);
      toast.error(traduzirErro(error));
      setLoading(false);
    }
  };

  return (
    <div className="reg-page min-h-screen bg-[#F7F8FA] flex flex-col md:flex-row font-['Plus_Jakarta_Sans',sans-serif]">
      <style>{CSS}</style>

      {/* LEFT PANEL */}
      <div
        className="hidden md:flex md:w-[45%] p-12 flex-col justify-between relative overflow-hidden"
        style={{ background: "linear-gradient(160deg, #0D2563 0%, #1A3FA8 55%, #1746C0 100%)" }}
      >
        {/* Grid Overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            zIndex: 0,
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Glow 1 — topo esquerdo */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: -120,
            left: -120,
            width: 400,
            height: 400,
            zIndex: 0,
            background: "radial-gradient(circle, rgba(255,255,255,.12) 0%, transparent 65%)",
          }}
        />
        {/* Glow 2 — base direita */}
        <div
          className="absolute pointer-events-none"
          style={{
            bottom: -80,
            right: -80,
            width: 280,
            height: 280,
            zIndex: 0,
            background: "radial-gradient(circle, rgba(93,202,165,.15) 0%, transparent 65%)",
          }}
        />

        <Link
          to="/"
          className="flex items-center mb-12 self-start"
          style={{ position: "relative", zIndex: 1 }}
        >
          <Logo height={108} variant="white" />
        </Link>

        <div className="-mt-4" style={{ position: "relative", zIndex: 1 }}>
          <h2
            className="text-4xl font-black leading-tight mb-5"
            style={{ color: "rgba(255,255,255,.95)" }}
          >
            Sua loja merece uma
            <br />
            <em className="not-italic bg-clip-text text-transparent bg-gradient-to-r from-[#93C5FD] to-[#60A5FA]">
              gestão inteligente.
            </em>
          </h2>
          <p className="text-lg mb-10" style={{ color: "rgba(255,255,255,.5)" }}>
            Cadastre-se agora e tenha acesso completo ao sistema por 7 dias, sem precisar de cartão
            de crédito.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            {[
              { Icon: IconDeviceDesktop, title: "PDV Inteligente", desc: "Vendas rápidas" },
              { Icon: IconPackage, title: "Estoque", desc: "Sempre atualizado" },
              { Icon: IconUsers, title: "CRM de Clientes", desc: "Relacionamento" },
              { Icon: IconTarget, title: "Metas", desc: "Acompanhe metas" },
              { Icon: IconCurrencyDollar, title: "Financeiro", desc: "Gestão completa" },
              { Icon: IconRobot, title: "Lu-Bot IA", desc: "Assistente" },
            ].map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-center"
                style={{
                  background: "rgba(255,255,255,.08)",
                  border: "1px solid rgba(255,255,255,.1)",
                  borderRadius: "12px",
                  padding: "14px 16px",
                  gap: "12px",
                }}
              >
                <Icon size={20} color="rgba(255,255,255,0.85)" style={{ flexShrink: 0 }} />
                <div className="min-w-0">
                  <div
                    style={{
                      fontSize: "14px",
                      fontWeight: 600,
                      color: "rgba(255,255,255,.85)",
                      lineHeight: 1.2,
                    }}
                  >
                    {title}
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "rgba(255,255,255,.5)",
                      lineHeight: 1.2,
                      marginTop: 2,
                    }}
                  >
                    {desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="pt-8"
          style={{
            position: "relative",
            zIndex: 1,
            fontSize: "11px",
            color: "rgba(255,255,255,.22)",
          }}
        >
          vendy360.com.br · Proteção LGPD · SSL 256-bit
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex-1 bg-white flex items-center justify-center p-6 md:p-12 overflow-y-auto">
        <div className="max-w-md w-full">
          {currentStep <= 3 && (
            <>
              <div className="flex items-center justify-between mb-10">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="flex items-center flex-1 last:flex-none">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all ${currentStep >= s ? "bg-blue-600 text-white" : "bg-white border-2 border-[#E4E7EC] text-[#667085]"}`}
                    >
                      {currentStep > s ? "✓" : s}
                    </div>
                    {s < 3 && (
                      <div
                        className={`flex-1 h-0.5 mx-2 ${currentStep > s ? "bg-green-500" : "bg-[#E4E7EC]"}`}
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 text-[11px] sm:text-xs font-bold text-[#92400E] mb-8 text-center">
                🔥 Pare de perder vendas, 7 dias grátis para ver o sistema funcionando na sua loja
              </div>
            </>
          )}

          {currentStep === 1 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="mb-8">
                <span className="inline-block bg-blue-50 border border-blue-600/20 text-blue-600 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full mb-3">
                  Etapa 1 de 3
                </span>
                <h1 className="text-2xl font-black text-[#101828]">Dados da sua loja</h1>
                <p className="text-[#667085] text-sm mt-1">
                  Precisamos de algumas informações básicas.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#101828]">
                    Nome da loja <span className="text-blue-600">*</span>
                  </label>
                  <input
                    className="w-full p-3.5 border border-[#E4E7EC] rounded-lg text-sm focus:border-blue-600 outline-none"
                    placeholder="Ex: Boutique Elegance"
                    value={formData.nomeLoja}
                    onChange={(e) => updateFormData("nomeLoja", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#101828]">
                    CNPJ <span className="text-blue-600">*</span>
                  </label>
                  <input
                    className="w-full p-3.5 border border-[#E4E7EC] rounded-lg text-sm focus:border-blue-600 outline-none"
                    placeholder="00.000.000/0001-00"
                    value={formData.cnpj}
                    onChange={(e) => updateFormData("cnpj", e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#101828]">
                      Estado <span className="text-blue-600">*</span>
                    </label>
                    <select
                      className="w-full p-3.5 border border-[#E4E7EC] rounded-lg text-sm focus:border-blue-600 outline-none bg-white"
                      value={formData.estado}
                      onChange={(e) => {
                        updateFormData("estado", e.target.value);
                        updateFormData("cidade", "");
                      }}
                    >
                      <option value="">Selecione</option>
                      {ufs.map((uf) => (
                        <option key={uf.sigla} value={uf.sigla}>
                          {uf.nome} ({uf.sigla})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#101828]">
                      Cidade <span className="text-blue-600">*</span>
                    </label>
                    <select
                      className="w-full p-3.5 border border-[#E4E7EC] rounded-lg text-sm focus:border-blue-600 outline-none bg-white disabled:bg-gray-50"
                      value={formData.cidade}
                      onChange={(e) => updateFormData("cidade", e.target.value)}
                      disabled={!formData.estado || loadingCities}
                    >
                      <option value="">{loadingCities ? "Carregando..." : "Selecione"}</option>
                      {cities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#101828]">
                    E-mail da loja <span className="text-blue-600">*</span>
                  </label>
                  <input
                    className="w-full p-3.5 border border-[#E4E7EC] rounded-lg text-sm focus:border-blue-600 outline-none"
                    placeholder="contato@minhaloja.com.br"
                    value={formData.email}
                    onChange={(e) => updateFormData("email", e.target.value)}
                  />
                </div>
                <button className="btn-next" onClick={() => goStep(2)}>
                  Continuar para Segmento →
                </button>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="mb-8">
                <span className="inline-block bg-blue-50 border border-blue-600/20 text-blue-600 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full mb-3">
                  Etapa 2 de 3
                </span>
                <h1 className="text-2xl font-black text-[#101828]">Qual é o segmento?</h1>
                <p className="text-[#667085] text-sm mt-1">
                  Vamos personalizar o sistema para você.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 mb-6">
                {[
                  { id: "moda", icon: "👗", label: "Moda" },
                  { id: "calcados", icon: "👟", label: "Calçados" },
                  { id: "cosmeticos", icon: "💄", label: "Cosméticos" },
                  { id: "acessorios", icon: "👜", label: "Acessórios" },
                  { id: "infantil", icon: "🧸", label: "Infantil" },
                  { id: "outros", icon: "🏪", label: "Outros" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`seg-card ${selectedSegs.includes(s.id) ? "selected" : ""}`}
                    onClick={() => toggleSeg(s.id)}
                    aria-label={`Selecionar segmento ${s.label}${selectedSegs.includes(s.id) ? " (selecionado)" : ""}`}
                  >
                    <div className="text-2xl mb-1">{s.icon}</div>
                    <div
                      className={`text-[10px] font-bold ${selectedSegs.includes(s.id) ? "text-blue-600" : "text-[#101828]"}`}
                    >
                      {s.label}
                    </div>
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#101828]">
                    Faturamento mensal estimado <span className="text-blue-600">*</span>
                  </label>
                  <select
                    className="w-full p-3.5 border border-[#E4E7EC] rounded-lg text-sm bg-white"
                    value={formData.faturamento}
                    onChange={(e) => updateFormData("faturamento", e.target.value)}
                  >
                    <option value="">Selecione</option>
                    <option>Até R$10.000</option>
                    <option>R$10.001 a R$30.000</option>
                    <option>R$30.001 a R$80.000</option>
                  </select>
                </div>
                <button className="btn-next" onClick={() => goStep(3)}>
                  Continuar para Plano →
                </button>
                <button
                  className="w-full p-3 text-sm font-bold text-[#667085]"
                  onClick={() => goStep(1)}
                >
                  ← Voltar
                </button>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="mb-8">
                <span className="inline-block bg-blue-50 border border-blue-600/20 text-blue-600 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full mb-3">
                  Etapa 3 de 3
                </span>
                <h1 className="text-2xl font-black text-[#101828]">Escolha seu plano</h1>
                <p className="text-[#667085] text-sm mt-1">Todos incluem 7 dias grátis.</p>
              </div>

              <div className="space-y-4 mb-6 p-4 border border-[#E4E7EC] rounded-xl bg-[#F9FAFB]">
                <div className="text-xs font-black uppercase tracking-wider text-[#667085]">
                  🔐 Crie sua senha de acesso
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#101828]">
                    Senha <span className="text-blue-600">*</span>
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    className="w-full p-3.5 border border-[#E4E7EC] rounded-lg text-sm focus:border-blue-600 outline-none bg-white"
                    placeholder="Mínimo 6 caracteres"
                    value={formData.senha}
                    onChange={(e) => updateFormData("senha", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#101828]">
                    Confirmar senha <span className="text-blue-600">*</span>
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    className="w-full p-3.5 border border-[#E4E7EC] rounded-lg text-sm focus:border-blue-600 outline-none bg-white"
                    placeholder="Repita a senha"
                    value={formData.confirmaSenha}
                    onChange={(e) => updateFormData("confirmaSenha", e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-3 mb-6">
                {[
                  {
                    id: "starter",
                    name: "Starter",
                    desc: "1 loja · Até 2 usuários",
                    price: "R$129,90",
                  },
                  {
                    id: "profissional",
                    name: "Profissional",
                    desc: "1 loja · Até 5 usuários",
                    price: "R$249,90",
                    feat: true,
                  },
                  {
                    id: "empresarial",
                    name: "Empresarial",
                    desc: "Multi-loja · Ilimitado",
                    price: "R$399,90",
                  },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`plan-opt ${selectedPlan === p.id ? "selected" : ""}`}
                    onClick={() => setSelectedPlan(p.id)}
                    aria-label={`Selecionar plano ${p.name} — ${p.desc} por ${p.price} por mês${selectedPlan === p.id ? " (selecionado)" : ""}`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedPlan === p.id ? "border-blue-600 bg-blue-600" : "border-[#E4E7EC]"}`}
                    >
                      {selectedPlan === p.id && (
                        <div className="w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#101828]">{p.name}</span>
                        {p.feat && (
                          <span className="bg-blue-600 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase">
                            Mais popular
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#667085]">{p.desc}</div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-base font-black ${selectedPlan === p.id ? "text-blue-600" : "text-[#101828]"}`}
                      >
                        {p.price}
                      </div>
                      <div className="text-[10px] text-[#667085]">/mês</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="space-y-3 mb-4">
                <div className="text-xs font-black uppercase tracking-wider text-[#667085] mb-2">
                  Como quer começar?
                </div>
                <button
                  type="button"
                  className={`plan-opt ${modoContratacao === "trial" ? "selected" : ""}`}
                  onClick={() => setModoContratacao("trial")}
                  aria-label={`Começar com teste de 7 dias grátis sem cartão de crédito${modoContratacao === "trial" ? " (selecionado)" : ""}`}
                >
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${modoContratacao === "trial" ? "border-blue-600 bg-blue-600" : "border-[#E4E7EC]"}`}
                  >
                    {modoContratacao === "trial" && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#101828]">Testar 7 dias grátis</span>
                      <span className="bg-green-600 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase">
                        Sem cartão
                      </span>
                    </div>
                    <div className="text-xs text-[#667085]">Acesso completo sem cobrança agora</div>
                  </div>
                </button>
                <button
                  type="button"
                  className={`plan-opt ${modoContratacao === "pagar" ? "selected" : ""}`}
                  onClick={() => setModoContratacao("pagar")}
                  aria-label={`Pagar plano agora para ativar acesso imediato${modoContratacao === "pagar" ? " (selecionado)" : ""}`}
                >
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${modoContratacao === "pagar" ? "border-blue-600 bg-blue-600" : "border-[#E4E7EC]"}`}
                  >
                    {modoContratacao === "pagar" && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#101828]">Pagar plano agora</span>
                      <span className="bg-blue-600 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase">
                        Cartão ou Boleto
                      </span>
                    </div>
                    <div className="text-xs text-[#667085]">
                      Ativar acesso imediato após pagamento
                    </div>
                  </div>
                </button>
              </div>

              <button className="btn-next" onClick={finalizar} disabled={loading}>
                {loading ? (
                  <Loader2 className="animate-spin" />
                ) : modoContratacao === "trial" ? (
                  "🚀 Ativar meus 7 dias grátis"
                ) : (
                  "💳 Continuar para pagamento"
                )}
              </button>
              <button
                className="w-full p-3 text-sm font-bold text-[#667085]"
                onClick={() => goStep(2)}
              >
                ← Voltar
              </button>
            </div>
          )}

          {currentStep === 4 && (
            <div className="text-center animate-in zoom-in duration-500">
              <div className="w-20 h-20 bg-[#F0FFF4] border-4 border-[#BBF7D0] rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">
                🎉
              </div>
              <h1 className="text-2xl font-black text-[#101828]">Conta criada com sucesso!</h1>
              <p className="text-[#667085] mt-2 mb-8">
                {modoContratacao === "pagar"
                  ? "Para liberar o acesso, confirme seu e-mail e finalize o pagamento do plano escolhido."
                  : "Seu período de teste de 7 dias foi ativado. Você já pode acessar o painel."}
              </p>

              <div className="bg-[#F9FAFB] border border-[#E4E7EC] rounded-xl p-6 text-left space-y-3 mb-8">
                <div className="flex justify-between items-center text-sm border-b border-[#E4E7EC] pb-2">
                  <span className="text-[#667085] font-medium">Loja</span>
                  <span className="text-[#101828] font-bold">{formData.nomeLoja}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b border-[#E4E7EC] pb-2">
                  <span className="text-[#667085] font-medium">Segmentos</span>
                  <span className="text-[#101828] font-bold">
                    {selectedSegs.map((s) => segLabels[s]).join(", ")}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm border-b border-[#E4E7EC] pb-2">
                  <span className="text-[#667085] font-medium">Plano</span>
                  <span className="text-[#101828] font-bold">
                    {selectedPlan.charAt(0).toUpperCase() + selectedPlan.slice(1)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-[#667085] font-medium">E-mail</span>
                  <span className="text-[#101828] font-bold">{formData.email}</span>
                </div>
              </div>

              {modoContratacao === "pagar" ? (
                <Link
                  to="/checkout"
                  search={{ plano: selectedPlan, ciclo: undefined }}
                  className="btn-next no-underline"
                >
                  💳 Ir para o pagamento →
                </Link>
              ) : (
                <Link
                  to="/onboarding"
                  search={{ phase: undefined }}
                  className="btn-next no-underline"
                >
                  Configurar minha loja agora →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
