/**
 * VENDY360-DOC — Onboarding
 * Arquivo: src/routes/onboarding.tsx
 *
 * Wizard inicial pós-cadastro: dados da loja, primeiro produto, equipe, WhatsApp, tour do PDV e pagamento.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Store,
  Package,
  MessageCircle,
  Users,
  LayoutDashboard,
  CreditCard,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
// canvas-confetti é importado sob demanda no efeito de celebração para não pesar no bundle inicial.
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Logo } from "@/components/Logo";
import { StoreDataStep } from "@/components/onboarding/StoreDataStep";
import { FirstProductStep } from "@/components/onboarding/FirstProductStep";
import { PaymentStep } from "@/components/onboarding/PaymentStep";
import { PdvTourStep } from "@/components/onboarding/PdvTourStep";
import { TeamStep } from "@/components/onboarding/TeamStep";
import { WhatsappStep } from "@/components/onboarding/WhatsappStep";
import { logOnboardingEvent } from "@/lib/onboarding-metrics.functions";
import {
  ONBOARDING_STEP_KEYS,
  onboardingActiveStepKey,
  onboardingSkippedStepsKey,
  hasOnboardingDraft,
  type OnboardingStepKey,
} from "@/lib/onboarding-progress";
import { getOnboardingPhases, syncOnboardingPhases } from "@/lib/onboarding-phases";

export const Route = createFileRoute("/onboarding")({
  validateSearch: (s: Record<string, unknown>) => ({
    phase: typeof s.phase === "string" ? s.phase : undefined,
  }),
  beforeLoad: async () => {
    if (typeof window === "undefined") return;

    const sessionResult = await supabase.auth.getSession();
    const session = sessionResult?.data?.session ?? null;
    if (!session) return;

    const { data: membership } = await supabase
      .from("tenant_members")
      .select("tenant_id, tenants(trial_ends_at, settings)")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    const tenant = Array.isArray((membership as any)?.tenants)
      ? (membership as any).tenants[0]
      : (membership as any)?.tenants;
    const settings = tenant?.settings && typeof tenant.settings === "object" ? tenant.settings : {};
    const requiresPayment = settings.payment_required === true || settings.signup_mode === "pagar";
    if (!requiresPayment) throw redirect({ to: "/app/primeiros-passos" as never });

    const now = Date.now();
    const trialAtivo = !!(tenant?.trial_ends_at && new Date(tenant.trial_ends_at).getTime() > now);
    const { data: subscriptions } = await supabase
      .from("subscriptions")
      .select("status, current_period_end")
      .eq("tenant_id", membership?.tenant_id ?? "")
      .order("created_at", { ascending: false })
      .limit(3);
    const subAtiva = (subscriptions ?? []).some(
      (sub: any) =>
        ["active", "trialing"].includes(sub.status) ||
        (sub.status === "canceling" &&
          sub.current_period_end &&
          new Date(sub.current_period_end).getTime() > now),
    );

    if (!subAtiva && !trialAtivo) {
      throw redirect({
        to: "/checkout",
        search: { plano: settings.selected_plan ?? "profissional", ciclo: undefined },
      });
    }
    // Primeiro uso agora é o checklist dentro do app (prancha "PrimeiroUso")
    throw redirect({ to: "/app/primeiros-passos" as never });
  },
  component: Onboarding,
});

type StepKey = OnboardingStepKey;

const STEPS: { id: number; key: StepKey; title: string; icon: ReactNode; desc: string }[] = [
  {
    id: 1,
    key: "store_data",
    title: "Dados da loja",
    icon: <Store className="w-5 h-5" />,
    desc: "Configure nome e informações",
  },
  {
    id: 2,
    key: "first_product",
    title: "Primeiros produtos",
    icon: <Package className="w-5 h-5" />,
    desc: "Cadastre 3 itens",
  },
  {
    id: 3,
    key: "payment",
    title: "Formas de pagamento",
    icon: <CreditCard className="w-5 h-5" />,
    desc: "Selecione métodos",
  },
  {
    id: 4,
    key: "pdv_tour",
    title: "Aprenda o PDV",
    icon: <LayoutDashboard className="w-5 h-5" />,
    desc: "Primeira venda",
  },
  {
    id: 5,
    key: "team",
    title: "Adicione sua equipe",
    icon: <Users className="w-5 h-5" />,
    desc: "Convide vendedores",
  },
  {
    id: 6,
    key: "whatsapp",
    title: "Conectar WhatsApp",
    icon: <MessageCircle className="w-5 h-5" />,
    desc: "Ative automações",
  },
];

function Onboarding() {
  const [completed, setCompleted] = useState<StepKey[]>([]);
  const [skipped, setSkipped] = useState<StepKey[]>([]);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [tenant, setTenant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const celebratedRef = useRef(false);
  const advanceStepTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup defensivo: cancela timeout de avanço de etapa ao desmontar.
  useEffect(() => {
    return () => {
      if (advanceStepTimeoutRef.current) clearTimeout(advanceStepTimeoutRef.current);
    };
  }, []);
  const trackEvent = useServerFn(logOnboardingEvent);
  const navigate = useNavigate();

  function track(
    event: "step_started" | "step_completed" | "step_skipped" | "onboarding_completed",
    step?: StepKey,
  ) {
    if (!tenant?.id) return;
    trackEvent({ data: { tenantId: tenant.id, event, step } }).catch(() => {});
  }

  async function refresh(tenantId: string) {
    const { data: steps } = await supabase
      .from("onboarding_steps")
      .select("step")
      .eq("tenant_id", tenantId);
    const next = (steps ?? [])
      .map((s: any) => s.step as StepKey)
      .filter((step: StepKey) => ONBOARDING_STEP_KEYS.includes(step));
    setCompleted(next);
    return next;
  }

  useEffect(() => {
    (async () => {
      const sessionResult = await supabase.auth.getSession();
      const session = sessionResult?.data?.session ?? null;
      if (!session) {
        setLoading(false);
        return;
      }
      const { data: membership } = await supabase
        .from("tenant_members")
        .select(
          "tenant_id, tenants(id, store_name, trial_ends_at, logo_url, whatsapp_phone, document, address, settings)",
        )
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (membership?.tenants) {
        const currentTenant = membership.tenants as any;
        const tenantId = currentTenant.id;
        setTenant(currentTenant);
        const done = await refresh(tenantId);

        // Preferir estado persistido no banco (onboarding_phases); fallback para localStorage.
        const phases = await getOnboardingPhases(tenantId);
        const dbSkipped = (phases?.skipped_steps ?? []).filter((s): s is StepKey =>
          ONBOARDING_STEP_KEYS.includes(s as StepKey),
        );
        const lsSkipped = JSON.parse(
          window.localStorage.getItem(onboardingSkippedStepsKey(tenantId)) || "[]",
        ).filter((step: StepKey) => ONBOARDING_STEP_KEYS.includes(step));
        const storedSkipped: StepKey[] = dbSkipped.length ? dbSkipped : lsSkipped;

        const dbActive = phases?.active_step
          ? (STEPS.find((s) => s.key === phases.active_step)?.id ?? 0)
          : 0;
        const savedActive =
          dbActive || Number(window.localStorage.getItem(onboardingActiveStepKey(tenantId)) || "0");
        const draftStep = STEPS.find(
          (s) => hasOnboardingDraft(tenantId, s.key) && !done.includes(s.key),
        );
        const resumedStep = STEPS.find(
          (s) => s.id === savedActive && !done.includes(s.key) && !storedSkipped.includes(s.key),
        );
        const nextStep =
          resumedStep ??
          draftStep ??
          STEPS.find((s) => !done.includes(s.key) && !storedSkipped.includes(s.key));
        setSkipped(storedSkipped);
        if (nextStep) setActiveStep(nextStep.id);
      }
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!tenant?.id || activeStep === null) return;
    window.localStorage.setItem(onboardingActiveStepKey(tenant.id), String(activeStep));
  }, [activeStep, tenant?.id]);

  const effectiveDone = new Set([...completed, ...skipped]);
  const progress = Math.round((completed.length / 6) * 100);
  const activeStepConfig = STEPS.find((step) => step.id === activeStep) ?? null;

  useEffect(() => {
    if (effectiveDone.size >= STEPS.length && !celebratedRef.current && tenant?.id) {
      celebratedRef.current = true;
      void (async () => {
        const { default: confetti } = await import("canvas-confetti");
        const fire = (ratio: number, opts: Record<string, unknown>) =>
          confetti({
            particleCount: Math.floor(200 * ratio),
            spread: 70,
            origin: { y: 0.7 },
            ...opts,
          });
        fire(0.25, { startVelocity: 55 });
        fire(0.2, { spread: 60 });
        fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
        fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
        fire(0.1, { spread: 120, startVelocity: 45 });
      })();
      toast.success("🎉 Onboarding completo! Sua loja está pronta.");
      track("onboarding_completed");
    }
  }, [effectiveDone.size, tenant?.id]);

  function handleStepComplete(key: StepKey) {
    const nextCompleted = completed.includes(key) ? completed : [...completed, key];
    const nextSkipped = skipped.filter((step) => step !== key);
    setCompleted(nextCompleted);
    setSkipped(nextSkipped);
    if (tenant?.id) {
      window.localStorage.setItem(
        onboardingSkippedStepsKey(tenant.id),
        JSON.stringify(nextSkipped),
      );
      const next = STEPS.find(
        (s) => !nextCompleted.includes(s.key) && !nextSkipped.includes(s.key),
      );
      syncOnboardingPhases(tenant.id, nextCompleted, nextSkipped, next?.key ?? null).catch(
        () => {},
      );
    }
    toast.success("Etapa concluída!");
    track("step_completed", key);
    if ([...nextCompleted, ...nextSkipped].length >= STEPS.length && tenant?.id) {
      supabase
        .from("tenants")
        .update({ onboarding_completed_at: new Date().toISOString() })
        .eq("id", tenant.id);
    }
    advanceStepTimeoutRef.current = setTimeout(() => {
      const next = STEPS.find(
        (s) => !nextCompleted.includes(s.key) && !nextSkipped.includes(s.key),
      );
      setActiveStep(next?.id ?? null);
    }, 500);
  }

  function handleStepSkip(key: StepKey) {
    const nextSkipped = skipped.includes(key) ? skipped : [...skipped, key];
    setSkipped(nextSkipped);
    if (tenant?.id) {
      window.localStorage.setItem(
        onboardingSkippedStepsKey(tenant.id),
        JSON.stringify(nextSkipped),
      );
      const next = STEPS.find((s) => !completed.includes(s.key) && !nextSkipped.includes(s.key));
      syncOnboardingPhases(tenant.id, completed, nextSkipped, next?.key ?? null).catch(() => {});
      if ([...completed, ...nextSkipped].length >= STEPS.length) {
        supabase
          .from("tenants")
          .update({ onboarding_completed_at: new Date().toISOString() })
          .eq("id", tenant.id);
      }
    }
    toast.info("Etapa pulada. Você pode voltar nela depois.");
    track("step_skipped", key);
    const next = STEPS.find((s) => !completed.includes(s.key) && !nextSkipped.includes(s.key));
    setActiveStep(next?.id ?? null);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center font-black text-slate-400">
        Carregando onboarding...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col">
      <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6">
        <Logo height={40} />
        <div className="flex items-center gap-4">
          <Badge className="bg-amber-100 text-amber-800 font-bold px-3 py-1 rounded-full">
            ⏱️{" "}
            {tenant?.trial_ends_at
              ? Math.max(
                  0,
                  Math.ceil((new Date(tenant.trial_ends_at).getTime() - Date.now()) / 86400000),
                )
              : 7}{" "}
            dias restantes
          </Badge>
          <Button
            onClick={() => navigate({ to: "/app" })}
            className="bg-blue-600 text-white rounded-full px-6 font-bold"
          >
            Ir para o app →
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 p-8 overflow-y-auto">
          <h1 className="text-3xl font-black text-slate-900 mb-2">
            Bem-vinda, {tenant?.store_name || "Loja"}! 👋
          </h1>
          <p className="text-slate-500 font-bold mb-8">
            Complete o onboarding ao lado para liberar todas as funcionalidades.
          </p>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mb-8">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-lg">🚀 Configure sua loja em poucos minutos</h3>
              <span className="font-black text-2xl text-blue-600">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-slate-400 text-sm font-bold mt-2">
              {completed.length} de 6 etapas concluídas
              {skipped.length ? ` · ${skipped.length} pulada(s)` : ""}
            </p>
          </div>

          <div className="mt-8 bg-white rounded-3xl border border-slate-200 p-12 flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mb-6">
              <Store className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black">Sua loja está quase pronta!</h2>
            <p className="text-slate-500 font-bold mt-2 mb-8">
              Clique em uma das etapas ao lado para começar.
            </p>
            <Button
              onClick={() => {
                const next = STEPS.find((s) => !effectiveDone.has(s.key));
                if (next) setActiveStep(next.id);
                else navigate({ to: "/app" });
              }}
              className="bg-blue-600 text-white px-8 py-6 rounded-xl font-black"
            >
              {effectiveDone.size === 6 ? "Ir para o app →" : "Continuar próxima etapa →"}
            </Button>
          </div>
        </main>

        <aside className="w-[320px] bg-white border-l border-slate-200 p-6 overflow-y-auto">
          <h2 className="font-black text-lg mb-1">🎯 Configuração inicial</h2>
          <div className="text-blue-600 font-black text-sm mb-4">{completed.length}/6</div>
          <Progress value={progress} className="h-1 mb-8" />

          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {STEPS.map((s, idx) => {
                const isDone = completed.includes(s.key);
                const isSkipped = skipped.includes(s.key);
                const hasDraft = tenant?.id ? hasOnboardingDraft(tenant.id, s.key) : false;
                const isActive = activeStep === s.id;
                return (
                  <motion.button
                    layout
                    key={s.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.04 }}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => {
                      setActiveStep(s.id);
                      if (!isDone) track("step_started", s.key);
                    }}
                    className={cn(
                      "w-full text-left p-4 rounded-xl border-2 flex items-center gap-4 transition-colors",
                      isDone
                        ? "border-green-500 bg-green-50"
                        : isSkipped
                          ? "border-amber-300 bg-amber-50"
                          : isActive
                            ? "border-blue-600 bg-blue-50"
                            : "border-slate-200 hover:border-slate-300",
                    )}
                  >
                    <div
                      className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center font-black shrink-0",
                        isDone
                          ? "bg-green-500 text-white"
                          : isSkipped
                            ? "bg-amber-400 text-white"
                            : isActive
                              ? "bg-blue-600 text-white"
                              : "border-2 border-slate-300 text-slate-400",
                      )}
                    >
                      {isDone ? <Check className="w-4 h-4" /> : isSkipped ? "↷" : s.id}
                    </div>
                    <div className="min-w-0">
                      <div className="font-black text-sm flex items-center gap-2">
                        {s.title}
                        {hasDraft && !isDone && (
                          <span className="text-[9px] text-blue-600">rascunho</span>
                        )}
                      </div>
                      <div className="text-[10px] font-bold text-slate-400">
                        {isSkipped ? "Pulada — retome quando quiser" : s.desc}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </aside>
      </div>

      {activeStepConfig ? (
        <Dialog
          key={activeStepConfig.id}
          open={true}
          onOpenChange={(open) => {
            if (!open) {
              setActiveStep(null);
              if (tenant?.id) window.localStorage.removeItem(onboardingActiveStepKey(tenant.id));
            }
          }}
        >
          <DialogContent className="max-w-2xl rounded-3xl p-0 max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader className="px-8 pt-8 pb-2">
              <div className="flex items-center justify-between gap-3">
                <Badge className="bg-blue-50 text-blue-700 font-black uppercase tracking-widest w-fit">
                  {`Passo ${activeStepConfig.id} de 6`}
                </Badge>
                {!completed.includes(activeStepConfig.key) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleStepSkip(activeStepConfig.key)}
                    className="text-xs font-bold text-slate-500"
                  >
                    Pular etapa
                  </Button>
                )}
              </div>
              <DialogTitle className="font-black text-2xl mt-2">
                {activeStepConfig.title}
              </DialogTitle>
              <DialogDescription className="text-slate-500 font-medium">
                {activeStepConfig.desc}
              </DialogDescription>
            </DialogHeader>

            <div className="px-8 pb-8 overflow-y-auto flex-1">
              {activeStepConfig.key === "store_data" && tenant ? (
                <StoreDataStep
                  tenantId={tenant.id}
                  initial={tenant}
                  onComplete={async () => {
                    await refresh(tenant.id);
                    handleStepComplete("store_data");
                  }}
                />
              ) : activeStepConfig.key === "first_product" && tenant ? (
                <FirstProductStep
                  tenantId={tenant.id}
                  onComplete={async () => {
                    await refresh(tenant.id);
                    handleStepComplete("first_product");
                  }}
                />
              ) : activeStepConfig.key === "payment" && tenant ? (
                <PaymentStep
                  tenantId={tenant.id}
                  onComplete={async () => {
                    await refresh(tenant.id);
                    handleStepComplete("payment");
                  }}
                />
              ) : activeStepConfig.key === "pdv_tour" && tenant ? (
                <PdvTourStep
                  tenantId={tenant.id}
                  onComplete={async () => {
                    await supabase
                      .from("onboarding_steps")
                      .upsert(
                        { tenant_id: tenant.id, step: "pdv_tour" },
                        { onConflict: "tenant_id,step" },
                      );
                    await refresh(tenant.id);
                    handleStepComplete("pdv_tour");
                  }}
                />
              ) : activeStepConfig.key === "team" && tenant ? (
                <TeamStep
                  tenantId={tenant.id}
                  onComplete={async () => {
                    await refresh(tenant.id);
                    handleStepComplete("team");
                  }}
                />
              ) : activeStepConfig.key === "whatsapp" && tenant ? (
                <WhatsappStep
                  tenantId={tenant.id}
                  tenant={tenant}
                  onComplete={async () => {
                    await refresh(tenant.id);
                    handleStepComplete("whatsapp");
                  }}
                />
              ) : null}
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
