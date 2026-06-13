import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Logo } from "@/components/Logo";
import { createPixCheckout, checkPixCheckout, createCardCheckout } from "@/lib/checkout.functions";
import { toast } from "sonner";

type PlanKey = "starter" | "pro" | "emp";
type Cycle = "mensal" | "anual";
type PM = "pix" | "credito" | "debito";

const planos: Record<
  PlanKey,
  { nome: string; sub: string; mensal: number; anual: number; anualTotal: number; feats: string[] }
> = {
  starter: {
    nome: "Starter",
    sub: "até 3 usuários · sem Z-API",
    mensal: 129.9,
    anual: 103.92,
    anualTotal: 1246.8,
    feats: [
      "<strong>PDV completo</strong> com múltiplas formas",
      "Estoque e variantes por grade",
      "CRM básico de clientes",
      "Financeiro e contas a receber",
      "Boletos automáticos (30/mês)",
      "Portal do contador",
      "Alertas fiscais automáticos",
    ],
  },
  pro: {
    nome: "Profissional",
    sub: "até 5 usuários · Z-API incluída",
    mensal: 249.9,
    anual: 199.92,
    anualTotal: 2399.04,
    feats: [
      "<strong>PDV completo</strong> com múltiplas formas",
      "<strong>Z-API WhatsApp</strong> da loja inclusa",
      "<strong>Lu-Bot IA</strong> de atendimento automático",
      "CRM completo + Fidelidade + Malinha",
      "RH completo · Ponto · Folha de pagamento",
      "Boletos automáticos ilimitados (Asaas)",
    ],
  },
  emp: {
    nome: "Empresarial",
    sub: "usuários ilimitados · multi-loja",
    mensal: 399.9,
    anual: 319.92,
    anualTotal: 3839.04,
    feats: [
      "<strong>Tudo do Profissional</strong>",
      "<strong>Multi-loja</strong> com dashboard consolidado",
      "<strong>Central IA</strong> — insights e previsões",
      "API + Webhooks para integrações",
      "Gerente de conta dedicado",
      "SLA prioritário e suporte VIP",
    ],
  },
};

const tests: Record<PlanKey, { txt: string; av: string; name: string; role: string }> = {
  starter: { txt: "Saí das planilhas para o Vendy360 e nunca mais precisei de nada diferente!", av: "MC", name: "Mariana Costa", role: "Loja MC · Fortaleza, CE" },
  pro: { txt: "Em 3 meses usando o Vendy360, minhas vendas cresceram 38%. O Lu-Bot responde enquanto eu durmo!", av: "JF", name: "Juliana Ferreira", role: "Boutique JF · São Luís, MA" },
  emp: { txt: "Gerencio 3 lojas em um único painel. O dashboard consolidado mudou minha visão do negócio.", av: "RA", name: "Renata Albuquerque", role: "Grupo RA Moda · Recife, PE" },
};
const slotsMap: Record<PlanKey, number> = { starter: 12, pro: 7, emp: 4 };

const fmt = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const aliasToKey = (s?: string): PlanKey => {
  const v = (s || "").toLowerCase();
  if (v === "starter") return "starter";
  if (v === "empresarial" || v === "emp" || v === "enterprise") return "emp";
  return "pro";
};

export const Route = createFileRoute("/checkout")({
  validateSearch: (s: Record<string, unknown>) => ({
    plano: typeof s.plano === "string" ? s.plano : undefined,
    ciclo: typeof s.ciclo === "string" ? s.ciclo : undefined,
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const search = useSearch({ from: "/checkout" });
  const navigate = useNavigate();
  const [plan, setPlan] = useState<PlanKey>(aliasToKey(search.plano));
  const [cycle, setCycle] = useState<Cycle>(search.ciclo === "anual" ? "anual" : "mensal");
  const [pm, setPm] = useState<PM>("pix");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [parcelas, setParcelas] = useState(1);
  const [pixSec, setPixSec] = useState(1799);
  const [copyState, setCopyState] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Dados do cliente
  const [custName, setCustName] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custTaxId, setCustTaxId] = useState("");
  const [custPhone, setCustPhone] = useState("");

  // PIX real do AbacatePay
  const [pixData, setPixData] = useState<{ id: string; brCode: string; brCodeBase64: string } | null>(null);

  const createPix = useServerFn(createPixCheckout);
  const checkPix = useServerFn(checkPixCheckout);
  const createCard = useServerFn(createCardCheckout);

  const p = planos[plan];
  const t = tests[plan];
  const price = cycle === "mensal" ? p.mensal : p.anual;
  const ecoVal = p.mensal * 12 - p.anualTotal;

  useEffect(() => {
    timerRef.current = setInterval(() => setPixSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  useEffect(() => {
    if (success) {
      if (timerRef.current) clearInterval(timerRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
    }
  }, [success]);

  const pixTimer = `${String(Math.floor(pixSec / 60)).padStart(2, "0")}:${String(pixSec % 60).padStart(2, "0")}`;
  const labels: Record<PM, string> = {
    pix: pixData ? "Aguardando pagamento..." : "Gerar PIX",
    credito: "Pagar com cartão",
    debito: "Pagar com cartão",
  };

  const pixCode = pixData?.brCode ?? "";

  const copy = () => {
    if (!pixCode) return;
    navigator.clipboard.writeText(pixCode).then(() => {
      setCopyState(true);
      setTimeout(() => setCopyState(false), 2000);
    });
  };

  const maskCard = (v: string) => {
    const x = v.replace(/\D/g, "").slice(0, 16);
    return x.match(/.{1,4}/g)?.join(" ") || x;
  };
  const maskExp = (v: string) => {
    let x = v.replace(/\D/g, "").slice(0, 4);
    if (x.length > 2) x = x.slice(0, 2) + "/" + x.slice(2);
    return x;
  };
  const maskCpfCnpj = (v: string) => {
    const x = v.replace(/\D/g, "").slice(0, 14);
    if (x.length <= 11) {
      return x.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    }
    return x.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2");
  };
  const maskPhone = (v: string) => {
    const x = v.replace(/\D/g, "").slice(0, 11);
    if (x.length <= 10) return x.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
    return x.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
  };

  const confetti = () => {
    const colors = ["#1A56DB", "#1D9E75", "#F59E0B", "#8B5CF6"];
    for (let i = 0; i < 55; i++) {
      const el = document.createElement("div");
      const size = Math.random() * 8 + 4;
      el.style.cssText = `position:fixed;z-index:9999;left:${Math.random() * 100}vw;top:-20px;width:${size}px;height:${size}px;background:${colors[Math.floor(Math.random() * colors.length)]};border-radius:${Math.random() > 0.5 ? "50%" : "2px"};animation:cfall ${Math.random() * 1.5 + 1.5}s ${Math.random() * 0.5}s ease-in forwards;`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 3000);
    }
    const s = document.createElement("style");
    s.textContent = "@keyframes cfall{to{transform:translateY(110vh) rotate(720deg);opacity:0}}";
    document.head.appendChild(s);
  };

  const simPay = () => {
    setSuccess(true);
    confetti();
  };

  const validateCustomer = (): boolean => {
    const taxDigits = custTaxId.replace(/\D/g, "");
    if (custName.trim().length < 3) { toast.error("Informe seu nome completo"); return false; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(custEmail)) { toast.error("Email inválido"); return false; }
    if (taxDigits.length !== 11 && taxDigits.length !== 14) { toast.error("CPF ou CNPJ inválido"); return false; }
    return true;
  };

  const startPixPolling = (id: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await checkPix({ data: { id } });
        if (res?.status === "PAID") {
          if (pollRef.current) clearInterval(pollRef.current);
          simPay();
        } else if (res?.status === "EXPIRED" || res?.status === "CANCELLED") {
          if (pollRef.current) clearInterval(pollRef.current);
          toast.error("PIX expirou. Gere um novo código.");
          setPixData(null);
        }
      } catch (e) {
        // mantém polling em erros transitórios
      }
    }, 3500);
  };

  const processPay = async () => {
    if (!validateCustomer()) return;
    const taxDigits = custTaxId.replace(/\D/g, "");
    const phoneDigits = custPhone.replace(/\D/g, "");
    const customer = {
      name: custName.trim(),
      email: custEmail.trim().toLowerCase(),
      taxId: taxDigits,
      cellphone: phoneDigits || undefined,
    };

    if (pm === "pix") {
      if (pixData) return; // já gerado
      setLoading(true);
      try {
        const res = await createPix({ data: { plan, cycle, customer } });
        setPixData({ id: res.id, brCode: res.brCode, brCodeBase64: res.brCodeBase64 });
        setPixSec(1800);
        startPixPolling(res.id);
      } catch (e: any) {
        toast.error(e?.message || "Erro ao gerar PIX");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Cartão crédito/débito → redireciona pro AbacatePay
    setLoading(true);
    try {
      const res = await createCard({ data: { plan, cycle, customer } });
      window.location.href = res.url;
    } catch (e: any) {
      toast.error(e?.message || "Erro ao iniciar pagamento");
      setLoading(false);
    }
  };

  const parcelText = `${parcelas}x de R$ ${fmt(price / parcelas)} sem juros`;

  return (
    <>
      <style>{CSS}</style>
      <div className="vc-page">
        {/* LEFT */}
        <div className="vc-left">
          <div className="vc-grid-bg" />
          <div className="vc-l-logo">
            <Logo height={40} variant="white" />
          </div>


          <div className="vc-l-plan">
            <div className="vc-l-step">Você está assinando</div>
            <div className="vc-l-plan-name">{p.nome}</div>
            <div className="vc-l-plan-sub">{p.sub}</div>
            <div className="vc-l-price">
              <span className="vc-lp-c">R$</span>
              <span className="vc-lp-v">{price.toFixed(2).split(".")[0]}</span>
              <span className="vc-lp-ct">,{price.toFixed(2).split(".")[1]}</span>
              <span className="vc-lp-p">/mês</span>
            </div>
            <div className="vc-l-bill">
              {cycle === "anual" ? `cobrado anualmente · R$ ${fmt(p.anualTotal)}/ano` : "cobrança mensal · sem fidelidade"}
            </div>
            {cycle === "anual" && (
              <div className="vc-l-eco">
                <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round">
                  <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                </svg>
                Economize R$ {fmt(ecoVal)}/ano
              </div>
            )}
          </div>

          <hr className="vc-l-div" />
          <div className="vc-l-ftitle">Incluído no plano</div>
          <ul className="vc-l-features">
            {p.feats.map((f, i) => (
              <li key={i} className="vc-l-feat">
                <div className="vc-l-feat-ck">
                  <svg viewBox="0 0 12 12" fill="none" stroke="#6EE7B7" strokeWidth="2.5" strokeLinecap="round">
                    <polyline points="2 6 5 9 10 3" />
                  </svg>
                </div>
                <span dangerouslySetInnerHTML={{ __html: f }} />
              </li>
            ))}
          </ul>

          <div className="vc-l-sec">
            <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            Pagamento seguro · LGPD · Cancele quando quiser
          </div>
        </div>

        {/* RIGHT */}
        <div className="vc-right">
          <div className="vc-r-steps">
            <div className="vc-r-step done">
              <div className="vc-r-step-n">
                <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <polyline points="2 6 5 9 10 3" />
                </svg>
              </div>
              Cadastro
            </div>
            <div className="vc-r-step-line" />
            <div className="vc-r-step active">
              <div className="vc-r-step-n">2</div>
              Pagamento
            </div>
            <div className="vc-r-step-line" />
            <div className="vc-r-step">
              <div className="vc-r-step-n">3</div>
              Acesso
            </div>
          </div>

          <div className="vc-r-title">Finalizar assinatura</div>
          <div className="vc-r-sub">Escolha seu plano, ciclo e forma de pagamento</div>

          <div className="vc-urgency">
            <div className="vc-u-dot" />
            <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>
              Apenas <strong>{slotsMap[plan]} vagas</strong> disponíveis este mês
            </span>
          </div>

          {!success && (
            <>
              <div className="vc-sec-label">Plano</div>
              <div className="vc-plan-switcher">
                {(["starter", "pro", "emp"] as PlanKey[]).map((k) => (
                  <div key={k} className={`vc-plan-opt ${plan === k ? "active" : ""}`} onClick={() => setPlan(k)}>
                    <div className="vc-po-name">{planos[k].nome}</div>
                    <div className="vc-po-price">R${fmt(planos[k].mensal)}/mês</div>
                  </div>
                ))}
              </div>

              <div className="vc-sec-label">Ciclo</div>
              <div className="vc-cycle-toggle">
                <div className={`vc-cycle-opt ${cycle === "mensal" ? "active" : ""}`} onClick={() => setCycle("mensal")}>
                  <div className="vc-co-lbl">Mensal</div>
                  <div className="vc-co-sub">Renova todo mês</div>
                </div>
                <div className={`vc-cycle-opt ${cycle === "anual" ? "active" : ""}`} onClick={() => setCycle("anual")}>
                  <div className="vc-co-lbl">Anual</div>
                  <div className="vc-co-sub">Pague 12 meses</div>
                  <div className="vc-co-save">Economize 20%</div>
                </div>
              </div>

              <div className="vc-sec-label">Resumo</div>
              <div className="vc-summary">
                <div className="vc-sum-row">
                  <span className="vc-sum-lbl">
                    Plano {p.nome} ({cycle})
                  </span>
                  <span className="vc-sum-val">R$ {fmt(p.mensal)}</span>
                </div>
                {cycle === "anual" && (
                  <div className="vc-sum-row disc">
                    <span className="vc-sum-lbl">Desconto anual (20%)</span>
                    <span className="vc-sum-val">− R$ {fmt(ecoVal)}</span>
                  </div>
                )}
                <div className="vc-sum-row">
                  <span className="vc-sum-lbl">7 dias de teste grátis</span>
                  <span className="vc-sum-val" style={{ color: "var(--vc-green)" }}>R$ 0,00 hoje</span>
                </div>
                <div className="vc-sum-row total">
                  <span className="vc-sum-lbl">Após o trial</span>
                  <span className="vc-sum-val">R$ {fmt(price)}</span>
                </div>
              </div>

              <div className="vc-sec-label">Seus dados</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
                <div className="vc-field" style={{ gridColumn: "1 / -1" }}>
                  <label>Nome completo *</label>
                  <input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Seu nome" />
                </div>
                <div className="vc-field">
                  <label>Email *</label>
                  <input type="email" value={custEmail} onChange={(e) => setCustEmail(e.target.value)} placeholder="voce@email.com" />
                </div>
                <div className="vc-field">
                  <label>CPF ou CNPJ *</label>
                  <input value={custTaxId} onChange={(e) => setCustTaxId(maskCpfCnpj(e.target.value))} placeholder="000.000.000-00" />
                </div>
                <div className="vc-field" style={{ gridColumn: "1 / -1" }}>
                  <label>Celular (opcional)</label>
                  <input value={custPhone} onChange={(e) => setCustPhone(maskPhone(e.target.value))} placeholder="(11) 99999-9999" />
                </div>
              </div>

              <div className="vc-sec-label">Forma de pagamento</div>
              <div className="vc-payment-methods">
                {/* PIX */}
                <div className={`vc-pm-card ${pm === "pix" ? "selected" : ""}`} onClick={() => setPm("pix")}>
                  <div className="vc-pm-header">
                    <div className="vc-pm-radio"><div className="vc-pm-radio-dot" /></div>
                    <div className="vc-pm-icon" style={{ background: "#E0F2F1" }}>
                      <svg width="22" height="22" viewBox="0 0 40 40" fill="none">
                        <path d="M20 2L10 12H15V20H10L20 38L30 20H25V12H30L20 2Z" fill="#1D9E75" />
                      </svg>
                    </div>
                    <div className="vc-pm-info">
                      <div className="vc-pm-name">PIX</div>
                      <div className="vc-pm-desc">Pagamento instantâneo · QR Code ou Copia e Cola</div>
                    </div>
                    <span className="vc-pm-badge vc-badge-green">Recomendado</span>
                  </div>
                  {pm === "pix" && (
                    <div className="vc-pm-body">
                      <div className="vc-pix-waiting">
                        <div className="vc-pix-pulse" />
                        <div className="vc-pix-wait-txt">Aguardando pagamento via PIX...</div>
                        <div className="vc-pix-timer-right">{pixTimer}</div>
                      </div>
                      <div className="vc-qr-row">
                        <div className="vc-qr-box">
                          <svg viewBox="0 0 104 104" xmlns="http://www.w3.org/2000/svg">
                            <rect width="104" height="104" fill="white" />
                            <rect x="6" y="6" width="34" height="34" fill="none" stroke="#0D1117" strokeWidth="4" />
                            <rect x="12" y="12" width="22" height="22" fill="#0D1117" />
                            <rect x="64" y="6" width="34" height="34" fill="none" stroke="#0D1117" strokeWidth="4" />
                            <rect x="70" y="12" width="22" height="22" fill="#0D1117" />
                            <rect x="6" y="64" width="34" height="34" fill="none" stroke="#0D1117" strokeWidth="4" />
                            <rect x="12" y="70" width="22" height="22" fill="#0D1117" />
                            <rect x="46" y="6" width="6" height="6" fill="#0D1117" />
                            <rect x="46" y="16" width="6" height="6" fill="#0D1117" />
                            <rect x="46" y="26" width="6" height="6" fill="#0D1117" />
                            <rect x="46" y="46" width="6" height="6" fill="#0D1117" />
                            <rect x="56" y="46" width="6" height="6" fill="#0D1117" />
                            <rect x="6" y="46" width="6" height="6" fill="#0D1117" />
                            <rect x="16" y="46" width="6" height="6" fill="#0D1117" />
                            <rect x="26" y="46" width="6" height="6" fill="#0D1117" />
                            <rect x="36" y="46" width="6" height="6" fill="#0D1117" />
                            <rect x="46" y="56" width="6" height="6" fill="#0D1117" />
                            <rect x="46" y="66" width="6" height="6" fill="#0D1117" />
                            <rect x="46" y="76" width="6" height="6" fill="#0D1117" />
                            <rect x="56" y="6" width="6" height="6" fill="#0D1117" />
                            <rect x="56" y="16" width="6" height="6" fill="#0D1117" />
                            <rect x="56" y="56" width="6" height="6" fill="#0D1117" />
                            <rect x="56" y="76" width="6" height="6" fill="#0D1117" />
                            <rect x="56" y="86" width="6" height="6" fill="#0D1117" />
                            <rect x="64" y="46" width="6" height="6" fill="#0D1117" />
                            <rect x="64" y="56" width="6" height="6" fill="#0D1117" />
                            <rect x="64" y="76" width="6" height="6" fill="#0D1117" />
                            <rect x="64" y="86" width="6" height="6" fill="#0D1117" />
                            <rect x="64" y="96" width="6" height="6" fill="#0D1117" />
                            <rect x="74" y="46" width="6" height="6" fill="#0D1117" />
                            <rect x="74" y="66" width="6" height="6" fill="#0D1117" />
                            <rect x="74" y="86" width="6" height="6" fill="#0D1117" />
                            <rect x="84" y="46" width="6" height="6" fill="#0D1117" />
                            <rect x="84" y="56" width="6" height="6" fill="#0D1117" />
                            <rect x="84" y="76" width="6" height="6" fill="#0D1117" />
                            <rect x="84" y="96" width="6" height="6" fill="#0D1117" />
                            <rect x="94" y="46" width="6" height="6" fill="#0D1117" />
                            <rect x="94" y="66" width="6" height="6" fill="#0D1117" />
                            <rect x="94" y="86" width="6" height="6" fill="#0D1117" />
                          </svg>
                          <div className="vc-qr-v-logo">
                            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                              <polyline points="9 22 9 12 15 12 15 22" />
                            </svg>
                          </div>
                        </div>
                        <div className="vc-qr-instructions">
                          <div className="vc-qi-title">Como pagar:</div>
                          {["Abra o app do seu banco", "Escolha pagar via PIX", "Escaneie o QR Code ao lado", "Confirme o pagamento"].map((s, i) => (
                            <div key={i} className="vc-qi-step">
                              <div className="vc-qi-num">{i + 1}</div>
                              {s}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: "var(--vc-text3)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 5 }}>
                        Ou use o PIX Copia e Cola
                      </div>
                      <div className="vc-pix-copy-row">
                        <div className="vc-pix-code-txt">{pixCode}</div>
                        <button
                          className="vc-pix-copy-btn"
                          style={copyState ? { background: "var(--vc-green-lt)", color: "var(--vc-green)" } : undefined}
                          onClick={(e) => { e.stopPropagation(); copy(); }}
                        >
                          {copyState ? "Copiado ✓" : "Copiar"}
                        </button>
                      </div>
                      <div style={{ textAlign: "center", marginTop: 10 }}>
                        <button
                          onClick={(e) => { e.stopPropagation(); simPay(); }}
                          style={{ padding: "6px 14px", border: "1px solid var(--vc-border)", borderRadius: 7, background: "none", fontSize: 10, color: "var(--vc-text3)", cursor: "pointer" }}
                        >
                          Simular pagamento confirmado (demo)
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* CRÉDITO */}
                <div className={`vc-pm-card ${pm === "credito" ? "selected" : ""}`} onClick={() => setPm("credito")}>
                  <div className="vc-pm-header">
                    <div className="vc-pm-radio"><div className="vc-pm-radio-dot" /></div>
                    <div className="vc-pm-icon" style={{ background: "#EEF2FF" }}>
                      <svg width="22" height="16" viewBox="0 0 38 26" fill="none">
                        <rect width="38" height="26" rx="4" fill="#1A56DB" />
                        <rect y="7" width="38" height="6" fill="#0C3BAA" />
                      </svg>
                    </div>
                    <div className="vc-pm-info">
                      <div className="vc-pm-name">Cartão de Crédito</div>
                      <div className="vc-pm-desc">Visa, Mastercard, Elo, Amex · Parcelado em até 12x</div>
                    </div>
                  </div>
                  {pm === "credito" && (
                    <div className="vc-pm-body">
                      <CardForm parcelas={parcelas} setParcelas={setParcelas} parcelText={parcelText} maskCard={maskCard} maskExp={maskExp} />
                    </div>
                  )}
                </div>

                {/* DÉBITO */}
                <div className={`vc-pm-card ${pm === "debito" ? "selected" : ""}`} onClick={() => setPm("debito")}>
                  <div className="vc-pm-header">
                    <div className="vc-pm-radio"><div className="vc-pm-radio-dot" /></div>
                    <div className="vc-pm-icon" style={{ background: "#F0FDF4" }}>
                      <svg width="22" height="16" viewBox="0 0 38 26" fill="none">
                        <rect width="38" height="26" rx="4" fill="#1D9E75" />
                      </svg>
                    </div>
                    <div className="vc-pm-info">
                      <div className="vc-pm-name">Cartão de Débito</div>
                      <div className="vc-pm-desc">Débito direto na conta · Aprovação imediata</div>
                    </div>
                    <span className="vc-pm-badge vc-badge-blue">Débito online</span>
                  </div>
                  {pm === "debito" && (
                    <div className="vc-pm-body">
                      <CardForm debit maskCard={maskCard} maskExp={maskExp} />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <button className={`vc-btn-pay ${loading ? "loading" : ""}`} onClick={processPay} disabled={loading}>
                  {!loading && (
                    <>
                      <svg viewBox="0 0 24 24" fill="none" strokeWidth="2.5" strokeLinecap="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                      <span>{labels[pm]}</span>
                    </>
                  )}
                  {loading && <div className="vc-spinner" />}
                </button>
                <div className="vc-trust-row">
                  <div className="vc-ti">🔒 Pagamento seguro</div>
                  <div className="vc-ti">🛡 Dados protegidos</div>
                  <div className="vc-ti">✕ Sem fidelidade</div>
                </div>
              </div>

              <div className="vc-testimonial">
                <div className="vc-t-q">"</div>
                <div className="vc-t-txt">{t.txt}</div>
                <div className="vc-t-auth">
                  <div className="vc-t-av">{t.av}</div>
                  <div>
                    <div className="vc-t-name">{t.name}</div>
                    <div className="vc-t-role">{t.role}</div>
                  </div>
                  <div className="vc-t-stars">★★★★★</div>
                </div>
              </div>
            </>
          )}

          {success && (
            <div className="vc-success-view show">
              <div className="vc-suc-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="var(--vc-green)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div className="vc-suc-title">Pagamento confirmado! 🎉</div>
              <div className="vc-suc-sub">
                Sua assinatura do plano <strong>{p.nome}</strong> está ativa. Bem-vinda ao Vendy360!
              </div>
              <button className="vc-btn-access" onClick={() => navigate({ to: "/onboarding" })}>
                Acessar minha loja →
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function CardForm({
  parcelas,
  setParcelas,
  parcelText,
  debit,
  maskCard,
  maskExp,
}: {
  parcelas?: number;
  setParcelas?: (n: number) => void;
  parcelText?: string;
  debit?: boolean;
  maskCard: (v: string) => string;
  maskExp: (v: string) => string;
}) {
  const [num, setNum] = useState("");
  const [name, setName] = useState("");
  const [exp, setExp] = useState("");
  const [cvv, setCvv] = useState("");
  return (
    <div className="vc-card-body" onClick={(e) => e.stopPropagation()}>
      <div className="vc-field">
        <label>Número do cartão *</label>
        <input value={num} onChange={(e) => setNum(maskCard(e.target.value))} placeholder="0000 0000 0000 0000" />
      </div>
      <div className="vc-field">
        <label>Nome no cartão *</label>
        <input value={name} onChange={(e) => setName(e.target.value.toUpperCase())} placeholder="NOME SOBRENOME" />
      </div>
      <div className="vc-field-row">
        <div className="vc-field">
          <label>Validade *</label>
          <input value={exp} onChange={(e) => setExp(maskExp(e.target.value))} placeholder="MM/AA" maxLength={5} />
        </div>
        <div className="vc-field">
          <label>CVV *</label>
          <input value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="123" />
        </div>
      </div>
      {!debit && setParcelas && (
        <>
          <div className="vc-field">
            <label>Parcelamento</label>
            <select value={parcelas} onChange={(e) => setParcelas(Number(e.target.value))}>
              {[1, 2, 3, 6, 12].map((n) => (
                <option key={n} value={n}>{n}x sem juros</option>
              ))}
            </select>
          </div>
          <div className="vc-parcelas-info">{parcelText}</div>
        </>
      )}
      {debit && (
        <div className="vc-parcelas-info" style={{ background: "var(--vc-green-lt)", color: "#166534" }}>
          Débito aprovado em segundos · Sem parcelamento
        </div>
      )}
    </div>
  );
}

const CSS = `
.vc-page *, .vc-page *::before, .vc-page *::after { box-sizing: border-box; }
.vc-page {
  --vc-blue:#1A56DB; --vc-blue-dk:#0C3BAA; --vc-blue-lt:#EBF5FF; --vc-blue-mid:#B5D4F4;
  --vc-green:#1D9E75; --vc-green-lt:#EAF3DE;
  --vc-red:#DC2626;
  --vc-text:#0D1117; --vc-text2:#475569; --vc-text3:#94A3B8;
  --vc-border:#E2E8F0; --vc-surface:#FFFFFF; --vc-bg:#F0F4FF;
  min-height:100vh; display:grid; grid-template-columns:35fr 65fr;
  font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif;
  background: radial-gradient(ellipse 70% 55% at 0% 100%, rgba(26,86,219,.08), transparent 60%),
              radial-gradient(ellipse 60% 50% at 100% 0%, rgba(26,86,219,.06), transparent 55%), var(--vc-bg);
  color:var(--vc-text);
}
.vc-left { background:linear-gradient(150deg,#0A1F5C 0%,#1240B8 55%,#1A56DB 100%); padding:36px 32px; display:flex; flex-direction:column; position:relative; overflow:hidden; color:#fff; }
.vc-grid-bg { position:absolute; inset:0; background-image:linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px); background-size:48px 48px; pointer-events:none; }
.vc-l-logo { display:flex; align-items:center; gap:10px; margin-bottom:32px; position:relative; z-index:1; }
.vc-logo-mark { width:36px; height:36px; background:rgba(255,255,255,.12); border:1px solid rgba(255,255,255,.2); border-radius:10px; display:flex; align-items:center; justify-content:center; }
.vc-logo-mark svg { width:20px; height:20px; }
.vc-logo-name { font-size:17px; font-weight:800; color:#fff; letter-spacing:-.3px; }
.vc-logo-name em { font-style:normal; color:rgba(255,255,255,.5); }
.vc-l-plan { position:relative; z-index:1; margin-bottom:22px; }
.vc-l-step { font-size:10px; font-weight:700; color:rgba(255,255,255,.45); text-transform:uppercase; letter-spacing:.1em; margin-bottom:4px; }
.vc-l-plan-name { font-size:26px; font-weight:900; color:#fff; letter-spacing:-1px; line-height:1; margin-bottom:3px; }
.vc-l-plan-sub { font-size:12px; color:rgba(255,255,255,.5); margin-bottom:14px; }
.vc-l-price { display:flex; align-items:flex-start; gap:2px; margin-bottom:3px; }
.vc-lp-c { font-size:16px; font-weight:700; color:#fff; margin-top:6px; }
.vc-lp-v { font-size:40px; font-weight:900; color:#fff; letter-spacing:-2px; line-height:1; }
.vc-lp-ct { font-size:16px; font-weight:600; color:rgba(255,255,255,.55); margin-top:6px; }
.vc-lp-p { font-size:12px; color:rgba(255,255,255,.45); margin-left:4px; align-self:flex-end; padding-bottom:4px; }
.vc-l-bill { font-size:11px; color:rgba(255,255,255,.4); margin-bottom:14px; }
.vc-l-eco { display:inline-flex; align-items:center; gap:5px; background:rgba(29,158,117,.2); border:1px solid rgba(29,158,117,.35); border-radius:20px; padding:3px 10px; font-size:11px; font-weight:700; color:#6EE7B7; margin-bottom:20px; }
.vc-l-eco svg { width:11px; height:11px; stroke:#6EE7B7; }
.vc-l-div { border:none; border-top:1px solid rgba(255,255,255,.1); margin-bottom:16px; }
.vc-l-ftitle { font-size:9px; font-weight:700; color:rgba(255,255,255,.35); text-transform:uppercase; letter-spacing:.09em; margin-bottom:10px; }
.vc-l-features { list-style:none; display:flex; flex-direction:column; gap:7px; padding:0; margin:0; }
.vc-l-feat { display:flex; align-items:flex-start; gap:8px; font-size:12px; color:rgba(255,255,255,.75); line-height:1.35; }
.vc-l-feat-ck { width:15px; height:15px; border-radius:50%; background:rgba(110,231,183,.15); border:1px solid rgba(110,231,183,.25); display:flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:1px; }
.vc-l-feat-ck svg { width:8px; height:8px; }
.vc-l-feat strong { color:#fff; }
.vc-l-sec { margin-top:auto; padding-top:16px; position:relative; z-index:1; display:flex; align-items:center; gap:6px; font-size:10px; color:rgba(255,255,255,.28); }
.vc-l-sec svg { width:12px; height:12px; stroke:rgba(255,255,255,.25); flex-shrink:0; }

.vc-right { background:var(--vc-surface); border-left:1px solid var(--vc-border); padding:44px 52px; display:flex; flex-direction:column; overflow-y:auto; }
.vc-r-steps { display:flex; align-items:center; gap:0; margin-bottom:32px; }
.vc-r-step { display:flex; align-items:center; gap:5px; font-size:11px; font-weight:600; color:var(--vc-text3); }
.vc-r-step.active { color:var(--vc-blue); }
.vc-r-step.done { color:var(--vc-green); }
.vc-r-step-n { width:21px; height:21px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:700; border:1.5px solid var(--vc-text3); flex-shrink:0; }
.vc-r-step.active .vc-r-step-n { background:var(--vc-blue); border-color:var(--vc-blue); color:#fff; }
.vc-r-step.done .vc-r-step-n { background:var(--vc-green); border-color:var(--vc-green); color:#fff; }
.vc-r-step-line { flex:1; height:1px; background:var(--vc-border); margin:0 8px; }
.vc-r-title { font-size:21px; font-weight:800; color:var(--vc-text); letter-spacing:-.4px; margin-bottom:3px; }
.vc-r-sub { font-size:12px; color:var(--vc-text3); margin-bottom:24px; }
.vc-sec-label { font-size:10px; font-weight:700; color:var(--vc-text3); text-transform:uppercase; letter-spacing:.07em; margin-bottom:10px; }
.vc-urgency { display:flex; align-items:center; gap:7px; background:#FEF3C7; border:1px solid #FCD34D; border-radius:10px; padding:9px 14px; margin-bottom:20px; font-size:11.5px; font-weight:600; color:#92400E; }
.vc-urgency svg { width:13px; height:13px; stroke:#92400E; flex-shrink:0; }
.vc-u-dot { width:6px; height:6px; border-radius:50%; background:var(--vc-red); animation:vc-blink 1s infinite; flex-shrink:0; }
@keyframes vc-blink { 0%,100%{opacity:1} 50%{opacity:.25} }

.vc-plan-switcher { display:flex; gap:7px; margin-bottom:20px; }
.vc-plan-opt { flex:1; padding:11px 10px; border:1.5px solid var(--vc-border); border-radius:11px; cursor:pointer; text-align:center; transition:all .18s; }
.vc-plan-opt.active { border-color:var(--vc-blue); background:var(--vc-blue-lt); }
.vc-po-name { font-size:12px; font-weight:700; color:var(--vc-text); }
.vc-po-price { font-size:10px; color:var(--vc-text3); margin-top:2px; }
.vc-plan-opt.active .vc-po-name { color:var(--vc-blue-dk); }
.vc-plan-opt.active .vc-po-price { color:var(--vc-blue); }

.vc-cycle-toggle { display:grid; grid-template-columns:1fr 1fr; border:1.5px solid var(--vc-border); border-radius:11px; overflow:hidden; margin-bottom:20px; }
.vc-cycle-opt { padding:12px 14px; cursor:pointer; text-align:center; transition:all .2s; }
.vc-cycle-opt:first-child { border-right:1.5px solid var(--vc-border); }
.vc-cycle-opt.active { background:var(--vc-blue); }
.vc-cycle-opt.active .vc-co-lbl, .vc-cycle-opt.active .vc-co-sub { color:#fff; }
.vc-co-lbl { font-size:13px; font-weight:700; color:var(--vc-text); }
.vc-co-sub { font-size:10px; color:var(--vc-text3); margin-top:1px; }
.vc-co-save { display:inline-flex; background:#DCFCE7; color:#166534; font-size:9px; font-weight:800; border-radius:20px; padding:1px 7px; margin-top:3px; }

.vc-summary { background:var(--vc-bg); border:1px solid var(--vc-border); border-radius:12px; padding:14px 16px; margin-bottom:20px; }
.vc-sum-row { display:flex; justify-content:space-between; font-size:12.5px; padding:5px 0; }
.vc-sum-row:not(:last-child) { border-bottom:1px solid var(--vc-border); }
.vc-sum-lbl { color:var(--vc-text2); }
.vc-sum-val { font-weight:600; color:var(--vc-text); }
.vc-sum-row.disc .vc-sum-val { color:var(--vc-green); }
.vc-sum-row.total .vc-sum-lbl { font-weight:700; font-size:13px; color:var(--vc-text); }
.vc-sum-row.total .vc-sum-val { font-weight:900; font-size:15px; color:var(--vc-blue); }

.vc-payment-methods { display:flex; flex-direction:column; gap:8px; margin-bottom:20px; }
.vc-pm-card { border:1.5px solid var(--vc-border); border-radius:13px; overflow:hidden; cursor:pointer; transition:border-color .2s; background:#fff; }
.vc-pm-card.selected { border-color:var(--vc-blue); }
.vc-pm-header { display:flex; align-items:center; gap:12px; padding:14px 16px; background:#fff; }
.vc-pm-card.selected .vc-pm-header { background:var(--vc-blue-lt); }
.vc-pm-radio { width:18px; height:18px; border-radius:50%; border:2px solid var(--vc-border); display:flex; align-items:center; justify-content:center; flex-shrink:0; }
.vc-pm-card.selected .vc-pm-radio { border-color:var(--vc-blue); background:var(--vc-blue); }
.vc-pm-radio-dot { width:7px; height:7px; border-radius:50%; background:#fff; display:none; }
.vc-pm-card.selected .vc-pm-radio-dot { display:block; }
.vc-pm-icon { width:36px; height:24px; border-radius:6px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
.vc-pm-info { flex:1; }
.vc-pm-name { font-size:13.5px; font-weight:700; color:var(--vc-text); }
.vc-pm-desc { font-size:11px; color:var(--vc-text3); margin-top:1px; }
.vc-pm-badge { font-size:9px; font-weight:700; padding:2px 8px; border-radius:20px; }
.vc-badge-green { background:#DCFCE7; color:#166534; }
.vc-badge-blue { background:var(--vc-blue-lt); color:var(--vc-blue-dk); }
.vc-pm-body { padding:0 16px 16px; background:#FAFBFC; border-top:1px solid var(--vc-border); }

.vc-pix-waiting { display:flex; align-items:center; gap:8px; background:#F0FDF4; border:1px solid #BBF7D0; border-radius:10px; padding:10px 14px; margin:14px 0 16px; }
.vc-pix-pulse { width:9px; height:9px; border-radius:50%; background:var(--vc-green); animation:vc-pulse2 1.5s infinite; flex-shrink:0; }
@keyframes vc-pulse2 { 0%,100%{box-shadow:0 0 0 0 rgba(29,158,117,.4)} 50%{box-shadow:0 0 0 6px rgba(29,158,117,0)} }
.vc-pix-wait-txt { font-size:12px; font-weight:600; color:#166534; }
.vc-pix-timer-right { margin-left:auto; font-size:11px; font-weight:600; color:#166534; }

.vc-qr-row { display:flex; align-items:flex-start; gap:20px; margin-bottom:14px; }
.vc-qr-box { width:120px; height:120px; border:1.5px solid var(--vc-border); border-radius:12px; padding:8px; background:#fff; flex-shrink:0; position:relative; display:flex; align-items:center; justify-content:center; }
.vc-qr-box svg { width:104px; height:104px; }
.vc-qr-v-logo { position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:24px; height:24px; background:var(--vc-blue); border-radius:5px; display:flex; align-items:center; justify-content:center; border:2px solid #fff; }
.vc-qr-v-logo svg { width:12px; height:12px; }
.vc-qr-instructions { flex:1; }
.vc-qi-title { font-size:12px; font-weight:700; color:var(--vc-text); margin-bottom:8px; }
.vc-qi-step { display:flex; align-items:flex-start; gap:7px; font-size:11.5px; color:var(--vc-text2); margin-bottom:5px; line-height:1.4; }
.vc-qi-num { width:18px; height:18px; border-radius:50%; background:var(--vc-blue-lt); color:var(--vc-blue-dk); font-size:9px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:1px; }

.vc-pix-copy-row { display:flex; align-items:center; border:1.5px solid var(--vc-border); border-radius:9px; overflow:hidden; margin-top:4px; background:#fff; }
.vc-pix-code-txt { flex:1; padding:9px 11px; font-family:'DM Mono','Courier New',monospace; font-size:9.5px; color:var(--vc-text2); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.vc-pix-copy-btn { padding:9px 13px; background:var(--vc-blue-lt); border:none; border-left:1.5px solid var(--vc-border); cursor:pointer; font-size:11px; font-weight:700; color:var(--vc-blue); white-space:nowrap; }
.vc-pix-copy-btn:hover { background:var(--vc-blue-mid); }

.vc-card-body { padding-top:14px; display:flex; flex-direction:column; gap:12px; }
.vc-field { display:flex; flex-direction:column; gap:5px; }
.vc-field label { font-size:12px; font-weight:600; color:var(--vc-text); }
.vc-field input, .vc-field select { height:44px; border:1.5px solid var(--vc-border); border-radius:10px; padding:0 12px; font-size:13px; color:var(--vc-text); background:#FAFBFC; outline:none; }
.vc-field input:focus, .vc-field select:focus { border-color:var(--vc-blue); background:#fff; box-shadow:0 0 0 3px rgba(26,86,219,.08); }
.vc-field-row { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.vc-parcelas-info { display:flex; align-items:center; gap:6px; background:var(--vc-blue-lt); border-radius:8px; padding:8px 12px; font-size:11.5px; color:var(--vc-blue-dk); font-weight:600; }

.vc-btn-pay { display:flex; align-items:center; justify-content:center; gap:8px; width:100%; height:52px; background:linear-gradient(135deg, var(--vc-blue) 0%, #1240B8 100%); color:#fff; border:none; border-radius:13px; font-size:14px; font-weight:700; cursor:pointer; box-shadow:0 4px 20px rgba(26,86,219,.38); margin-bottom:10px; }
.vc-btn-pay:hover { transform:translateY(-1px); box-shadow:0 8px 28px rgba(26,86,219,.44); }
.vc-btn-pay svg { width:16px; height:16px; stroke:#fff; }
.vc-btn-pay.loading { pointer-events:none; opacity:.85; }
.vc-spinner { width:20px; height:20px; border:2px solid rgba(255,255,255,.3); border-top-color:#fff; border-radius:50%; animation:vc-spin .6s linear infinite; }
@keyframes vc-spin { to { transform:rotate(360deg); } }

.vc-trust-row { display:flex; align-items:center; justify-content:center; gap:18px; flex-wrap:wrap; margin-bottom:18px; }
.vc-ti { font-size:10.5px; font-weight:500; color:var(--vc-text3); }

.vc-success-view { display:flex; flex-direction:column; align-items:center; text-align:center; padding:16px 0; }
.vc-suc-icon { width:68px; height:68px; background:var(--vc-green-lt); border-radius:50%; display:flex; align-items:center; justify-content:center; margin-bottom:14px; animation:vc-popIn .5s cubic-bezier(.34,1.56,.64,1) both; }
@keyframes vc-popIn { from{transform:scale(0);opacity:0} to{transform:scale(1);opacity:1} }
.vc-suc-icon svg { width:32px; height:32px; }
.vc-suc-title { font-size:20px; font-weight:800; color:var(--vc-text); letter-spacing:-.3px; margin-bottom:5px; }
.vc-suc-sub { font-size:13px; color:var(--vc-text2); max-width:280px; line-height:1.55; margin-bottom:22px; }
.vc-btn-access { width:100%; max-width:320px; height:50px; background:var(--vc-green); color:#fff; border:none; border-radius:13px; font-size:14px; font-weight:700; cursor:pointer; box-shadow:0 4px 20px rgba(29,158,117,.35); }
.vc-btn-access:hover { background:#168B65; transform:translateY(-1px); }

.vc-testimonial { background:var(--vc-bg); border:1px solid var(--vc-border); border-radius:13px; padding:14px 16px; margin-top:18px; }
.vc-t-q { font-size:28px; line-height:1; color:var(--vc-blue-mid); font-weight:900; margin-bottom:2px; }
.vc-t-txt { font-size:12px; color:var(--vc-text2); line-height:1.6; margin-bottom:9px; font-style:italic; }
.vc-t-auth { display:flex; align-items:center; gap:8px; }
.vc-t-av { width:26px; height:26px; border-radius:50%; background:var(--vc-blue); display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:700; color:#fff; flex-shrink:0; }
.vc-t-name { font-size:11.5px; font-weight:700; color:var(--vc-text); }
.vc-t-role { font-size:10px; color:var(--vc-text3); }
.vc-t-stars { margin-left:auto; font-size:11px; color:#FBBF24; }

@media (max-width:800px) {
  .vc-page { grid-template-columns:1fr; }
  .vc-left { padding:28px 24px; }
  .vc-right { padding:28px 20px; }
  .vc-qr-row { flex-direction:column; align-items:center; }
}
`;
