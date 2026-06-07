import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Store, Package, MessageCircle, Users, LayoutDashboard, CreditCard, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Logo } from "@/components/Logo";
import { StoreDataStep } from "@/components/onboarding/StoreDataStep";
import { FirstProductStep } from "@/components/onboarding/FirstProductStep";
import { PaymentStep } from "@/components/onboarding/PaymentStep";
import { PdvTourStep } from "@/components/onboarding/PdvTourStep";
import { TeamStep } from "@/components/onboarding/TeamStep";
import { WhatsappStep } from "@/components/onboarding/WhatsappStep";

export const Route = createFileRoute("/onboarding")({
  component: Onboarding,
});

type StepKey = "store_data" | "first_product" | "payment" | "pdv_tour" | "team" | "whatsapp";

const STEPS: { id: number; key: StepKey; title: string; icon: ReactNode; desc: string }[] = [
  { id: 1, key: "store_data",   title: "Dados da loja",        icon: <Store className="w-5 h-5" />,          desc: "Configure nome e informações" },
  { id: 2, key: "first_product",title: "Primeiros produtos",   icon: <Package className="w-5 h-5" />,        desc: "Cadastre 3 itens" },
  { id: 3, key: "payment",      title: "Formas de pagamento",  icon: <CreditCard className="w-5 h-5" />,     desc: "Selecione métodos" },
  { id: 4, key: "pdv_tour",     title: "Aprenda o PDV",        icon: <LayoutDashboard className="w-5 h-5" />,desc: "Primeira venda" },
  { id: 5, key: "team",         title: "Adicione sua equipe",  icon: <Users className="w-5 h-5" />,          desc: "Convide vendedores" },
  { id: 6, key: "whatsapp",     title: "Conectar WhatsApp",    icon: <MessageCircle className="w-5 h-5" />,  desc: "Ative automações" },
];

function Onboarding() {
  const [completed, setCompleted] = useState<StepKey[]>([]);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [tenant, setTenant] = useState<any>(null);
  const navigate = useNavigate();

  async function refresh(tenantId: string) {
    const { data: steps } = await supabase
      .from("onboarding_steps")
      .select("step")
      .eq("tenant_id", tenantId);
    if (steps) setCompleted(steps.map((s: any) => s.step as StepKey));
  }

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data: membership } = await supabase
        .from("tenant_members")
        .select("tenant_id, tenants(id, store_name, trial_ends_at, logo_url, whatsapp_phone, document, address, settings)")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (membership?.tenants) {
        setTenant(membership.tenants);
        refresh((membership.tenants as any).id);
      }
    })();
  }, []);

  const progress = Math.round((completed.length / 6) * 100);

  function handleStepComplete(key: StepKey) {
    setCompleted((prev) => (prev.includes(key) ? prev : [...prev, key]));
    setActiveStep(null);
    toast.success("Etapa concluída!");
    // Auto-advance to next pending
    setTimeout(() => {
      const next = STEPS.find((s) => !completed.includes(s.key) && s.key !== key);
      if (next) setActiveStep(next.id);
    }, 500);
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col">
      <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6">
        <Logo height={40} />
        <div className="flex items-center gap-4">
          <Badge className="bg-amber-100 text-amber-800 font-bold px-3 py-1 rounded-full">
            ⏱️ {tenant?.trial_ends_at ? Math.max(0, Math.ceil((new Date(tenant.trial_ends_at).getTime() - Date.now()) / 86400000)) : 7} dias restantes
          </Badge>
          <Button onClick={() => navigate({ to: "/app" })} className="bg-blue-600 text-white rounded-full px-6 font-bold">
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
                const next = STEPS.find((s) => !completed.includes(s.key));
                if (next) setActiveStep(next.id);
                else navigate({ to: "/app" });
              }}
              className="bg-blue-600 text-white px-8 py-6 rounded-xl font-black"
            >
              {completed.length === 6 ? "Ir para o app →" : "Começar próxima etapa →"}
            </Button>
          </div>
        </main>

        <aside className="w-[320px] bg-white border-l border-slate-200 p-6 overflow-y-auto">
          <h2 className="font-black text-lg mb-1">🎯 Configuração inicial</h2>
          <div className="text-blue-600 font-black text-sm mb-4">{completed.length}/6</div>
          <Progress value={progress} className="h-1 mb-8" />

          <div className="space-y-3">
            {STEPS.map((s) => {
              const isDone = completed.includes(s.key);
              const isActive = activeStep === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveStep(s.id)}
                  className={cn(
                    "w-full text-left p-4 rounded-xl border-2 flex items-center gap-4 transition-all",
                    isDone
                      ? "border-green-500 bg-green-50"
                      : isActive
                      ? "border-blue-600 bg-blue-50"
                      : "border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center font-black shrink-0",
                      isDone
                        ? "bg-green-500 text-white"
                        : isActive
                        ? "bg-blue-600 text-white"
                        : "border-2 border-slate-300 text-slate-400"
                    )}
                  >
                    {isDone ? <Check className="w-4 h-4" /> : s.id}
                  </div>
                  <div className="min-w-0">
                    <div className="font-black text-sm">{s.title}</div>
                    <div className="text-[10px] font-bold text-slate-400">{s.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {STEPS.map((step) => (
        <Dialog
          key={step.id}
          open={activeStep === step.id}
          onOpenChange={(open) => !open && setActiveStep(null)}
        >
          <DialogContent className="max-w-2xl rounded-3xl p-0 max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader className="px-8 pt-8 pb-2">
              <Badge className="bg-blue-50 text-blue-700 font-black uppercase tracking-widest w-fit">
                {`Passo ${step.id} de 6`}
              </Badge>
              <DialogTitle className="font-black text-2xl mt-2">{step.title}</DialogTitle>
              <DialogDescription className="text-slate-500 font-medium">
                {step.desc}
              </DialogDescription>
            </DialogHeader>

            <div className="px-8 pb-8 overflow-y-auto flex-1">
              {step.key === "store_data" && tenant ? (
                <StoreDataStep
                  tenantId={tenant.id}
                  initial={tenant}
                  onComplete={async () => { await refresh(tenant.id); handleStepComplete("store_data"); }}
                />
              ) : step.key === "first_product" && tenant ? (
                <FirstProductStep
                  tenantId={tenant.id}
                  onComplete={async () => { await refresh(tenant.id); handleStepComplete("first_product"); }}
                />
              ) : step.key === "payment" && tenant ? (
                <PaymentStep
                  tenantId={tenant.id}
                  onComplete={async () => { await refresh(tenant.id); handleStepComplete("payment"); }}
                />
              ) : step.key === "pdv_tour" && tenant ? (
                <PdvTourStep
                  tenantId={tenant.id}
                  onComplete={async () => {
                    await supabase
                      .from("onboarding_steps")
                      .upsert({ tenant_id: tenant.id, step: "pdv_tour" }, { onConflict: "tenant_id,step" });
                    await refresh(tenant.id);
                    handleStepComplete("pdv_tour");
                  }}
                />
              ) : step.key === "team" && tenant ? (
                <TeamStep
                  tenantId={tenant.id}
                  onComplete={async () => { await refresh(tenant.id); handleStepComplete("team"); }}
                />
              ) : step.key === "whatsapp" && tenant ? (
                <WhatsappStep
                  tenantId={tenant.id}
                  tenant={tenant}
                  onComplete={async () => { await refresh(tenant.id); handleStepComplete("whatsapp"); }}
                />
              ) : null}

            </div>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}
