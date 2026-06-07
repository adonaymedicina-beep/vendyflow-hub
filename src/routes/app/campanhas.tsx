import { createFileRoute } from "@tanstack/react-router";
import { 
  Megaphone, 
  Plus, 
  Send, 
  Zap,
  ArrowRight,
  Sparkles,
  Calendar,
  MoreVertical,
  BarChart3,
  History,
  Settings,
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

import { PlanGate } from "@/components/PlanGate";

export const Route = createFileRoute("/app/campanhas")({
  component: () => (
    <PlanGate feature="campanhas" featureName="Campanhas & Marketing">
      <MarketingPage />
    </PlanGate>
  ),
});


function MarketingPage() {
  const [activeTab, setActiveTab] = useState("campanhas");

  const mockCampanhas = [
    { id: 1, nome: "Promoção Dia das Mães", status: "ativa", disparos: 1250, conversao: 12.5, data: "12/05/2026" },
    { id: 2, nome: "Inverno 2026", status: "agendada", disparos: 2400, conversao: 0, data: "20/06/2026" },
    { id: 3, nome: "Queima de Estoque", status: "finalizada", disparos: 850, conversao: 8.2, data: "01/06/2026" },
  ];

  const automacoes = [
    { title: "Pós-venda", trigger: "Agradecimento + Link NPS", status: "Ativo", icon: CheckCircle2 },
    { title: "Aniversário Cliente", trigger: "Mensagem personalizada no dia", status: "Ativo", icon: Calendar },
    { title: "Cliente Inativo 60d", trigger: "Reativação com oferta", status: "Pausado", icon: AlertCircle },
    { title: "Boleto Vencendo", trigger: "Alertas 3d, 1d e no dia", status: "Ativo", icon: Clock },
    { title: "Boas-vindas", trigger: "Onboarding novo cliente", status: "Ativo", icon: Sparkles },
    { title: "NPS Detrator", trigger: "Alerta imediato para gestor", status: "Ativo", icon: AlertCircle },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Marketing & Automações</h1>
            <p className="text-slate-500 font-bold text-sm">Gerencie suas campanhas e gatilhos automáticos</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100">
            <Plus className="w-5 h-5" /> Nova Campanha
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-100 p-1 rounded-2xl w-fit">
          <TabsTrigger value="campanhas" className="rounded-xl font-bold px-6 py-2.5 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
            <Megaphone className="w-4 h-4 mr-2" /> Campanhas
          </TabsTrigger>
          <TabsTrigger value="automacoes" className="rounded-xl font-bold px-6 py-2.5 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
            <Zap className="w-4 h-4 mr-2" /> Automações
          </TabsTrigger>
          <TabsTrigger value="configuracoes" className="rounded-xl font-bold px-6 py-2.5 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
            <Settings className="w-4 h-4 mr-2" /> Z-API
          </TabsTrigger>
        </TabsList>

        <TabsContent value="campanhas" className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
               <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
                  <CardHeader className="p-6 border-b border-slate-50">
                     <CardTitle className="text-lg font-black">Histórico de Campanhas</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                     <ScrollArea className="h-[400px]">
                        <div className="divide-y divide-slate-50">
                           {mockCampanhas.map((c) => (
                             <div key={c.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                                <div className="flex items-center gap-4">
                                   <div className={cn(
                                     "w-10 h-10 rounded-xl flex items-center justify-center",
                                     c.status === 'ativa' ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-400'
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
                                </div>
                             </div>
                           ))}
                        </div>
                     </ScrollArea>
                  </CardContent>
               </Card>
            </div>

            <div className="space-y-8">
               <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                     <Sparkles className="w-24 h-24" />
                  </div>
                  <h3 className="text-lg font-black mb-4 relative z-10 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-400" /> Lu-Bot Marketing (Gemini)
                  </h3>
                  <div className="space-y-4 relative z-10">
                     <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                        <p className="text-xs font-bold text-blue-200 leading-relaxed italic">
                          "Deseja que eu escreva uma mensagem personalizada para seus clientes VIP que não compram há 45 dias?"
                        </p>
                     </div>
                     <Button className="w-full bg-blue-600 hover:bg-blue-700 h-12 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-900">
                        Gerar com IA <ArrowRight className="w-4 h-4 ml-2" />
                     </Button>
                  </div>
               </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="automacoes" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {automacoes.map((auto) => (
              <Card key={auto.title} className="border-none shadow-sm bg-white rounded-[32px] p-6 hover:shadow-md transition-all group border border-transparent hover:border-pink-100">
                <div className="flex justify-between items-start mb-4">
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors",
                    auto.status === "Ativo" ? "bg-emerald-50 text-emerald-600" : "bg-slate-50 text-slate-400"
                  )}>
                    <auto.icon className="w-6 h-6" />
                  </div>
                  <Badge variant={auto.status === "Ativo" ? "default" : "secondary"} className="font-black text-[10px] uppercase">
                    {auto.status}
                  </Badge>
                </div>
                <h3 className="text-lg font-black text-slate-900 mb-1">{auto.title}</h3>
                <p className="text-sm font-bold text-slate-400 mb-6">{auto.trigger}</p>
                <Button variant="ghost" className="w-full justify-between font-black text-xs uppercase tracking-widest text-blue-600 hover:bg-blue-50 hover:text-blue-600 rounded-xl px-4">
                  Configurar Gatilho <ArrowRight className="w-4 h-4" />
                </Button>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="configuracoes" className="max-w-2xl">
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900">Conexão WhatsApp (Z-API)</h2>
                <p className="text-sm font-bold text-slate-400">Integração para envios automáticos</p>
              </div>
            </div>
            
            <div className="space-y-6">
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-600 mt-0.5" />
                <p className="text-xs font-bold text-amber-900 leading-relaxed">
                  Utilize uma instância da Z-API para garantir a entrega das suas mensagens. Planos Pro+ permitem usar sua própria API.
                </p>
              </div>

              <div className="grid gap-6">
                <div className="grid gap-2">
                  <Label htmlFor="instance" className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">ID da Instância</Label>
                  <Input id="instance" placeholder="Ex: 3B..." className="h-12 rounded-xl border-slate-100 font-bold focus:ring-blue-600 focus:border-blue-600" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="token" className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Token da Instância</Label>
                  <Input id="token" type="password" placeholder="••••••••••••••••" className="h-12 rounded-xl border-slate-100 font-bold focus:ring-blue-600 focus:border-blue-600" />
                </div>
              </div>

              <div className="flex items-center justify-between pt-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-black uppercase tracking-widest text-emerald-600">Status: Conectado</span>
                </div>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black px-8 h-12 rounded-xl">
                  Salvar Configurações
                </Button>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

import { Clock } from "lucide-react";

