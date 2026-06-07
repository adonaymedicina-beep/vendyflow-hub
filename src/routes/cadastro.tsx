import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ArrowRight, Check, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/cadastro")({
  component: Cadastro,
});

function Cadastro() {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedSeg, setSelectedSeg] = useState("moda");
  const [selectedPlan, setSelectedPlan] = useState("profissional");
  const [formData, setFormData] = useState({
    nomeLoja: "",
    cnpj: "",
    cidade: "",
    estado: "SP",
    telefone: "",
    email: "",
    funcionarios: "",
    faturamento: "",
    filiais: "1 loja"
  });

  const goStep = (n: number) => {
    if (n > currentStep && !validateStep(currentStep)) return;
    setCurrentStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validateStep = (s: number) => {
    if (s === 1) {
      if (!formData.nomeLoja.trim() || !formData.email.includes("@")) {
        toast.error("Por favor, preencha os campos obrigatórios corretamente.");
        return false;
      }
    }
    return true;
  };

  const finalizar = () => {
    setLoading(true);
    // Simulating API call
    setTimeout(() => {
      setLoading(false);
      setCurrentStep(4); // Success step
    }, 1500);
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col md:flex-row font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Left Panel */}
      <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-[#0D1B3E] to-[#2a1040] p-12 flex-col relative overflow-hidden">
        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-2 text-2xl font-black text-white mb-16">
            <div className="w-10 h-10 bg-[#FF2D8D] rounded-lg flex items-center justify-center font-black">V</div>
            Vendy<span>360</span>
          </Link>
          <h2 className="text-4xl font-black text-white leading-tight mb-5">Sua loja merece uma<br/><span className="text-[#FF2D8D]">gestão inteligente.</span></h2>
          <p className="text-[#FFFFFF]/65 mb-12">Cadastre-se agora e tenha acesso completo ao sistema por 7 dias, sem precisar de cartão de crédito.</p>
          <div className="flex flex-col gap-4">
            {["PDV completo", "Estoque em tempo real", "CRM + Fidelidade", "Relatórios e BI", "Financeiro completo"].map((b, i) => (
              <div key={i} className="flex items-center gap-4 text-[#FFFFFF]/85 font-medium">
                <div className="w-9 h-9 bg-[#FF2D8D]/20 border border-[#FF2D8D]/35 rounded-lg flex items-center justify-center">✓</div>
                {b}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 p-8 md:p-24 bg-white overflow-y-auto">
        <div className="max-w-md w-full mx-auto">
          {/* Progress */}
          {currentStep <= 3 && (
            <div className="flex items-center mb-10">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center flex-1">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${currentStep >= s ? "bg-[#FF2D8D] text-white" : "border-2 border-[#E4E7EC] text-[#667085]"}`}>
                    {currentStep > s ? "✓" : s}
                  </div>
                  {s < 3 && <div className={`flex-1 h-0.5 mx-2 ${currentStep > s ? "bg-green-500" : "bg-[#E4E7EC]"}`} />}
                </div>
              ))}
            </div>
          )}

          {/* Steps */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <h1 className="text-2xl font-black text-[#101828]">Dados da sua loja</h1>
              <input className="w-full p-4 border rounded-lg" placeholder="Nome da loja" value={formData.nomeLoja} onChange={(e) => updateFormData("nomeLoja", e.target.value)} />
              <input className="w-full p-4 border rounded-lg" placeholder="CNPJ" value={formData.cnpj} onChange={(e) => updateFormData("cnpj", e.target.value)} />
              <input className="w-full p-4 border rounded-lg" placeholder="E-mail" value={formData.email} onChange={(e) => updateFormData("email", e.target.value)} />
              <button className="w-full bg-[#FF2D8D] text-white p-4 rounded-lg font-bold" onClick={() => goStep(2)}>Continuar</button>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <h1 className="text-2xl font-black text-[#101828]">Segmento</h1>
              <div className="grid grid-cols-2 gap-4">
                {["Moda", "Calçados", "Cosméticos", "Acessórios"].map(s => (
                  <div key={s} className={`p-4 border rounded-lg cursor-pointer ${selectedSeg === s ? "border-[#FF2D8D] bg-[#FFF0F7]" : ""}`} onClick={() => setSelectedSeg(s)}>
                    {s}
                  </div>
                ))}
              </div>
              <button className="w-full bg-[#FF2D8D] text-white p-4 rounded-lg font-bold" onClick={() => goStep(3)}>Continuar</button>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <h1 className="text-2xl font-black text-[#101828]">Escolha o plano</h1>
              {["Starter", "Profissional", "Empresarial"].map(p => (
                <div key={p} className={`p-4 border rounded-lg cursor-pointer ${selectedPlan === p ? "border-[#FF2D8D] bg-[#FFF0F7]" : ""}`} onClick={() => setSelectedPlan(p)}>
                  {p}
                </div>
              ))}
              <button className="w-full bg-[#FF2D8D] text-white p-4 rounded-lg font-bold flex items-center justify-center gap-2" onClick={finalizar}>
                {loading ? <Loader2 className="animate-spin" /> : "Ativar 7 dias grátis"}
              </button>
            </div>
          )}

          {currentStep === 4 && (
            <div className="text-center">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600 font-black text-4xl">✓</div>
              <h1 className="text-2xl font-black text-[#101828]">Conta criada!</h1>
              <p className="text-[#667085] mt-2 mb-8">Seu período de teste foi ativado.</p>
              <Link to="/app" className="block w-full bg-[#FF2D8D] text-white p-4 rounded-lg font-bold">Acessar meu painel</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
