import { createFileRoute } from "@tanstack/react-router";
import { 
  MessageSquare, 
  Settings2, 
  BarChart3, 
  Bot, 
  User, 
  Send, 
  CheckCheck, 
  Clock, 
  MoreVertical,
  History,
  Zap,
  Sparkles,
  Phone,
  Search,
  ArrowRight,
  ShieldCheck,
  Pause,
  Play
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import { PlanGate } from "@/components/PlanGate";

export const Route = createFileRoute("/app/lubot")({
  component: () => (
    <PlanGate feature="lubot_vendas_wpp" featureName="LuBot (Assistente WhatsApp)">
      <LuBot />
    </PlanGate>
  ),
});


function LuBot() {
  const [activeTab, setActiveTab] = useState("conversas");
  const [selectedChat, setSelectedChat] = useState<number | null>(null);

  const mockConversas = [
    { id: 1, nome: "Mariana Costa", telefone: "(11) 98888-7777", status: "ativa", bot: true, ultima: "Tem o vestido P?", time: "14:20", unread: 2 },
    { id: 2, nome: "Fernanda Lima", telefone: "(11) 97777-6666", status: "humano", bot: false, ultima: "Vou passar aí amanhã", time: "13:45", unread: 0 },
    { id: 3, nome: "Juliana Silva", telefone: "(11) 96666-5555", status: "ativa", bot: true, ultima: "Qual o valor do frete?", time: "12:10", unread: 0 },
    { id: 4, nome: "Patrícia Souza", telefone: "(11) 95555-4444", status: "encerrada", bot: false, ultima: "Obrigada!", time: "Ontem", unread: 0 },
  ];

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col gap-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Lu-Bot WhatsApp</h1>
            <p className="text-slate-500 font-bold text-sm">IA de vendas e atendimento automático</p>
          </div>
        </div>
        <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-slate-50">
           <Button 
             variant={activeTab === "conversas" ? "default" : "ghost"}
             onClick={() => setActiveTab("conversas")}
             className={cn("h-10 px-6 rounded-xl font-bold text-xs uppercase tracking-widest", activeTab === "conversas" ? "bg-blue-600 shadow-lg shadow-blue-100" : "text-slate-500")}
           >
             Conversas
           </Button>
           <Button 
             variant={activeTab === "metricas" ? "default" : "ghost"}
             onClick={() => setActiveTab("metricas")}
             className={cn("h-10 px-6 rounded-xl font-bold text-xs uppercase tracking-widest", activeTab === "metricas" ? "bg-blue-600 shadow-lg shadow-blue-100" : "text-slate-500")}
           >
             Métricas
           </Button>
           <Button 
             variant={activeTab === "config" ? "default" : "ghost"}
             onClick={() => setActiveTab("config")}
             className={cn("h-10 px-6 rounded-xl font-bold text-xs uppercase tracking-widest", activeTab === "config" ? "bg-blue-600 shadow-lg shadow-blue-100" : "text-slate-500")}
           >
             Configuração
           </Button>
        </div>
      </div>

      {activeTab === "conversas" && (
        <div className="flex-1 flex gap-6 overflow-hidden">
          {/* Chat List */}
          <Card className="w-[380px] border-none shadow-sm bg-white rounded-[32px] overflow-hidden flex flex-col">
             <CardHeader className="p-6 border-b border-slate-50">
                <div className="relative">
                   <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                   <Input placeholder="Buscar conversa..." className="pl-9 h-11 bg-slate-50 border-none font-bold rounded-xl" />
                </div>
             </CardHeader>
             <CardContent className="p-0 flex-1">
                <ScrollArea className="h-full">
                   <div className="divide-y divide-slate-50">
                      {mockConversas.map((chat) => (
                        <div 
                          key={chat.id} 
                          onClick={() => setSelectedChat(chat.id)}
                          className={cn(
                            "p-5 flex items-center gap-4 cursor-pointer hover:bg-slate-50 transition-all group",
                            selectedChat === chat.id && "bg-blue-50/50"
                          )}
                        >
                           <div className="relative">
                              <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black">
                                 {chat.nome[0]}
                              </div>
                              <div className={cn(
                                "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center",
                                chat.bot ? "bg-blue-600 text-white" : "bg-slate-400 text-white"
                              )}>
                                 {chat.bot ? <Bot className="w-3 h-3" /> : <User className="w-3 h-3" />}
                              </div>
                           </div>
                           <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-start mb-0.5">
                                 <h4 className="font-black text-slate-900 truncate">{chat.nome}</h4>
                                 <span className="text-[10px] font-bold text-slate-300 uppercase">{chat.time}</span>
                              </div>
                              <p className="text-xs font-bold text-slate-400 truncate">{chat.ultima}</p>
                           </div>
                           {chat.unread > 0 && (
                             <Badge className="bg-blue-600 font-black text-[10px] border-none h-5 w-5 flex items-center justify-center p-0 rounded-full">
                                {chat.unread}
                             </Badge>
                           )}
                        </div>
                      ))}
                   </div>
                </ScrollArea>
             </CardContent>
          </Card>

          {/* Chat Window */}
          <Card className="flex-1 border-none shadow-sm bg-white rounded-[32px] overflow-hidden flex flex-col">
             {selectedChat ? (
               <>
                  <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
                     <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black">
                           {mockConversas.find(c => c.id === selectedChat)?.nome[0]}
                        </div>
                        <div>
                           <h3 className="font-black text-slate-900">{mockConversas.find(c => c.id === selectedChat)?.nome}</h3>
                           <div className="flex items-center gap-2">
                              <Badge className={cn(
                                "font-black text-[9px] uppercase tracking-widest border-none px-2",
                                mockConversas.find(c => c.id === selectedChat)?.bot ? "bg-blue-100 text-blue-600" : "bg-purple-100 text-purple-600"
                              )}>
                                 {mockConversas.find(c => c.id === selectedChat)?.bot ? "🤖 IA Respondendo" : "👤 Humano Assumiu"}
                              </Badge>
                              <span className="text-[10px] font-bold text-slate-300 uppercase flex items-center gap-1">
                                 <Phone className="w-3 h-3" /> {mockConversas.find(c => c.id === selectedChat)?.telefone}
                              </span>
                           </div>
                        </div>
                     </div>
                     <div className="flex gap-2">
                        {mockConversas.find(c => c.id === selectedChat)?.bot ? (
                          <Button variant="outline" className="font-black text-xs uppercase h-10 rounded-xl border-slate-100 gap-2">
                             <Pause className="w-4 h-4" /> Assumir Chat
                          </Button>
                        ) : (
                          <Button className="bg-blue-600 font-black text-xs uppercase h-10 rounded-xl gap-2">
                             <Play className="w-4 h-4" /> Devolver ao Bot
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300">
                           <MoreVertical className="w-5 h-5" />
                        </Button>
                     </div>
                  </CardHeader>
                  <CardContent className="flex-1 p-6 overflow-hidden">
                     <ScrollArea className="h-full pr-4">
                        <div className="space-y-6">
                           <div className="flex flex-col items-center gap-4 py-8">
                              <Badge variant="outline" className="font-bold border-slate-100 text-slate-400">14 de Junho, 2026</Badge>
                           </div>
                           {/* Simulação de mensagens */}
                           <div className="flex justify-start">
                              <div className="max-w-[70%] bg-slate-100 p-4 rounded-2xl rounded-tl-none">
                                 <p className="text-sm font-bold text-slate-700">Olá, boa tarde! Gostaria de saber se vocês tem o Vestido Midi Floral no tamanho P?</p>
                                 <p className="text-[10px] font-black text-slate-400 mt-1 uppercase text-right">14:20</p>
                              </div>
                           </div>
                           <div className="flex justify-end">
                              <div className="max-w-[70%] bg-blue-600 p-4 rounded-2xl rounded-tr-none text-white shadow-lg shadow-blue-100">
                                 <p className="text-sm font-bold">Olá, Mariana! Sim, temos o Vestido Midi Floral no tamanho P disponível em nosso estoque agora mesmo. 😊</p>
                                 <div className="flex items-center justify-end gap-1 mt-1">
                                    <p className="text-[10px] font-black text-blue-200 uppercase">14:21</p>
                                    <CheckCheck className="w-3 h-3 text-blue-200" />
                                 </div>
                              </div>
                           </div>
                           <div className="flex flex-col items-center gap-2 py-4">
                              <div className="flex items-center gap-2 text-[10px] font-black uppercase text-blue-400">
                                 <Sparkles className="w-3 h-3 animate-pulse" /> Lu-Bot está analisando a mensagem...
                              </div>
                           </div>
                        </div>
                     </ScrollArea>
                  </CardContent>
                  <div className="p-6 border-t border-slate-50">
                     <div className="flex gap-3">
                        <div className="flex-1 relative">
                           <Input placeholder="Responda como humano..." className="h-14 bg-slate-50 border-none font-bold rounded-2xl pr-12" />
                           <Button variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 text-slate-300">
                              <Zap className="w-4 h-4" />
                           </Button>
                        </div>
                        <Button className="h-14 w-14 bg-blue-600 rounded-2xl shadow-lg shadow-blue-100">
                           <Send className="w-6 h-6" />
                        </Button>
                     </div>
                  </div>
               </>
             ) : (
               <div className="flex-1 flex flex-col items-center justify-center text-slate-300 gap-4">
                  <Bot className="w-16 h-16 opacity-20" />
                  <p className="font-black text-sm uppercase tracking-widest italic">Selecione uma conversa para começar</p>
               </div>
             )}
          </Card>
        </div>
      )}

      {activeTab === "config" && (
        <div className="flex-1 overflow-y-auto pr-2">
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-8">
              <div className="lg:col-span-2 space-y-6">
                 <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
                    <h3 className="text-lg font-black mb-8 flex items-center gap-2">
                       <ShieldCheck className="w-5 h-5 text-blue-600" /> Parâmetros do Bot
                    </h3>
                    <div className="space-y-8">
                       <div className="flex items-center justify-between p-6 bg-blue-50 rounded-[24px] border border-blue-100">
                          <div>
                             <h4 className="font-black text-slate-900">Lu-Bot Ativa</h4>
                             <p className="text-xs font-bold text-slate-500">IA responderá automaticamente todas as mensagens</p>
                          </div>
                          <div className="w-14 h-8 bg-blue-600 rounded-full p-1 relative cursor-pointer">
                             <div className="w-6 h-6 bg-white rounded-full translate-x-6"></div>
                          </div>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-3">
                             <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Nome do Robô</label>
                             <Input defaultValue="Lu" className="h-12 bg-slate-50 border-none font-black rounded-xl" />
                          </div>
                          <div className="space-y-3">
                             <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Tom de Voz</label>
                             <div className="flex bg-slate-50 p-1 rounded-xl">
                                <Button variant="ghost" className="flex-1 rounded-lg font-black text-[10px] uppercase bg-white shadow-sm text-blue-600">Amigável</Button>
                                <Button variant="ghost" className="flex-1 rounded-lg font-black text-[10px] uppercase text-slate-400">Profissional</Button>
                             </div>
                          </div>
                       </div>

                       <div className="space-y-3">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Instruções Extras (Prompt)</label>
                          <textarea 
                            className="w-full h-32 bg-slate-50 border-none rounded-2xl p-4 font-bold text-sm outline-none focus:ring-2 focus:ring-blue-100 resize-none"
                            placeholder="Ex: Você é especialista em moda feminina, sempre ofereça 5% de desconto para novos clientes..."
                          />
                       </div>
                    </div>
                 </Card>

                 <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
                    <h3 className="text-lg font-black mb-8 flex items-center gap-2">
                       <Clock className="w-5 h-5 text-blue-600" /> Horário de Atendimento
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       <div className="space-y-3">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Início</label>
                          <Input type="time" defaultValue="08:00" className="h-12 bg-slate-50 border-none font-black rounded-xl text-center" />
                       </div>
                       <div className="space-y-3">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Término</label>
                          <Input type="time" defaultValue="18:00" className="h-12 bg-slate-50 border-none font-black rounded-xl text-center" />
                       </div>
                       <div className="md:col-span-2 space-y-3">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Mensagem Fora do Horário</label>
                          <Input defaultValue="No momento estamos fora do horário, mas anotamos sua dúvida!" className="h-12 bg-slate-50 border-none font-black rounded-xl" />
                       </div>
                    </div>
                 </Card>
              </div>

              <div className="space-y-8">
                 <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                       <Zap className="w-24 h-24" />
                    </div>
                    <h3 className="text-lg font-black mb-6 relative z-10">Z-API Status</h3>
                    <div className="space-y-4 relative z-10">
                       <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-400">Instância</span>
                          <span className="text-emerald-400 flex items-center gap-1"><div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div> CONECTADO</span>
                       </div>
                       <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-400">Nº Celular</span>
                          <span className="text-white">5511988887777</span>
                       </div>
                       <Separator className="bg-white/10" />
                       <Button variant="outline" className="w-full bg-white/5 border-white/10 hover:bg-white/10 h-11 rounded-xl font-black text-[10px] uppercase tracking-widest text-white">
                          Reconectar Celular
                       </Button>
                    </div>
                 </Card>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
