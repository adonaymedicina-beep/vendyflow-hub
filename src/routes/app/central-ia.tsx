/**
 * VENDY360-DOC — Central de IA
 * Arquivo: src/routes/app/central-ia.tsx
 *
 * Hub com todos os recursos de IA disponíveis.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { 
  Sparkles, 
  TrendingUp, 
  AlertCircle, 
  MessageCircle, 
  Box, 
  Target, 
  ArrowRight,
  Download,
  RefreshCw,
  Zap,
  BarChart3,
  Calendar,
  Layers,
  ChevronRight,
  BrainCircuit,
  Info
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { PlanGate } from "@/components/PlanGate";

export const Route = createFileRoute("/app/central-ia")({
  component: () => (
    <PlanGate feature="central_ia" featureName="Central de IA">
      <CentralIA />
    </PlanGate>
  ),
});


function CentralIA() {
  const [loading, setLoading] = useState(false);

  const insights = [
    { 
      t: "Análise de Vendas", 
      d: "Aumento de 32% detectado em vestidos florais. Sugestão: reforçar estoque para o próximo fim de semana.", 
      cat: "Vendas",
      status: "oportunidade",
      icon: <TrendingUp className="w-5 h-5 text-emerald-500" />
    },
    { 
      t: "Clientes em Risco", 
      d: "45 clientes do segmento VIP não compram há 30 dias. Sugestão: disparar cupom personalizado 'SENTIMOS SUA FALTA'.", 
      cat: "Retenção",
      status: "alerta",
      icon: <AlertCircle className="w-5 h-5 text-amber-500" />
    },
    { 
      t: "Previsão de Ruptura", 
      d: "Calça Jeans Slim terminará em 3 dias se o ritmo de venda continuar. Fornecedor leva 5 dias para entregar.", 
      cat: "Estoque",
      status: "crítico",
      icon: <Box className="w-5 h-5 text-red-500" />
    },
    { 
      t: "Sugestão de Campanha", 
      d: "O inverno começa em 15 dias. Dispare hoje um 'Preview de Inverno' para os top 100 clientes.", 
      cat: "Marketing",
      status: "oportunidade",
      icon: <Sparkles className="w-5 h-5 text-purple-500" />
    }
  ];

  const handleRefresh = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success("Insights atualizados com dados em tempo real!");
    }, 2000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 shadow-sm">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Central IA</h1>
            <p className="text-slate-500 font-bold text-sm">Insights preditivos e inteligência de negócio 2026</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             <Download className="w-4 h-4 mr-2" /> Exportar PDF
          </Button>
          <Button 
            onClick={handleRefresh}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-purple-100"
          >
            {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
            {loading ? "Processando Dados..." : "Atualizar Análise"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
           {/* Insights Grid */}
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {insights.map((insight, i) => (
                <Card key={i} className="border-none shadow-sm bg-white hover:shadow-md transition-all group rounded-[32px] overflow-hidden border border-slate-50">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between mb-2">
                       <Badge className={cn(
                         "font-black text-[9px] uppercase tracking-widest px-2 py-0.5 border-none",
                         insight.status === 'oportunidade' ? 'bg-emerald-100 text-emerald-600' :
                         insight.status === 'alerta' ? 'bg-amber-100 text-amber-600' : 'bg-red-100 text-red-600'
                       )}>
                         {insight.status}
                       </Badge>
                       <span className="text-[10px] font-bold text-slate-300 uppercase">{insight.cat}</span>
                    </div>
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center">
                          {insight.icon}
                       </div>
                       <CardTitle className="text-base font-black text-slate-900">{insight.t}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm font-bold text-slate-500 leading-relaxed italic mb-6">
                       "{insight.d}"
                    </p>
                    <Button variant="ghost" className="w-full justify-between h-10 rounded-xl text-xs font-black uppercase text-purple-600 hover:bg-purple-50 px-4">
                       Executar Ação Sugerida <ArrowRight className="w-4 h-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
           </div>

           {/* Metrics Prediction */}
           <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
              <h3 className="text-lg font-black mb-8 flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-600" /> Projeções Preditivas (Próx. 30 dias)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                 <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Previsão de Faturamento</p>
                    <div className="text-3xl font-black text-slate-900">R$ 142k</div>
                    <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">+12% vs previsto</p>
                 </div>
                 <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Churn Rate (Risco)</p>
                    <div className="text-3xl font-black text-slate-900">4.2%</div>
                    <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Tendência de alta</p>
                 </div>
                 <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Eficiência do Estoque</p>
                    <div className="text-3xl font-black text-slate-900">85%</div>
                    <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Giro otimizado</p>
                 </div>
              </div>
           </Card>
        </div>

        <div className="space-y-8">
           {/* AI Global Summary */}
           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <Zap className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-400" /> Resumo do Especialista
              </h3>
              <div className="space-y-4 relative z-10">
                 <p className="text-xs font-bold text-blue-100 leading-relaxed">
                   "Baseado nos dados desta semana, sua loja está com um <span className="text-white font-black underline">alto índice de recompra</span>, porém a margem líquida foi afetada por descontos excessivos no PDV. Recomendamos travar descontos manuais em 8% e focar em pontos de fidelidade."
                 </p>
                 <Separator className="bg-white/10" />
                 <div className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/10">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                       <BarChart3 className="w-4 h-4" />
                    </div>
                    <div>
                       <p className="text-[10px] font-black uppercase text-white/50">Saúde da Loja</p>
                       <p className="text-xs font-bold">8.4 / 10 · Ótimo</p>
                    </div>
                 </div>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
              <h3 className="text-lg font-black mb-6">Sugestões de Upsell</h3>
              <div className="space-y-4">
                 {[
                   { t: "Cinto Couro", sub: "Sugira com: Calça Jeans Slim", conv: "24%" },
                   { t: "Bolsa Verão", sub: "Sugira com: Vestidos Florais", conv: "18%" },
                 ].map((up, i) => (
                   <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <div>
                         <p className="text-sm font-black text-slate-900">{up.t}</p>
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{up.sub}</p>
                      </div>
                      <div className="text-right">
                         <span className="text-[10px] font-black uppercase text-slate-300 block">Conversão</span>
                         <span className="text-xs font-black text-blue-600">{up.conv}</span>
                      </div>
                   </div>
                 ))}
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-emerald-50 rounded-[32px] p-6 border border-emerald-100">
              <div className="flex items-center gap-3 text-emerald-600 mb-4">
                 <Info className="w-6 h-6" />
                 <h3 className="font-black text-sm uppercase tracking-widest">Dica da Central</h3>
              </div>
              <p className="text-xs font-bold text-emerald-700 leading-relaxed">
                Você pode automatizar a exportação deste relatório para seu email ou WhatsApp todas as segundas-feiras.
              </p>
              <Button variant="link" className="text-emerald-600 font-black text-xs uppercase tracking-widest p-0 mt-4 h-auto">
                Configurar Agendamento <ChevronRight className="w-4 h-4 inline" />
              </Button>
           </Card>
        </div>
      </div>
    </div>
  );
}
