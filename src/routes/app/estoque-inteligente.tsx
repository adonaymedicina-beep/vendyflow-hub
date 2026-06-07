import { createFileRoute } from "@tanstack/react-router";
import { 
  BrainCircuit, 
  ArrowUpRight, 
  ArrowDownRight, 
  RefreshCw, 
  ShoppingBag, 
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Info,
  Download,
  Calendar,
  Sparkles
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/estoque-inteligente")({
  component: EstoqueInteligente,
});

function EstoqueInteligente() {
  const [loading, setLoading] = useState(false);

  const recommendations = [
    { id: 1, produto: "Vestido Midi Floral", variant: "P / Azul", acao: "REPOR URGENTE", motivo: "Venda alta + Estoque <= mínimo (2 un)", icon: <AlertCircle className="w-5 h-5 text-red-500" /> },
    { id: 2, produto: "Calça Jeans Slim", variant: "42 / Preto", acao: "LIQUIDAR", motivo: "Sem venda há 90 dias + Estoque alto (15 un)", icon: <TrendingDown className="w-5 h-5 text-amber-500" /> },
    { id: 3, produto: "Blusa Seda Off White", variant: "M / Branco", acao: "PROMOVER", motivo: "Venda moderada com potencial de crescimento", icon: <TrendingUp className="w-5 h-5 text-blue-500" /> },
    { id: 4, produto: "T-shirt Básica", variant: "G / Rosa", acao: "MANTER", motivo: "Giro de estoque saudável", icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" /> },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Estoque Inteligente</h1>
            <p className="text-slate-500 font-bold text-sm">IA e análise preditiva para seu estoque</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black gap-2 h-12 rounded-xl border-slate-200">
            <Download className="w-5 h-5" /> Exportar Lista
          </Button>
          <Button onClick={() => { setLoading(true); setTimeout(() => { setLoading(false); toast.success("Análise atualizada!"); }, 1500); }} className="bg-purple-600 hover:bg-purple-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-purple-100">
            {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
            Atualizar Análise
          </Button>
        </div>
      </div>

      {/* Analysis Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-bottom border-slate-50 p-6">
              <CardTitle className="text-lg font-black flex items-center gap-2">
                Recomendações da Lu-Bot
              </CardTitle>
              <CardDescription className="font-bold">Ações sugeridas baseadas no giro de estoque e vendas</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                <div className="divide-y divide-slate-50">
                  {recommendations.map((rec) => (
                    <div key={rec.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
                          {rec.icon}
                        </div>
                        <div>
                          <h4 className="font-black text-slate-900">{rec.produto}</h4>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{rec.variant}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge className={cn(
                          "font-black text-[10px] uppercase tracking-widest px-3 py-1 mb-2 border-none",
                          rec.acao === 'REPOR URGENTE' ? 'bg-red-100 text-red-600' :
                          rec.acao === 'LIQUIDAR' ? 'bg-amber-100 text-amber-600' :
                          rec.acao === 'PROMOVER' ? 'bg-blue-100 text-blue-600' : 'bg-emerald-100 text-emerald-600'
                        )}>
                          {rec.acao}
                        </Badge>
                        <p className="text-[10px] font-bold text-slate-400 italic">{rec.motivo}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-3xl p-6 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10">
               <BrainCircuit className="w-32 h-32" />
             </div>
             <div className="relative z-10">
               <h3 className="text-lg font-black mb-4 flex items-center gap-2">
                 <Sparkles className="w-5 h-5 text-purple-400" /> Insights de Giro
               </h3>
               <div className="space-y-4">
                 <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                   <div className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">Duração do Estoque</div>
                   <div className="text-2xl font-black">42 Dias</div>
                   <p className="text-[10px] font-bold text-emerald-400 mt-1 uppercase tracking-widest">+5 dias vs mês anterior</p>
                 </div>
                 <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                   <div className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">Produtos Parados</div>
                   <div className="text-2xl font-black">12%</div>
                   <p className="text-[10px] font-bold text-red-400 mt-1 uppercase tracking-widest">Alerta: Acima da meta (8%)</p>
                 </div>
               </div>
             </div>
          </Card>

          <Card className="border-none shadow-sm bg-white rounded-3xl p-6">
            <h3 className="text-lg font-black mb-6">Próximos Pedidos</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-black text-slate-900">Fornecedor: Moda Brasil</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Previsão: 18/06</p>
                </div>
                <Badge variant="outline" className="font-bold border-slate-100">Enviado</Badge>
              </div>
              <Separator className="bg-slate-50" />
              <Button variant="ghost" className="w-full font-black text-xs uppercase tracking-widest text-blue-600 hover:bg-blue-50">
                Agendar Novo Pedido
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Corrigindo import CheckCircle2 que faltou
import { CheckCircle2 } from "lucide-react";
