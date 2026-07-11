/**
 * VENDY360-DOC — Checkout de assinatura
 * Arquivo: src/routes/checkout.tsx
 *
 * Exibe planos e inicia sessão de pagamento Stripe/Asaas para conversão pós-trial.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from '@stripe/react-stripe-js';
import { Logo } from '@/components/Logo';
import { PaymentTestModeBanner } from '@/components/PaymentTestModeBanner';
import { getStripe, getStripeEnvironment } from '@/lib/stripe';
import { createCheckoutSession } from '@/lib/payments.functions';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

type PlanKey = 'starter' | 'pro' | 'emp';
type Cycle = 'mensal' | 'anual';

const planos: Record<PlanKey, { nome: string; sub: string; mensal: number; anual: number; anualTotal: number; feats: string[] }> = {
  starter: {
    nome: 'Starter',
    sub: 'até 3 usuários · sem Z-API',
    mensal: 129.9,
    anual: 103.92,
    anualTotal: 1246.8,
    feats: [
      '<strong>PDV completo</strong> com múltiplas formas',
      'Estoque e variantes por grade',
      'CRM básico de clientes',
      'Financeiro e contas a receber',
      'Boletos automáticos (30/mês)',
      'Portal do contador',
      'Alertas fiscais automáticos',
    ],
  },
  pro: {
    nome: 'Profissional',
    sub: 'até 5 usuários · Z-API incluída',
    mensal: 249.9,
    anual: 199.92,
    anualTotal: 2399.04,
    feats: [
      '<strong>PDV completo</strong> com múltiplas formas',
      '<strong>Z-API WhatsApp</strong> da loja inclusa',
      '<strong>Lu-Bot IA</strong> de atendimento automático',
      'CRM completo + Fidelidade + Malinha',
      'RH completo · Ponto · Folha de pagamento',
      'Boletos automáticos ilimitados (Asaas)',
    ],
  },
  emp: {
    nome: 'Empresarial',
    sub: 'usuários ilimitados · multi-loja',
    mensal: 399.9,
    anual: 319.92,
    anualTotal: 3839.04,
    feats: [
      '<strong>Tudo do Profissional</strong>',
      '<strong>Multi-loja</strong> com dashboard consolidado',
      '<strong>Central IA</strong> — insights e previsões',
      'API + Webhooks para integrações',
      'Gerente de conta dedicado',
      'SLA prioritário e suporte VIP',
    ],
  },
};

const PRICE_IDS: Record<PlanKey, Record<Cycle, string>> = {
  starter: { mensal: 'starter_monthly_once', anual: 'starter_annual_once' },
  pro: { mensal: 'pro_monthly_once', anual: 'pro_annual_once' },
  emp: { mensal: 'emp_monthly_once', anual: 'emp_annual_once' },
};

const fmt = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const aliasToKey = (s?: string): PlanKey => {
  const v = (s || '').toLowerCase();
  if (v === 'starter') return 'starter';
  if (v === 'empresarial' || v === 'emp' || v === 'enterprise') return 'emp';
  return 'pro';
};

const keyToCadastroPlan = (p: PlanKey) => (p === 'pro' ? 'profissional' : p === 'emp' ? 'empresarial' : 'starter');

export const Route = createFileRoute('/checkout')({
  validateSearch: (s: Record<string, unknown>) => ({
    plano: typeof s.plano === 'string' ? s.plano : undefined,
    ciclo: typeof s.ciclo === 'string' ? s.ciclo : undefined,
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const search = useSearch({ from: '/checkout' });
  const navigate = useNavigate();
  const [plan, setPlan] = useState<PlanKey>(aliasToKey(search.plano));
  const [cycle, setCycle] = useState<Cycle>(search.ciclo === 'anual' ? 'anual' : 'mensal');
  const [showCheckout, setShowCheckout] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preparingAccount, setPreparingAccount] = useState(true);
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setPreparingAccount(true);
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        if (!cancelled) setPreparingAccount(false);
        return;
      }

      const authUser = data.user;
      const meta = (authUser.user_metadata ?? {}) as Record<string, any>;
      const selectedPlan = typeof meta.selected_plan === 'string' ? meta.selected_plan : keyToCadastroPlan(aliasToKey(search.plano));

      const { data: membership } = await supabase
        .from('tenant_members')
        .select('tenant_id, tenants(id, trial_ends_at, settings)')
        .eq('user_id', authUser.id)
        .limit(1)
        .maybeSingle();

      if (!membership?.tenant_id && meta.signup_mode === 'pagar' && typeof meta.store_name === 'string') {
        const address = meta.address && typeof meta.address === 'object' ? meta.address : {};
        const segments = Array.isArray(meta.segments) ? meta.segments : ['moda'];
        const { error } = await supabase.rpc('create_tenant_for_signup', {
          _store_name: meta.store_name,
          _document: typeof meta.document === 'string' ? meta.document : '',
          _plan: selectedPlan,
          _segments: segments,
          _address: { ...address, start_trial: false },
          _email: authUser.email ?? '',
        });
        if (error && !error.message?.includes('já possui uma loja vinculada')) {
          toast.error(error.message || 'Não foi possível preparar sua conta para pagamento.');
        }
      }

      const tenant = Array.isArray((membership as any)?.tenants) ? (membership as any).tenants[0] : (membership as any)?.tenants;
      const settings = tenant?.settings && typeof tenant.settings === 'object' ? tenant.settings : {};
      if (membership?.tenant_id && (settings.payment_required === true || settings.signup_mode === 'pagar') && tenant?.trial_ends_at) {
        await supabase
          .from('tenants')
          .update({ trial_ends_at: null, status: 'suspended' })
          .eq('id', membership.tenant_id);
      }

      if (!cancelled) {
        setUser({ id: authUser.id, email: authUser.email ?? undefined });
        setPreparingAccount(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [search.plano]);

  // Resetar checkout ao trocar plano/ciclo
  useEffect(() => {
    setShowCheckout(false);
  }, [plan, cycle]);

  const p = planos[plan];
  const price = cycle === 'mensal' ? p.mensal : p.anual;
  const ecoVal = p.mensal * 12 - p.anualTotal;
  const priceId = PRICE_IDS[plan][cycle];

  const fetchClientSecret = useMemo(
    () => async (): Promise<string> => {
      if (!user) throw new Error('Você precisa estar logado para assinar.');
      const result = await createCheckoutSession({
        data: {
          priceId,
          customerEmail: user.email,
          userId: user.id,
          returnUrl: `${window.location.origin}/onboarding?paid=1&session_id={CHECKOUT_SESSION_ID}`,
          environment: getStripeEnvironment(),
        },
      });
      if ('error' in result) throw new Error(result.error);
      if (!result.clientSecret) throw new Error('Falha ao criar sessão de pagamento.');
      return result.clientSecret;
    },
    // showCheckout incluído para garantir nova session quando reabrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [priceId, user?.id, user?.email, showCheckout],
  );

  const iniciarPagamento = async () => {
    if (preparingAccount) {
      toast.info('Preparando sua conta para pagamento. Aguarde um instante.');
      return;
    }
    if (!user) {
      toast.error('Você precisa estar logado. Redirecionando...');
      setTimeout(() => navigate({ to: '/login' }), 800);
      return;
    }
    setLoading(true);
    try {
      setShowCheckout(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{CSS}</style>
      <PaymentTestModeBanner />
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
              <span className="vc-lp-v">{price.toFixed(2).split('.')[0]}</span>
              <span className="vc-lp-ct">,{price.toFixed(2).split('.')[1]}</span>
              <span className="vc-lp-p">/mês</span>
            </div>
            <div className="vc-l-bill">
              {cycle === 'anual' ? `pagamento único · R$ ${fmt(p.anualTotal)} · acesso por 365 dias` : `pagamento único · acesso por 30 dias`}
            </div>
            {cycle === 'anual' && (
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
          <div className="vc-r-sub">Escolha seu plano e ciclo, depois preencha o pagamento abaixo</div>

          {!showCheckout && (
            <>
              <div className="vc-sec-label">Plano</div>
              <div className="vc-plan-switcher">
                {(['starter', 'pro', 'emp'] as PlanKey[]).map((k) => (
                  <div key={k} className={`vc-plan-opt ${plan === k ? 'active' : ''}`} onClick={() => setPlan(k)}>
                    <div className="vc-po-name">{planos[k].nome}</div>
                    <div className="vc-po-price">R${fmt(planos[k].mensal)}/mês</div>
                  </div>
                ))}
              </div>

              <div className="vc-sec-label">Ciclo</div>
              <div className="vc-cycle-toggle">
                <div className={`vc-cycle-opt ${cycle === 'mensal' ? 'active' : ''}`} onClick={() => setCycle('mensal')}>
                  <div className="vc-co-lbl">Mensal</div>
                  <div className="vc-co-sub">Acesso por 30 dias</div>
                </div>
                <div className={`vc-cycle-opt ${cycle === 'anual' ? 'active' : ''}`} onClick={() => setCycle('anual')}>
                  <div className="vc-co-lbl">Anual</div>
                  <div className="vc-co-sub">Acesso por 365 dias</div>
                  <div className="vc-co-save">Economize 20%</div>
                </div>
              </div>

              <div className="vc-sec-label">Resumo</div>
              <div className="vc-summary">
                <div className="vc-sum-row">
                  <span className="vc-sum-lbl">Plano {p.nome} ({cycle})</span>
                  <span className="vc-sum-val">R$ {fmt(p.mensal)}</span>
                </div>
                {cycle === 'anual' && (
                  <div className="vc-sum-row disc">
                    <span className="vc-sum-lbl">Desconto anual (20%)</span>
                    <span className="vc-sum-val">− R$ {fmt(ecoVal)}</span>
                  </div>
                )}
                <div className="vc-sum-row total">
                  <span className="vc-sum-lbl">{cycle === 'anual' ? 'Total/ano' : 'Total/mês'}</span>
                  <span className="vc-sum-val">R$ {fmt(cycle === 'anual' ? p.anualTotal : p.mensal)}</span>
                </div>
              </div>

              <button className={`vc-btn-pay ${loading ? 'loading' : ''}`} onClick={iniciarPagamento} disabled={loading || preparingAccount}>
                {!loading ? (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    <span>{preparingAccount ? 'Preparando pagamento...' : 'Continuar para pagamento'}</span>
                  </>
                ) : (
                  <div className="vc-spinner" />
                )}
              </button>
              <div className="vc-trust-row">
                <div className="vc-ti">🔒 Pagamento seguro</div>
                <div className="vc-ti">🛡 Dados protegidos</div>
                <div className="vc-ti">✕ Sem fidelidade</div>
              </div>
            </>
          )}

          {showCheckout && (
            <div className="vc-stripe-wrap">
              <div className="vc-stripe-topbar">
                <button className="vc-back-btn" onClick={() => setShowCheckout(false)} type="button">
                  <svg viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                  Alterar plano
                </button>
                <div className="vc-stripe-mini">
                  <span className="vc-sm-name">{p.nome}</span>
                  <span className="vc-sm-sep">·</span>
                  <span className="vc-sm-cycle">{cycle === 'anual' ? 'Anual' : 'Mensal'}</span>
                  <span className="vc-sm-price">R$ {fmt(cycle === 'anual' ? p.anualTotal : p.mensal)}</span>
                </div>
              </div>

              <VirtualCard total={`R$ ${fmt(cycle === 'anual' ? p.anualTotal : p.mensal)}`} />

              <div className="vc-stripe-mount">
                <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
                  <EmbeddedCheckout />
                </EmbeddedCheckoutProvider>
              </div>
              <div className="vc-stripe-trust">
                <span className="vc-ts-item"><span className="vc-ts-ico">🔒</span> SSL 256-bit</span>
                <span className="vc-ts-item"><span className="vc-ts-ico">🛡️</span> PCI-DSS Compliant</span>
                <span className="vc-ts-item"><span className="vc-ts-ico">✓</span> Cancele quando quiser</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/**
 * VirtualCard — camada puramente visual (decorativa) exibida ao lado/acima
 * do Stripe Embedded Checkout. NÃO captura nem lê dados reais do cartão
 * (impossível/inseguro com iframe da Stripe). Faz flip automático suave e
 * responde a hover / clique como micro-interação de confiança.
 */
function VirtualCard({ total }: { total: string }) {
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const id = window.setInterval(() => setFlipped((f) => !f), 6500);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="vc-card-stage" aria-hidden="true">
      <div
        className={`vc-card ${flipped ? 'is-flipped' : ''}`}
        onMouseEnter={() => setFlipped(true)}
        onMouseLeave={() => setFlipped(false)}
        onClick={() => setFlipped((f) => !f)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setFlipped((f) => !f); }}
      >
        {/* FRENTE */}
        <div className="vc-card-face vc-card-front">
          <div className="vc-card-shine" />
          <div className="vc-card-top">
            <span className="vc-card-brand-mark">PLATINUM</span>
            <span className="vc-card-contactless" title="Contactless">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M8.5 8.5a5 5 0 0 1 0 7" />
                <path d="M11.5 5.5a9 9 0 0 1 0 13" />
                <path d="M14.5 2.5a13 13 0 0 1 0 19" />
              </svg>
            </span>
          </div>
          <div className="vc-card-chip">
            <div className="vc-card-chip-lines" />
          </div>
          <div className="vc-card-number">
            <span>••••</span><span>••••</span><span>••••</span><span>••••</span>
          </div>
          <div className="vc-card-bottom">
            <div>
              <div className="vc-card-lbl">Titular</div>
              <div className="vc-card-val">NOME DO TITULAR</div>
            </div>
            <div>
              <div className="vc-card-lbl">Validade</div>
              <div className="vc-card-val">••/••</div>
            </div>
            <div className="vc-card-brand-logo">
              <span className="vc-brand-dot vc-brand-dot-a" />
              <span className="vc-brand-dot vc-brand-dot-b" />
            </div>
          </div>
          <div className="vc-card-total-pill">Total {total}</div>
        </div>
        {/* VERSO */}
        <div className="vc-card-face vc-card-back">
          <div className="vc-card-magstripe" />
          <div className="vc-card-cvv-row">
            <div className="vc-card-cvv-strip" />
            <div className="vc-card-cvv-box">•••</div>
          </div>
          <div className="vc-card-back-note">Pagamento processado com segurança pela Stripe</div>
        </div>
      </div>
      <div className="vc-card-seals">
        <div className="vc-seal">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>
          <div><strong>SSL 256-bit</strong><span>Conexão criptografada</span></div>
        </div>
        <div className="vc-seal">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
          <div><strong>PCI-DSS</strong><span>Padrão bancário</span></div>
        </div>
      </div>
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
@media (max-width: 960px) {
  .vc-page { grid-template-columns: 1fr; }
  .vc-left { padding: 22px 20px 24px; }
  .vc-l-plan-name { font-size: 22px; }
  .vc-lp-v { font-size: 34px; }
  .vc-l-features { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; }
  .vc-l-sec { padding-top: 10px; }
  .vc-right { padding: 24px 18px 40px; border-left: none; border-top: 1px solid var(--vc-border); }
  .vc-r-steps { margin-bottom: 20px; }
  .vc-r-title { font-size: 19px; }
  .vc-plan-switcher { flex-wrap: wrap; }
  .vc-plan-opt { min-width: calc(33% - 5px); }
}
@media (max-width: 480px) {
  .vc-l-features { grid-template-columns: 1fr; }
  .vc-right { padding: 20px 14px 32px; }
  .vc-btn-pay { height: 50px; font-size: 13.5px; }
  .vc-trust-row { flex-wrap: wrap; gap: 10px; }
}
.vc-left { background:linear-gradient(150deg,#0A1F5C 0%,#1240B8 55%,#1A56DB 100%); padding:36px 32px; display:flex; flex-direction:column; position:relative; overflow:hidden; color:#fff; }
.vc-grid-bg { position:absolute; inset:0; background-image:linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px); background-size:48px 48px; pointer-events:none; }
.vc-l-logo { display:flex; align-items:center; gap:10px; margin-bottom:32px; position:relative; z-index:1; }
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

.vc-btn-pay { width:100%; height:54px; border:none; border-radius:12px; background:linear-gradient(135deg, var(--vc-blue), var(--vc-blue-dk)); color:#fff; font-size:14px; font-weight:800; display:flex; align-items:center; justify-content:center; gap:8px; cursor:pointer; transition:transform .15s, box-shadow .15s; box-shadow:0 8px 24px rgba(26,86,219,.25); }
.vc-btn-pay:hover { transform:translateY(-1px); box-shadow:0 12px 32px rgba(26,86,219,.35); }
.vc-btn-pay:disabled { opacity:.6; cursor:not-allowed; }
.vc-btn-pay svg { width:16px; height:16px; stroke:#fff; }
.vc-spinner { width:18px; height:18px; border:2.5px solid rgba(255,255,255,.3); border-top-color:#fff; border-radius:50%; animation:vc-spin .8s linear infinite; }
@keyframes vc-spin { to { transform: rotate(360deg); } }

.vc-trust-row { display:flex; justify-content:center; gap:18px; margin-top:14px; font-size:10px; color:var(--vc-text3); font-weight:600; }
.vc-ti { display:flex; align-items:center; gap:3px; }

.vc-stripe-wrap { margin-top: 4px; display:flex; flex-direction:column; gap:14px; }
.vc-stripe-topbar { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; background:linear-gradient(135deg,var(--vc-blue-lt),#fff); border:1px solid var(--vc-border); border-radius:12px; padding:10px 12px; }
.vc-back-btn { display:inline-flex; align-items:center; gap:6px; background:#fff; border:1.5px solid var(--vc-border); color:var(--vc-text2); padding:7px 12px; border-radius:9px; font-size:12px; font-weight:700; cursor:pointer; transition:all .15s; }
.vc-back-btn svg { width:14px; height:14px; stroke:currentColor; }
.vc-back-btn:hover { border-color:var(--vc-blue); color:var(--vc-blue); background:var(--vc-blue-lt); }
.vc-stripe-mini { display:flex; align-items:center; gap:8px; font-size:12px; color:var(--vc-text2); font-weight:600; }
.vc-sm-name { color:var(--vc-text); font-weight:800; }
.vc-sm-sep { color:var(--vc-text3); }
.vc-sm-price { background:var(--vc-blue); color:#fff; padding:3px 10px; border-radius:20px; font-weight:800; font-size:11.5px; margin-left:4px; }
.vc-stripe-mount { background:transparent; border:none; border-radius:12px; padding:0; min-height:560px; }
.vc-stripe-mount iframe { border-radius: 12px; }
.vc-stripe-trust { display:flex; justify-content:center; gap:16px; font-size:10.5px; color:var(--vc-text3); font-weight:600; flex-wrap:wrap; }
@media (max-width: 480px) {
  .vc-stripe-topbar { padding:8px 10px; }
  .vc-stripe-mini { font-size:11px; }
  .vc-sm-price { font-size:11px; padding:2px 8px; }

/* ===== Virtual Card (decorativo) ===== */
.vc-card-stage { display:flex; flex-direction:column; align-items:center; gap:14px; padding:18px 8px 6px; background:linear-gradient(160deg,#EEF4FF 0%,#F7FAFF 60%,#FFFFFF 100%); border:1px solid var(--vc-border); border-radius:18px; }
.vc-card { position:relative; width:min(360px, 92%); aspect-ratio: 1.586 / 1; perspective: 1400px; cursor:pointer; }
.vc-card .vc-card-face { position:absolute; inset:0; border-radius:18px; padding:20px 22px; color:#fff; backface-visibility:hidden; -webkit-backface-visibility:hidden; box-shadow:0 22px 50px -18px rgba(10,37,64,.55), 0 6px 14px -6px rgba(10,37,64,.35); transition: transform .75s cubic-bezier(.22,1,.36,1); overflow:hidden; }
.vc-card-front { background:linear-gradient(135deg,#123a6b 0%,#0a2540 100%); display:flex; flex-direction:column; justify-content:space-between; }
.vc-card-back { background:linear-gradient(135deg,#0a2540 0%,#123a6b 100%); transform: rotateY(180deg); display:flex; flex-direction:column; gap:14px; }
.vc-card.is-flipped .vc-card-front { transform: rotateY(-180deg); }
.vc-card.is-flipped .vc-card-back { transform: rotateY(0deg); }
.vc-card:not(.is-flipped) .vc-card-back { transform: rotateY(180deg); }
.vc-card-shine { position:absolute; inset:0; background:radial-gradient(120% 80% at 0% 0%, rgba(255,255,255,.18), transparent 55%), radial-gradient(80% 60% at 100% 100%, rgba(255,255,255,.08), transparent 60%); pointer-events:none; }
.vc-card-top { display:flex; justify-content:space-between; align-items:center; position:relative; z-index:1; }
.vc-card-brand-mark { font-size:11px; font-weight:800; letter-spacing:.22em; color:rgba(255,255,255,.85); }
.vc-card-contactless { width:22px; height:22px; color:rgba(255,255,255,.85); display:inline-flex; }
.vc-card-contactless svg { width:100%; height:100%; }
.vc-card-chip { position:relative; z-index:1; width:44px; height:32px; border-radius:6px; background:linear-gradient(135deg,#e8c76a 0%,#c99a2e 50%,#f2d98a 100%); box-shadow: inset 0 0 0 1px rgba(0,0,0,.15), 0 2px 4px rgba(0,0,0,.25); overflow:hidden; }
.vc-card-chip-lines { position:absolute; inset:5px 6px; background:
  linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.35)) 0 33% / 100% 1px no-repeat,
  linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.35)) 0 66% / 100% 1px no-repeat,
  linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.35)) 33% 0 / 1px 100% no-repeat,
  linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.35)) 66% 0 / 1px 100% no-repeat;
}
.vc-card-number { position:relative; z-index:1; display:flex; gap:14px; font-family:'Menlo','Consolas',monospace; font-size:19px; letter-spacing:2px; color:rgba(255,255,255,.92); text-shadow:0 1px 0 rgba(0,0,0,.25); }
.vc-card-bottom { position:relative; z-index:1; display:flex; align-items:flex-end; justify-content:space-between; gap:12px; }
.vc-card-lbl { font-size:8.5px; letter-spacing:.14em; color:rgba(255,255,255,.55); text-transform:uppercase; margin-bottom:2px; font-weight:700; }
.vc-card-val { font-size:11.5px; font-weight:700; color:#fff; letter-spacing:.05em; }
.vc-card-brand-logo { position:relative; width:44px; height:26px; }
.vc-brand-dot { position:absolute; top:0; width:26px; height:26px; border-radius:50%; }
.vc-brand-dot-a { left:0; background:#eb001b; }
.vc-brand-dot-b { right:0; background:#f79e1b; mix-blend-mode:screen; }
.vc-card-total-pill { position:absolute; top:14px; right:14px; background:rgba(255,255,255,.14); border:1px solid rgba(255,255,255,.25); color:#fff; font-size:10px; font-weight:800; padding:3px 9px; border-radius:20px; z-index:2; backdrop-filter: blur(6px); display:none; }
.vc-card-magstripe { position:absolute; left:0; right:0; top:28px; height:42px; background:#000; }
.vc-card-cvv-row { display:flex; align-items:center; gap:10px; margin-top:82px; }
.vc-card-cvv-strip { flex:1; height:34px; background:repeating-linear-gradient(45deg,#e8e8e8,#e8e8e8 6px,#dadada 6px,#dadada 12px); border-radius:4px; }
.vc-card-cvv-box { width:60px; height:34px; background:#fff; color:#0a2540; font-weight:800; letter-spacing:3px; display:flex; align-items:center; justify-content:center; border-radius:4px; }
.vc-card-back-note { margin-top:auto; font-size:10.5px; color:rgba(255,255,255,.65); text-align:center; letter-spacing:.03em; }

.vc-card-seals { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; padding:0 8px 6px; }
.vc-seal { display:flex; align-items:center; gap:8px; background:#fff; border:1px solid var(--vc-border); border-radius:10px; padding:7px 12px; color:var(--vc-text2); box-shadow:0 2px 6px rgba(15,52,120,.06); }
.vc-seal svg { width:18px; height:18px; stroke:var(--vc-blue); flex-shrink:0; }
.vc-seal strong { display:block; font-size:11.5px; font-weight:800; color:var(--vc-text); line-height:1.1; }
.vc-seal span { display:block; font-size:9.5px; color:var(--vc-text3); }

.vc-ts-item { display:inline-flex; align-items:center; gap:5px; }
.vc-ts-ico { display:inline-flex; }

@media (prefers-reduced-motion: reduce) {
  .vc-card .vc-card-face { transition: none; }
}
@media (max-width: 480px) {
  .vc-card { width:100%; }
  .vc-card-number { font-size:16px; gap:10px; }
}
`;
