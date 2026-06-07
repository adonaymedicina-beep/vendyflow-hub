import { createFileRoute } from "@tanstack/react-router";
import { 
  MessageSquare, 
  UserPlus, 
  Search, 
  Clock, 
  ShoppingBag, 
  XCircle, 
  RefreshCcw, 
  CheckCircle2, 
  MoreVertical,
  Filter,
  BarChart3,
  Plus,
  Users
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/atendimentos")({
  component: Atendimentos,
});

function Atendimentos() {
  const [loading, setLoading] = useState(false);

  const mockAtendimentos = [
    { id: 1, cliente: "Juliana Mendes", vendedor: "Admin", inicio: "14:10", duracao: "15 min", status: "em_andamento", tipo: "Loja Física" },
    { id: 2, cliente: "Larissa Silva", vendedor: "Admin", inicio: "13:45", duracao: "20 min", status: "venda", tipo: "WhatsApp" },
    { id: 3, cliente: "Beatriz Oliveira", vendedor: "Admin", inicio: "13:20", duracao: "10 min", status: "sem_compra", tipo: "Loja Física" },
    { id: 4, cliente: "Carla Nunes", vendedor: "Admin", inicio: "12:50", duracao: "35 min", status: "malinha", tipo: "Loja Física" },
  ];

  const statusMap = {
    em_andamento: { label: "Em Atendimento", color: "bg-blue-100 text-blue-600", icon: <Clock className="w-3 h-3" /> },
    venda: { label: "Venda Realizada", color: "bg-emerald-100 text-emerald-600", icon: <CheckCircle2 className="w-3 h-3" /> },
    sem_compra: { label: "Sem Compra", color: "bg-red-100 text-red-600", icon: <XCircle className="w-3 h-3" /> },
    malinha: { label: "Virou Malinha", color: "bg-purple-100 text-purple-600", icon: <ShoppingBag className="w-3 h-3" /> },
    retorno: { label: "Retorno Futuro", color: "bg-amber-100 text-amber-600", icon: <RefreshCcw className="w-3 h-3" /> },
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Atendimentos</h1>
            <p className="text-slate-500 font-bold text-sm">Controle de fluxo e conversão de vendas</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100">
            <UserPlus className="w-5 h-5" /> Iniciar Atendimento
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Atendimentos Hoje", value: "24", sub: "+4 vs ontem", icon: <Users className="w-4 h-4" /> },
          { label: "Conversão", value: "68%", sub: "Meta: 75%", icon: <BarChart3 className="w-4 h-4" /> },
          { label: "Tempo Médio", value: "18min", sub: "-2min vs média", icon: <Clock className="w-4 h-4" /> },
          { label: "Vendas Geradas", value: "R$ 8.450", sub: "16 vendas", icon: <ShoppingBag className="w-4 h-4" /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{s.label}</span>
                <div className="text-slate-300">{s.icon}</div>
              </div>
              <div className="text-2xl font-black text-slate-900">{s.value}</div>
              <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mt-1">{s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* List */}
      <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-50 p-6">
          <div className="flex items-center gap-4">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input placeholder="Filtrar atendimentos..." className="pl-9 h-10 bg-slate-50 border-none text-sm font-bold rounded-xl" />
            </div>
            <Button variant="outline" size="icon" className="h-10 w-10 border-slate-100 rounded-xl">
              <Filter className="w-4 h-4 text-slate-400" />
            </Button>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="font-bold border-slate-100">Todos</Badge>
            <Badge variant="outline" className="font-bold border-slate-100 bg-blue-50 text-blue-600 border-blue-100">Em Aberto</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[500px]">
            <div className="divide-y divide-slate-50">
              {mockAtendimentos.map((at) => (
                <div key={at.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black">
                      {at.cliente[0]}
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 flex items-center gap-2">
                        {at.cliente}
                        <Badge className="bg-slate-100 text-slate-500 font-bold text-[9px] uppercase border-none">
                          {at.tipo}
                        </Badge>
                      </h4>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                        Vendedor: {at.vendedor} · Iniciado às {at.inicio}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-8">
                    <div className="text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1">Duração</p>
                      <p className="text-sm font-black text-slate-900">{at.duracao}</p>
                    </div>
                    <Badge className={cn("font-black text-[10px] uppercase tracking-widest px-3 py-1.5 border-none flex items-center gap-1.5", statusMap[at.status as keyof typeof statusMap].color)}>
                      {statusMap[at.status as keyof typeof statusMap].icon}
                      {statusMap[at.status as keyof typeof statusMap].label}
                    </Badge>
                    <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300 hover:text-slate-900">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
