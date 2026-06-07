import { createFileRoute } from "@tanstack/react-router";
import { 
  ShoppingBag, 
  Plus, 
  Search, 
  Calendar, 
  User, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  MoreVertical,
  Printer,
  Trash2,
  ChevronRight,
  History,
  AlertCircle
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/malinhas")({
  component: Malinhas,
});

function Malinhas() {
  const [filter, setFilter] = useState("todas");

  const mockMalinhas = [
    { id: 1, cliente: "Mariana Costa", itens: 8, status: "enviada", data: "12/06", volta: "15/06", total: 125000 },
    { id: 2, cliente: "Fernanda Lima", itens: 5, status: "preparando", data: "13/06", volta: "16/06", total: 89000 },
    { id: 3, cliente: "Juliana Silva", itens: 12, status: "com_cliente", data: "10/06", volta: "13/06", total: 245000 },
    { id: 4, cliente: "Patrícia Souza", itens: 6, status: "aprovada", data: "08/06", volta: "11/06", total: 156000 },
  ];

  const statusMap = {
    preparando: { label: "Preparando", color: "bg-blue-100 text-blue-600" },
    enviada: { label: "Enviada", color: "bg-amber-100 text-amber-600" },
    com_cliente: { label: "Com Cliente", color: "bg-purple-100 text-purple-600" },
    aprovada: { label: "Venda Gerada", color: "bg-emerald-100 text-emerald-600" },
    devolvida: { label: "Devolvida", color: "bg-slate-100 text-slate-600" },
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-pink-100 rounded-2xl flex items-center justify-center text-[#FF2D8D]">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Malinha Fashion</h1>
            <p className="text-slate-500 font-bold text-sm italic">Gestão de condicional e provador em casa</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button className="bg-[#FF2D8D] hover:bg-[#D9156B] text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-pink-100">
            <Plus className="w-5 h-5" /> Nova Malinha
          </Button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Ativas", value: "12", color: "text-blue-600" },
          { label: "Com Clientes", value: "8", color: "text-purple-600" },
          { label: "Vencendo Hoje", value: "3", color: "text-amber-600" },
          { label: "Conversão", value: "72%", color: "text-emerald-600" },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400">{s.label}</span>
              <div className={cn("text-2xl font-black mt-1", s.color)}>{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter & List */}
      <div className="space-y-6">
        <div className="flex items-center justify-between bg-white p-2 rounded-2xl shadow-sm">
          <div className="flex gap-1">
            {["todas", "ativas", "vencidas", "finalizadas"].map((f) => (
              <Button 
                key={f}
                onClick={() => setFilter(f)}
                variant={filter === f ? "default" : "ghost"}
                className={cn(
                  "h-10 px-6 rounded-xl font-bold text-xs uppercase tracking-widest transition-all",
                  filter === f ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-50"
                )}
              >
                {f}
              </Button>
            ))}
          </div>
          <div className="relative w-64 mr-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input placeholder="Buscar cliente..." className="pl-9 h-10 bg-slate-50 border-none text-sm font-bold rounded-xl" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockMalinhas.map((m) => (
            <Card key={m.id} className="border-none shadow-sm bg-white hover:shadow-md transition-all group rounded-[24px] overflow-hidden">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between mb-2">
                  <Badge className={cn("font-black text-[10px] uppercase tracking-widest px-3 py-1 border-none", statusMap[m.status as keyof typeof statusMap].color)}>
                    {statusMap[m.status as keyof typeof statusMap].label}
                  </Badge>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 group-hover:text-slate-900 transition-colors">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 font-black">
                    {m.cliente[0]}
                  </div>
                  <div>
                    <CardTitle className="text-base font-black text-slate-900">{m.cliente}</CardTitle>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{m.itens} itens selecionados</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Previsão Retorno</span>
                    <div className="flex items-center gap-2 text-sm font-black text-slate-900">
                      <Calendar className="w-4 h-4 text-[#FF2D8D]" /> {m.volta}
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Valor Condicional</span>
                    <div className="text-sm font-black text-slate-900">R$ {(m.total / 100).toFixed(2)}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" className="h-11 rounded-xl font-bold text-xs uppercase tracking-widest border-slate-200 hover:bg-slate-50">
                    <Printer className="w-4 h-4 mr-2" /> Termo
                  </Button>
                  <Button className="h-11 rounded-xl font-black text-xs uppercase tracking-widest bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-100">
                    Gerenciar <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
