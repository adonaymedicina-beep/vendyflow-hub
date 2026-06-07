import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Store, Package, MessageCircle, Users, LayoutDashboard, CreditCard, Loader2, ArrowRight, X, ChevronRight, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/onboarding")({
  component: Onboarding,
});

const STEPS = [
  { id: 1, title: "Dados da loja", icon: <Store className="w-5 h-5" />, desc: "Configure nome e informações" },
  { id: 2, title: "Primeiros produtos", icon: <Package className="w-5 h-5" />, desc: "Cadastre 3 itens" },
  { id: 3, title: "Formas de pagamento", icon: <CreditCard className="w-5 h-5" />, desc: "Selecione métodos" },
  { id: 4, title: "Aprenda o PDV", icon: <LayoutDashboard className="w-5 h-5" />, desc: "Primeira venda" },
  { id: 5, title: "Adicione sua equipe", icon: <Users className="w-5 h-5" />, desc: "Convide vendedores" },
  { id: 6, title: "Conectar WhatsApp", icon: <MessageCircle className="w-5 h-5" />, desc: "Ative automações" },
];

function Onboarding() {
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [tenant, setTenant] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch tenant and progress
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const { data: membership } = await supabase
        .from("tenant_members")
        .select("tenant_id, tenants(id, store_name, trial_ends_at)")
        .eq("user_id", session.user.id)
        .single();

      if (membership?.tenants) {
        setTenant(membership.tenants);
        const { data: steps } = await supabase
          .from("onboarding_steps")
          .select("step")
          .eq("tenant_id", membership.tenants.id);
        
        if (steps) setCompletedSteps(steps.map(s => s.step));
      }
    };
    fetchData();
  }, []);

  const progress = Math.round((completedSteps.length / 6) * 100);

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col">
      {/* Topbar */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#FF2D8D] rounded-lg" />
          <span className="font-black text-xl text-slate-900">Vendy<span className="text-[#FF2D8D]">360</span></span>
        </div>
        <div className="flex items-center gap-4">
          <Badge className="bg-amber-100 text-amber-800 font-bold px-3 py-1 rounded-full">
            ⏱️ {tenant ? Math.ceil((new Date(tenant.trial_ends_at).getTime() - Date.now()) / 86400000) : 7} dias restantes
          </Badge>
          <Button className="bg-[#FF2D8D] text-white rounded-full px-6 font-bold">Assinar agora →</Button>
          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold">
            {tenant?.store_name?.charAt(0) || "L"}
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <nav className="w-[220px] bg-white border-r border-slate-200 p-4 space-y-2">
          {["Dashboard", "PDV / Vendas", "Estoque", "Clientes", "Financeiro", "Relatórios", "Equipe", "Configurações"].map((item, i) => (
            <div 
              key={item} 
              className={cn(
                "p-3 rounded-lg font-bold flex items-center gap-3",
                i === 0 ? "bg-[#FFF0F7] text-[#FF2D8D]" : "text-slate-400 cursor-not-allowed"
              )}
            >
              {i === 0 ? <LayoutDashboard className="w-5 h-5" /> : <div className="w-5 h-5 bg-slate-200 rounded" />}
              {item}
            </div>
          ))}
        </nav>

        {/* Main Area */}
        <main className="flex-1 p-8 overflow-y-auto">
          <h1 className="text-3xl font-black text-slate-900 mb-2">Bem-vinda, {tenant?.store_name || "Loja"}! 👋</h1>
          <p className="text-slate-500 font-bold mb-8">Seu painel está pronto. Complete o onboarding ao lado para liberar tudo.</p>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mb-8">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-lg">🚀 Configure sua loja em poucos minutos</h3>
              <span className="font-black text-2xl text-[#FF2D8D]">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2 bg-slate-100" />
            <p className="text-slate-400 text-sm font-bold mt-2">{completedSteps.length} de 6 etapas concluídas</p>
          </div>

          {/* Demo Metrics */}
          <div className="grid grid-cols-4 gap-6">
            {[ {l: "Vendas hoje", v: "R$0"}, {l: "Pedidos abertos", v: "0"}, {l: "Produtos em estoque", v: "0"}, {l: "Clientes", v: "0"} ].map(m => (
              <div key={m.l} className="bg-white p-6 rounded-2xl border border-slate-200 relative">
                <Badge className="absolute top-2 right-2 bg-slate-100 text-slate-500">DEMO</Badge>
                <div className="text-slate-400 font-bold text-xs uppercase">{m.l}</div>
                <div className="text-3xl font-black mt-1">{m.v}</div>
              </div>
            ))}
          </div>

          {/* Central Card */}
          <div className="mt-12 bg-white rounded-3xl border border-slate-200 p-16 flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mb-6">
              <Store className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black">Sua loja está quase pronta!</h2>
            <p className="text-slate-500 font-bold mt-2 mb-8">Complete as etapas do onboarding ao lado para liberar todas as funcionalidades.</p>
            <Button className="bg-[#FF2D8D] text-white px-8 py-6 rounded-xl font-black">Ver próximo passo →</Button>
          </div>
        </main>

        {/* Steps Panel */}
        <aside className="w-[300px] bg-white border-l border-slate-200 p-6">
          <h2 className="font-black text-lg mb-1">🎯 Configuração inicial</h2>
          <div className="text-[#FF2D8D] font-black text-sm mb-4">{completedSteps.length}/6</div>
          <Progress value={progress} className="h-1 bg-pink-100 mb-8" />

          <div className="space-y-4">
            {STEPS.map((s) => {
              const isDone = completedSteps.includes(s.title);
              const isActive = activeStep === s.id;
              return (
                <div 
                  key={s.id}
                  onClick={() => setActiveStep(s.id)}
                  className={cn(
                    "p-4 rounded-xl border-2 flex items-center gap-4 cursor-pointer transition-all",
                    isDone ? "border-green-500 bg-green-50" : isActive ? "border-[#FF2D8D] bg-[#FFF0F7]" : "border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center font-black",
                    isDone ? "bg-green-500 text-white" : isActive ? "bg-[#FF2D8D] text-white" : "border-2 border-slate-300 text-slate-400"
                  )}>
                    {isDone ? <Check className="w-4 h-4" /> : s.id}
                  </div>
                  <div>
                    <div className="font-black text-sm">{s.title}</div>
                    <div className="text-[10px] font-bold text-slate-400">{s.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Modals para cada passo */}
      {STEPS.map(step => (
        <Dialog key={step.id} open={activeStep === step.id} onOpenChange={(open) => !open && setActiveStep(null)}>
          <DialogContent className="max-w-xl rounded-[28px] p-0 overflow-hidden">
            <div className="p-8">
              <div className="flex items-center gap-3 mb-6">
                <Badge className="bg-[#FFF0F7] text-[#FF2D8D] font-black uppercase tracking-widest">{`PASSO ${step.id} DE 6`}</Badge>
                <h2 className="font-black text-xl">{step.title}</h2>
              </div>
              <p className="text-slate-500 font-bold mb-8">{step.desc}</p>
              
              <div className="min-h-[200px] bg-slate-50 rounded-2xl p-6 flex items-center justify-center text-slate-400 font-bold">
                Conteúdo do passo {step.id}...
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 flex justify-between">
              <Button variant="outline" onClick={() => setActiveStep(Math.max(1, step.id - 1))} disabled={step.id === 1}>← Anterior</Button>
              <Button className="bg-[#FF2D8D]" onClick={() => {
                setCompletedSteps(prev => [...new Set([...prev, step.title])]);
                setActiveStep(null);
                toast.success("Passo concluído!");
              }}>Marcar como concluído ✓</Button>
            </div>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}
