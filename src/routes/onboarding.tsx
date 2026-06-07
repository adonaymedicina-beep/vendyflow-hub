import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Check, ArrowRight, Store, Package, MessageCircle, Users, LayoutDashboard, CreditCard, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/onboarding")({
  component: Onboarding,
});

function Onboarding() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const steps = [
    { id: 1, title: "Dados da Loja", icon: <Store className="w-5 h-5" />, desc: "Nome, logo e endereço" },
    { id: 2, title: "Primeiro Produto", icon: <Package className="w-5 h-5" />, desc: "Cadastre seu estoque" },
    { id: 3, title: "WhatsApp", icon: <MessageCircle className="w-5 h-5" />, desc: "Conecte sua conta" },
    { id: 4, title: "Equipe", icon: <Users className="w-5 h-5" />, desc: "Convide vendedores" },
    { id: 5, title: "Tour PDV", icon: <LayoutDashboard className="w-5 h-5" />, desc: "Conheça o sistema" },
    { id: 6, title: "Escolher Plano", icon: <CreditCard className="w-5 h-5" />, desc: "Ative sua conta" },
  ];

  const handleNext = async () => {
    setLoading(true);
    
    // Simulating data storage/API call
    try {
      // In a real app, we would do:
      // await supabase.from('onboarding_steps').upsert({ step: steps[step-1].title, completed_at: new Date() })
      
      if (step < 6) {
        setTimeout(() => {
          setStep(step + 1);
          setLoading(false);
          toast.success(`${steps[step-1].title} salvo com sucesso!`);
        }, 800);
      } else {
        localStorage.setItem("onboarding_completed", "true");
        toast.success("Configuração concluída! Liberando acesso à plataforma...");
        setTimeout(() => {
          navigate({ to: "/app" });
        }, 1000);
      }
    } catch (error) {
      toast.error("Erro ao salvar progresso.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF0F7] flex flex-col items-center py-12 px-6">
      {/* Header */}
      <div className="max-w-4xl w-full text-center mb-12">
        <div className="text-2xl font-black mb-4">Vendy<span className="text-[#FF2D8D]">360</span></div>
        <h1 className="text-3xl font-black text-[#0D1B3E] mb-2">Bem-vindo à revolução!</h1>
        <p className="text-[#667085] font-bold">Vamos configurar sua loja em poucos minutos.</p>
      </div>

      {/* Progress Bar */}
      <div className="max-w-4xl w-full grid grid-cols-6 gap-2 mb-12">
        {steps.map((s) => (
          <div key={s.id} className="space-y-2">
            <div className={`h-2 rounded-full transition-all ${step >= s.id ? 'bg-[#FF2D8D]' : 'bg-pink-100'}`}></div>
            <div className={`hidden md:block text-[10px] font-black uppercase tracking-widest text-center ${step === s.id ? 'text-[#FF2D8D]' : 'text-gray-400'}`}>
              Passo {s.id}
            </div>
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div className="max-w-xl w-full bg-white rounded-[32px] p-8 md:p-12 shadow-xl shadow-pink-100 border border-pink-50 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 text-pink-50 opacity-10">
          {steps[step - 1].icon}
        </div>

        <div className="relative z-10">
          <div className="w-12 h-12 bg-pink-50 rounded-2xl flex items-center justify-center text-[#FF2D8D] mb-6">
            {steps[step - 1].icon}
          </div>
          
          <h2 className="text-2xl font-black text-[#0D1B3E] mb-2">{steps[step - 1].title}</h2>
          <p className="text-[#667085] font-bold mb-8">{steps[step - 1].desc}</p>

          <div className="space-y-6 py-6 border-y border-pink-50">
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-sm font-bold text-[#667085]">Confirme os dados da sua loja para emissão de notas e cupons.</p>
                <div className="bg-pink-50 p-4 rounded-xl border border-pink-100 flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-pink-200">
                    <Store className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-black text-[#0D1B3E]">Logo da Loja</div>
                </div>
              </div>
            )}
            {step === 2 && <p className="text-sm font-bold text-[#667085]">O controle de estoque começa cadastrando seu primeiro item.</p>}
            {step === 3 && <p className="text-sm font-bold text-[#667085]">A Lu-Bot precisa do seu WhatsApp para enviar notificações e vender.</p>}
            {step === 6 && (
              <div className="bg-pink-50 p-6 rounded-2xl border-2 border-[#FF2D8D]">
                <div className="text-xs font-black uppercase text-[#FF2D8D] mb-1">Assinatura</div>
                <div className="text-2xl font-black text-[#0D1B3E] mb-2">Plano Profissional</div>
                <div className="text-lg font-black text-[#FF2D8D]">R$ 189,90/mês</div>
              </div>
            )}
            {![1, 2, 3, 6].includes(step) && <p className="text-sm font-bold text-[#667085]">Configure os últimos detalhes para começar a vender.</p>}
          </div>

          <div className="pt-8">
            <button 
              onClick={handleNext}
              disabled={loading}
              className="w-full bg-[#FF2D8D] text-white py-4 rounded-[12px] font-black shadow-xl shadow-pink-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Continuar <ArrowRight className="w-5 h-5" /></>}
            </button>
          </div>
        </div>
      </div>

      {/* Skip */}
      <div className="mt-8 text-sm font-bold text-[#667085]">
        Configuração obrigatória para primeiro acesso
      </div>
    </div>
  );
}
