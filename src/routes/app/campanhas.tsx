import { createFileRoute } from "@tanstack/react-router";
import { 
  Megaphone, 
  Plus, 
  Search, 
  Send, 
  Users, 
  Target, 
  CheckCircle2, 
  Clock, 
  BarChart3,
  MoreVertical,
  Calendar,
  Sparkles,
  Zap,
  ArrowRight
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/campanhas")({
  component: Campanhas,
});

function Campanhas() {
  const mockCampanhas = [
    { id: 1, nome: "Promoção Dia das Mães", status: "ativa", disparos: 1250, conversao: 12.5, data: "12/05/2026" },
    { id: 2, nome: "Inverno 2026", status: "agendada", disparos: 2400, conversao: 0, data: "20/06/2026" },
    { id: 3, nome: "Queima de Estoque", status: "finalizada", disparos: 850, conversao: 8.2, data: "01/06/2026" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-pink-100 rounded-2xl flex items-center justify-center text-[#FF2D8D]">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Campanhas & Marketing</h1>
            <p className="text-slate-500 font-bold text-sm">Disparos em massa e promoções inteligentes</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button className="bg-[#FF2D8D] hover:bg-[#D9156B] text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-pink-100">
            <Plus className="w-5 h-5" /> Nova Campanha
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
           {/* Active Campaigns */}
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-6 border-b border-slate-50">
                 <CardTitle className="text-lg font-black">Minhas Campanhas</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                 <ScrollArea className="h-[400px]">
                    <div className="divide-y divide-slate-50">
                       {mockCampanhas.map((c) => (
                         <div key={c.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                            <div className="flex items-center gap-4">
                               <div className={cn(
                                 "w-10 h-10 rounded-xl flex items-center justify-center",
                                 c.status === 'ativa' ? 'bg-pink-50 text-pink-600' : 'bg-slate-50 text-slate-400'
                               )}>
                                 {c.status === 'ativa' ? <Zap className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
                               </div>
                               <div>
                                  <h4 className="font-black text-slate-900">{c.nome}</h4>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{c.data} · {c.disparos} disparos</p>
                               </div>
                            </div>
                            <div className="flex items-center gap-8">
                               <div className="text-right">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Conversão</span>
                                  <span className="text-sm font-black text-slate-900">{c.conversao}%</span>
                               </div>
                               <Badge className={cn(
                                 "font-black text-[10px] uppercase tracking-widest px-3 py-1 border-none",
                                 c.status === 'ativa' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'
                               )}>
                                 {c.status}
                               </Badge>
                               <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300">
                                 <MoreVertical className="w-4 h-4" />
                               </Button>
                            </div>
                         </div>
                       ))}
                    </div>
                 </ScrollArea>
              </CardContent>
           </Card>

           {/* Audience Segmentation */}
           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
              <h3 className="text-lg font-black mb-6">Públicos Disponíveis</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {[
                   { t: "Clientes VIP", n: 142, desc: "Gasto mensal > R$ 500", color: "text-purple-600" },
                   { t: "Inativos (30d+)", n: 850, desc: "Não compram há 30 dias", color: "text-red-600" },
                   { t: "Aniversariantes Mês", n: 124, desc: "Fazem niver em Junho", color: "text-blue-600" },
                   { t: "Novos Clientes", n: 45, desc: "Cadastrados na última semana", color: "text-emerald-600" },
                 ].map((pub, i) => (
                   <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-pink-200 transition-all cursor-pointer group">
                      <div className="flex justify-between items-start mb-2">
                        <p className="text-sm font-black text-slate-900">{pub.t}</p>
                        <Badge className="bg-white text-slate-900 border-slate-100 font-black">{pub.n}</Badge>
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{pub.desc}</p>
                   </div>
                 ))}
              </div>
           </Card>
        </div>

        <div className="space-y-8">
           {/* AI Smart Campaign */}
           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <Sparkles className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-4 relative z-10 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-400" /> Lu-Bot Marketing
              </h3>
              <div className="space-y-4 relative z-10">
                 <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-xs font-bold text-blue-200 leading-relaxed italic">
                      "Detectei que 85 clientes VIP não compram há 45 dias. Sugiro disparar um cupom de 15% via WhatsApp agora."
                    </p>
                 </div>
                 <Button className="w-full bg-blue-600 hover:bg-blue-700 h-12 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-900">
                    Executar Campanha IA <ArrowRight className="w-4 h-4 ml-2" />
                 </Button>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
              <h3 className="text-lg font-black mb-6">Métricas de Envio</h3>
              <div className="space-y-6">
                 <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                       <span className="text-slate-400">Mensagens Entregues</span>
                       <span className="text-emerald-600">98.2%</span>
                    </div>
                    <Progress value={98} className="h-1.5 bg-slate-100" />
                 </div>
                 <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                       <span className="text-slate-400">Taxa de Abertura</span>
                       <span className="text-blue-600">62.5%</span>
                    </div>
                    <Progress value={62} className="h-1.5 bg-slate-100" />
                 </div>
                 <Separator className="bg-slate-50" />
                 <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center justify-between">
                    <div>
                       <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Vendas via Campanha</p>
                       <p className="text-xl font-black text-emerald-900">R$ 14.250</p>
                    </div>
                    <BarChart3 className="w-6 h-6 text-emerald-600" />
                 </div>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}

// Corrigindo import Separator
import { Separator } from "@/components/ui/separator";
