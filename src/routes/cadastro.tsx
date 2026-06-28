/**
 * VENDY360-DOC — Cadastro de nova conta
 * Arquivo: src/routes/cadastro.tsx
 *
 * Fluxo de 3 etapas: dados da loja → segmento → plano + senha.
 * Após finalizar, cria usuário Supabase Auth + tenant via RPC e redireciona.
 *
 * Layout: split de 2 colunas. Coluna esquerda com gradiente azul + grid de
 * features (oculta em mobile). Coluna direita com formulário em etapas.
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import React, { useState, useEffect } from "react";
import {
  IconLayoutGrid,
  IconDeviceDesktop,
  IconPackage,
  IconUsers,
  IconTarget,
  IconCurrencyDollar,
  IconRobot,
  IconMail,
  IconArrowRight,
  IconFlame,
  IconLoader2,
  IconCheck,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { checkRateLimit } from "@/lib/security";
import { traduzirErro } from "@/lib/erros-pt";

export const Route = createFileRoute("/cadastro")({
  component: Cadastro,
});

const UF_LIST = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB",
  "PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

function maskCNPJ(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

const CSS = `
.cad{font-family:'Inter',sans-serif;height:100vh;width:100vw;display:flex;overflow:hidden;color:#0F0E2A}
.cad *,.cad{font-weight:400}
.cad .semi{font-weight:600}
.cad .med{font-weight:500}

/* LEFT */
.cad-left{width:44%;position:relative;overflow:hidden;background:linear-gradient(160deg,#0d2563 0%,#1a3fa8 55%,#1746c0 100%);padding:44px 40px;display:flex;flex-direction:column;justify-content:space-between;color:#fff}
.cad-left::before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:32px 32px;pointer-events:none}
.cad-glow1{position:absolute;top:-120px;left:-120px;width:400px;height:400px;background:radial-gradient(circle,rgba(255,255,255,.12) 0%,transparent 65%);pointer-events:none}
.cad-glow2{position:absolute;bottom:-80px;right:-80px;width:280px;height:280px;background:radial-gradient(circle,rgba(93,202,165,.15) 0%,transparent 65%);pointer-events:none}
.cad-left > *{position:relative;z-index:1}

.cad-logo{display:flex;align-items:center;gap:10px;font-size:17px}
.cad-logo-mark{width:34px;height:34px;border-radius:9px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.3);display:grid;place-items:center;color:#fff}

.cad-title{font-size:28px;line-height:1.22;letter-spacing:-0.6px;font-weight:600;color:#fff;margin-bottom:14px}
.cad-title em{font-style:normal;color:#93C5FD}
.cad-sub{font-size:13px;color:rgba(255,255,255,.42);max-width:290px;margin-bottom:28px}

.cad-feat-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.cad-feat{background:rgba(255,255,255,.06);border:0.5px solid rgba(255,255,255,.1);border-radius:12px;padding:13px 14px;display:flex;gap:10px;align-items:center;transition:background .2s}
.cad-feat:hover{background:rgba(255,255,255,.10)}
.cad-feat-ic{width:32px;height:32px;border-radius:8px;background:rgba(255,255,255,.15);display:grid;place-items:center;color:rgba(255,255,255,.85);flex-shrink:0}
.cad-feat-t{font-size:13px;color:#fff;font-weight:600;line-height:1.2}
.cad-feat-s{font-size:11px;color:rgba(255,255,255,.38);margin-top:2px}

.cad-foot{font-size:11px;color:rgba(255,255,255,.22)}

/* RIGHT */
.cad-right{flex:1;background:#fff;padding:48px 52px;display:flex;flex-direction:column;justify-content:center;overflow-y:auto}
.cad-right-inner{width:100%;max-width:460px;margin:0 auto}

.cad-stepper{display:flex;align-items:center;margin-bottom:24px}
.cad-step{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:600;background:#fff;border:1.5px solid #E8E7E3;color:#C4C3BE;flex-shrink:0}
.cad-step.active{background:#4F3EF5;border-color:#4F3EF5;color:#fff}
.cad-step.done{background:#4F3EF5;border-color:#4F3EF5;color:#fff}
.cad-step-line{height:1.5px;background:#E8E7E3;flex:1;min-width:56px;margin:0 6px}

.cad-offer{background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:10px 14px;margin-bottom:22px;font-size:13px;color:#92400E;display:flex;align-items:center;gap:8px}
.cad-offer .semi{color:#B45309}

.cad-h1{font-size:22px;font-weight:600;color:#0F0E2A;letter-spacing:-0.5px;margin-bottom:4px}
.cad-h1-sub{font-size:13px;color:#9B9A96;margin-bottom:24px}

.cad-label{font-size:12px;font-weight:500;color:#3C3B37;margin-bottom:6px;display:block}
.cad-label .req{color:#E24B4A;margin-left:2px}

.cad-input,.cad-select{width:100%;height:44px;border:1px solid #E8E7E3;border-radius:11px;background:#FAFAF8;font-size:14px;padding:0 14px;font-family:inherit;color:#0F0E2A;outline:none;transition:all .15s}
.cad-input:focus,.cad-select:focus{border-color:#4F3EF5;background:#fff;box-shadow:0 0 0 3px rgba(79,62,245,.1)}
.cad-input::placeholder{color:#B5B4AF}
.cad-select{appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239B9A96' stroke-width='2'><polyline points='6 9 12 15 18 9'/></svg>");background-repeat:no-repeat;background-position:right 14px center;padding-right:38px}

.cad-input-icon{position:relative}
.cad-input-icon svg{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#9B9A96;pointer-events:none}
.cad-input-icon .cad-input{padding-left:40px}

.cad-grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.cad-field{margin-bottom:16px}

.cad-btn{width:100%;height:46px;background:#4F3EF5;color:#fff;border:none;border-radius:11px;font-size:14px;font-weight:600;font-family:inherit;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:background .15s;margin-top:8px}
.cad-btn:hover{background:#3C3489}
.cad-btn:disabled{opacity:.6;cursor:not-allowed}
.cad-btn-ghost{width:100%;height:42px;background:transparent;border:none;color:#9B9A96;font-size:13px;font-family:inherit;font-weight:500;cursor:pointer;margin-top:4px}

.cad-bottom-link{margin-top:18px;font-size:13px;color:#9B9A96;text-align:center}
.cad-bottom-link a{color:#4F3EF5;text-decoration:none;font-weight:500}

/* segment cards */
.cad-seg-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:18px}
.cad-seg{border:1px solid #E8E7E3;border-radius:11px;padding:14px 10px;text-align:center;cursor:pointer;background:#FAFAF8;transition:all .15s}
.cad-seg:hover{border-color:#4F3EF5}
.cad-seg.on{border-color:#4F3EF5;background:#F3F1FF}
.cad-seg-emoji{font-size:22px;margin-bottom:4px}
.cad-seg-l{font-size:12px;font-weight:600;color:#0F0E2A}

/* plan options */
.cad-plan{display:flex;align-items:center;gap:14px;padding:14px 16px;border:1px solid #E8E7E3;border-radius:11px;cursor:pointer;background:#FAFAF8;margin-bottom:10px;transition:all .15s}
.cad-plan.on{border-color:#4F3EF5;background:#F3F1FF}
.cad-radio{width:18px;height:18px;border-radius:50%;border:1.5px solid #E8E7E3;display:grid;place-items:center;flex-shrink:0}
.cad-radio.on{border-color:#4F3EF5;background:#4F3EF5}
.cad-radio.on::after{content:"";width:6px;height:6px;border-radius:50%;background:#fff}

/* responsive */
@media (max-width: 768px){
  .cad{height:auto;min-height:100vh;width:100%;flex-direction:column;overflow:auto}
  .cad-left{display:none}
  .cad-right{padding:32px 20px;min-height:100vh}
}
`;

function Cadastro() {
  const navigate = useNavigate();
  useEffect(() => { localStorage.removeItem("onboarding_completed"); }, []);

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedSegs, setSelectedSegs] = useState<string[]>(["moda"]);
  const [selectedPlan, setSelectedPlan] = useState("profissional");
  const [modoContratacao, setModoContratacao] = useState<"trial" | "pagar">("trial");
  const [cities, setCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [formData, setFormData] = useState({
    nomeLoja: "", cnpj: "", cidade: "", estado: "", telefone: "",
    email: "", senha: "", confirmaSenha: "", faturamento: "",
  });

  useEffect(() => {
    if (!formData.estado) return;
    setLoadingCities(true);
    setCities([]);
    fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${formData.estado}/municipios?orderBy=nome`)
      .then(r => r.json())
      .then(d => setCities(Array.isArray(d) ? d.map((c: any) => c.nome) : []))
      .catch(() => setCities([]))
      .finally(() => setLoadingCities(false));
  }, [formData.estado]);

  const update = (f: string, v: string) => setFormData(p => ({ ...p, [f]: v }));
  const toggleSeg = (id: string) => setSelectedSegs(p => p.includes(id) ? p.filter(i => i !== id) : [...p, id]);
  const planLabels: any = { starter: "Starter", profissional: "Profissional", empresarial: "Empresarial" };

  const validateStep = (s: number) => {
    if (s === 1) {
      if (!formData.nomeLoja.trim()) { toast.error("Informe o nome da loja."); return false; }
      if (!formData.estado || !formData.cidade) { toast.error("Selecione estado e cidade."); return false; }
      if (!formData.email.includes("@")) { toast.error("Informe um e-mail válido."); return false; }
    }
    return true;
  };

  const goStep = (n: number) => {
    if (n > currentStep && !validateStep(currentStep)) return;
    setCurrentStep(n);
  };

  const finalizar = async () => {
    if (!formData.senha || formData.senha.length < 6) { toast.error("Senha mínima de 6 caracteres."); return; }
    if (formData.senha !== formData.confirmaSenha) { toast.error("As senhas não coincidem."); return; }
    setLoading(true);
    try {
      const canProceed = await checkRateLimit("signup", 20, 60);
      if (!canProceed) { toast.error("Muitas tentativas. Aguarde uma hora."); setLoading(false); return; }

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email, password: formData.senha,
        options: { emailRedirectTo: `${window.location.origin}/onboarding`, data: { store_name: formData.nomeLoja } },
      });
      if (signUpError) throw signUpError;
      if (!signUpData.user) throw new Error("Falha ao criar conta.");

      if (!signUpData.session) {
        const { error: e } = await supabase.auth.signInWithPassword({ email: formData.email, password: formData.senha });
        if (e) { toast.success("Cadastro realizado! Confirme seu e-mail."); setLoading(false); return; }
      }

      const { error: rpcError } = await supabase.rpc("create_tenant_for_signup", {
        _store_name: formData.nomeLoja, _document: formData.cnpj, _plan: selectedPlan,
        _segments: selectedSegs,
        _address: { cidade: formData.cidade, estado: formData.estado, telefone: formData.telefone },
        _email: formData.email,
      });
      if (rpcError) throw rpcError;

      const startDate = new Date().toLocaleDateString("pt-BR");
      const endDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString("pt-BR");
      supabase.functions.invoke("welcome-email", {
        body: { email: formData.email, name: formData.nomeLoja, planName: planLabels[selectedPlan], startDate, endDate, accessLink: window.location.origin, supportInfo: "suporte@vendy360.com.br" },
      }).catch(() => {});

      setLoading(false);
      toast.success("Cadastro realizado!");
      if (modoContratacao === "trial") navigate({ to: "/onboarding" });
      else navigate({ to: "/checkout", search: { plano: selectedPlan } });
    } catch (e) {
      console.error(e);
      toast.error(traduzirErro(e));
      setLoading(false);
    }
  };

  const features = [
    { Icon: IconDeviceDesktop, t: "PDV Inteligente", s: "Vendas rápidas" },
    { Icon: IconPackage, t: "Estoque", s: "Sempre atualizado" },
    { Icon: IconUsers, t: "CRM de Clientes", s: "Relacionamento" },
    { Icon: IconTarget, t: "Metas", s: "Acompanhe metas" },
    { Icon: IconCurrencyDollar, t: "Financeiro", s: "Gestão completa" },
    { Icon: IconRobot, t: "Lu-Bot IA", s: "Assistente" },
  ];

  return (
    <div className="cad">
      <style>{CSS}</style>

      {/* LEFT */}
      <aside className="cad-left">
        <div className="cad-glow1" />
        <div className="cad-glow2" />

        <Link to="/" className="cad-logo semi" style={{ color: "#fff", textDecoration: "none" }}>
          <span className="cad-logo-mark"><IconLayoutGrid size={18} /></span>
          <span>Vendy<span style={{ color: "#93C5FD" }}>360</span></span>
        </Link>

        <div>
          <h2 className="cad-title">Sua loja merece uma<br /><em>gestão inteligente.</em></h2>
          <p className="cad-sub">Cadastre-se agora e tenha acesso completo ao sistema por 7 dias, sem precisar de cartão de crédito.</p>
          <div className="cad-feat-grid">
            {features.map((f, i) => (
              <div key={i} className="cad-feat">
                <span className="cad-feat-ic"><f.Icon size={16} /></span>
                <div>
                  <div className="cad-feat-t">{f.t}</div>
                  <div className="cad-feat-s">{f.s}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="cad-foot">vendy360.com.br · Proteção LGPD · SSL 256-bit</div>
      </aside>

      {/* RIGHT */}
      <main className="cad-right">
        <div className="cad-right-inner">
          {currentStep <= 3 && (
            <>
              <div className="cad-stepper">
                {[1, 2, 3].map((s, i) => (
                  <React.Fragment key={s}>
                    <div className={`cad-step ${currentStep === s ? "active" : currentStep > s ? "done" : ""}`}>
                      {currentStep > s ? <IconCheck size={14} /> : s}
                    </div>
                    {i < 2 && <div className="cad-step-line" />}
                  </React.Fragment>
                ))}
              </div>

              <div className="cad-offer">
                <IconFlame size={16} style={{ color: "#B45309", flexShrink: 0 }} />
                <span>Pare de perder vendas — <span className="semi">7 dias grátis</span> para ver o sistema funcionando na sua loja</span>
              </div>
            </>
          )}

          {currentStep === 1 && (
            <>
              <h1 className="cad-h1">Dados da sua loja</h1>
              <p className="cad-h1-sub">Precisamos de algumas informações básicas.</p>

              <div className="cad-field">
                <label className="cad-label">Nome da loja<span className="req">*</span></label>
                <input className="cad-input" placeholder="Ex: Boutique Elegance" value={formData.nomeLoja} onChange={e => update("nomeLoja", e.target.value)} />
              </div>

              <div className="cad-field">
                <label className="cad-label">CNPJ<span className="req">*</span></label>
                <input className="cad-input" placeholder="00.000.000/0001-00" maxLength={18} value={formData.cnpj} onChange={e => update("cnpj", maskCNPJ(e.target.value))} />
              </div>

              <div className="cad-field cad-grid2">
                <div>
                  <label className="cad-label">Estado<span className="req">*</span></label>
                  <select className="cad-select" value={formData.estado} onChange={e => { update("estado", e.target.value); update("cidade", ""); }}>
                    <option value="">Selecione</option>
                    {UF_LIST.map(uf => <option key={uf} value={uf}>{uf}</option>)}
                  </select>
                </div>
                <div>
                  <label className="cad-label">Cidade<span className="req">*</span></label>
                  <select className="cad-select" value={formData.cidade} onChange={e => update("cidade", e.target.value)} disabled={!formData.estado || loadingCities}>
                    <option value="">{loadingCities ? "Carregando..." : "Selecione"}</option>
                    {cities.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="cad-field">
                <label className="cad-label">E-mail da loja<span className="req">*</span></label>
                <div className="cad-input-icon">
                  <IconMail size={16} />
                  <input className="cad-input" type="email" placeholder="contato@minhaloja.com.br" value={formData.email} onChange={e => update("email", e.target.value)} />
                </div>
              </div>

              <button className="cad-btn" onClick={() => goStep(2)}>
                Continuar para Segmento <IconArrowRight size={16} />
              </button>

              <div className="cad-bottom-link">
                Já tem uma conta? <Link to="/login">Entrar</Link>
              </div>
            </>
          )}

          {currentStep === 2 && (
            <>
              <h1 className="cad-h1">Qual é o segmento?</h1>
              <p className="cad-h1-sub">Vamos personalizar o sistema para você.</p>

              <div className="cad-seg-grid">
                {[
                  { id: "moda", e: "👗", l: "Moda" },
                  { id: "calcados", e: "👟", l: "Calçados" },
                  { id: "cosmeticos", e: "💄", l: "Cosméticos" },
                  { id: "acessorios", e: "👜", l: "Acessórios" },
                  { id: "infantil", e: "🧸", l: "Infantil" },
                  { id: "outros", e: "🏪", l: "Outros" },
                ].map(s => (
                  <div key={s.id} className={`cad-seg ${selectedSegs.includes(s.id) ? "on" : ""}`} onClick={() => toggleSeg(s.id)}>
                    <div className="cad-seg-emoji">{s.e}</div>
                    <div className="cad-seg-l">{s.l}</div>
                  </div>
                ))}
              </div>

              <div className="cad-field">
                <label className="cad-label">Faturamento mensal estimado</label>
                <select className="cad-select" value={formData.faturamento} onChange={e => update("faturamento", e.target.value)}>
                  <option value="">Selecione</option>
                  <option>Até R$10.000</option>
                  <option>R$10.001 a R$30.000</option>
                  <option>R$30.001 a R$80.000</option>
                  <option>Acima de R$80.000</option>
                </select>
              </div>

              <button className="cad-btn" onClick={() => goStep(3)}>
                Continuar para Plano <IconArrowRight size={16} />
              </button>
              <button className="cad-btn-ghost" onClick={() => goStep(1)}>← Voltar</button>
            </>
          )}

          {currentStep === 3 && (
            <>
              <h1 className="cad-h1">Escolha seu plano</h1>
              <p className="cad-h1-sub">Todos incluem 7 dias grátis.</p>

              {[
                { id: "starter", n: "Starter", d: "1 loja · Até 2 usuários", p: "R$ 129,90" },
                { id: "profissional", n: "Profissional", d: "1 loja · Até 5 usuários", p: "R$ 249,90" },
                { id: "empresarial", n: "Empresarial", d: "Multi-loja · Ilimitado", p: "R$ 399,90" },
              ].map(p => (
                <div key={p.id} className={`cad-plan ${selectedPlan === p.id ? "on" : ""}`} onClick={() => setSelectedPlan(p.id)}>
                  <span className={`cad-radio ${selectedPlan === p.id ? "on" : ""}`} />
                  <div style={{ flex: 1 }}>
                    <div className="semi" style={{ fontSize: 14 }}>{p.n}</div>
                    <div style={{ fontSize: 12, color: "#9B9A96" }}>{p.d}</div>
                  </div>
                  <div className="semi" style={{ fontSize: 14, color: "#4F3EF5" }}>{p.p}</div>
                </div>
              ))}

              <div className="cad-field" style={{ marginTop: 18 }}>
                <label className="cad-label">Senha<span className="req">*</span></label>
                <input type="password" autoComplete="new-password" className="cad-input" placeholder="Mínimo 6 caracteres" value={formData.senha} onChange={e => update("senha", e.target.value)} />
              </div>
              <div className="cad-field">
                <label className="cad-label">Confirmar senha<span className="req">*</span></label>
                <input type="password" autoComplete="new-password" className="cad-input" placeholder="Repita a senha" value={formData.confirmaSenha} onChange={e => update("confirmaSenha", e.target.value)} />
              </div>

              <div className={`cad-plan ${modoContratacao === "trial" ? "on" : ""}`} onClick={() => setModoContratacao("trial")}>
                <span className={`cad-radio ${modoContratacao === "trial" ? "on" : ""}`} />
                <div style={{ flex: 1 }}>
                  <div className="semi" style={{ fontSize: 14 }}>Testar 7 dias grátis</div>
                  <div style={{ fontSize: 12, color: "#9B9A96" }}>Sem cartão de crédito</div>
                </div>
              </div>
              <div className={`cad-plan ${modoContratacao === "pagar" ? "on" : ""}`} onClick={() => setModoContratacao("pagar")}>
                <span className={`cad-radio ${modoContratacao === "pagar" ? "on" : ""}`} />
                <div style={{ flex: 1 }}>
                  <div className="semi" style={{ fontSize: 14 }}>Pagar plano agora</div>
                  <div style={{ fontSize: 12, color: "#9B9A96" }}>Ativar acesso imediato via Pix</div>
                </div>
              </div>

              <button className="cad-btn" onClick={finalizar} disabled={loading}>
                {loading ? <IconLoader2 size={18} className="animate-spin" /> : (
                  <>{modoContratacao === "trial" ? "Ativar meus 7 dias grátis" : "Continuar para pagamento"} <IconArrowRight size={16} /></>
                )}
              </button>
              <button className="cad-btn-ghost" onClick={() => goStep(2)}>← Voltar</button>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
