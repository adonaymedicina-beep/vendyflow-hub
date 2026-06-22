import { createFileRoute } from "@tanstack/react-router";
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  Star, 
  MessageCircle, 
  History, 
  MoreVertical,
  Smartphone,
  Gift,
  AlertCircle,
  ChevronRight,
  TrendingUp,
  Loader2,
  Trash2,
  Heart
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ClienteForm } from "@/components/crm/ClienteForm";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/app/crm")({
  component: CRM,
});

function CRM() {
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: clientes, isLoading } = useQuery({
    queryKey: ["clientes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("*")
        .order("nome");
      if (error) throw error;
      return data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("clientes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clientes"] });
      toast.success("Cliente excluído!");
    }
  });

  const getStatus = (cliente: any) => {
    if (!cliente.ultima_compra) return "inativo";
    const last = new Date(cliente.ultima_compra);
    const now = new Date();
    const diff = (now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24);
    
    if (cliente.total_compras > 100000) return "vip";
    if (diff > 60) return "em_risco";
    if (diff > 120) return "inativo";
    return "ativo";
  };

  const statusMap = {
    vip: { label: "VIP", color: "bg-purple-100 text-purple-600", border: "border-purple-200" },
    ativo: { label: "Ativo", color: "bg-emerald-100 text-emerald-600", border: "border-emerald-200" },
    em_risco: { label: "Em Risco", color: "bg-amber-100 text-amber-600", border: "border-amber-200" },
    inativo: { label: "Inativo", color: "bg-red-100 text-red-600", border: "border-red-200" },
  };

  const filteredClientes = clientes?.filter(c => 
    c.nome.toLowerCase().includes(search.toLowerCase()) || 
    c.whatsapp?.includes(search) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  const totalVIP = filteredClientes?.filter(c => getStatus(c) === "vip").length || 0;
  const totalRisco = filteredClientes?.filter(c => getStatus(c) === "em_risco").length || 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Gestão de Clientes (CRM)</h1>
            <p className="text-slate-500 font-bold text-sm">Centralize histórico, fidelidade e automações</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-semibold h-12 rounded-xl border-slate-200">
             Exportar
          </Button>
          <Button 
            onClick={() => setIsFormOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2 h-12 rounded-xl shadow-lg shadow-blue-100"
          >
            <UserPlus className="w-5 h-5" /> Novo Cliente
          </Button>
          <Button 
            asChild
            variant="outline"
            className="font-semibold h-12 rounded-xl border-slate-200 gap-2"
          >
            <Link to="/app/nps">
              <Heart className="w-5 h-5 text-red-500" /> NPS
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Base Total", value: filteredClientes?.length.toString() || "0", sub: "Clientes ativos", icon: <Users className="w-4 h-4" /> },
          { label: "Clientes VIP", value: totalVIP.toString(), sub: "Gasto > R$ 1.000", icon: <Star className="w-4 h-4 text-purple-500" /> },
          { label: "Em Risco", value: totalRisco.toString(), sub: "Sem compra 60d+", icon: <AlertCircle className="w-4 h-4 text-amber-500" /> },
          { label: "Recuperados", value: "0", sub: "Este mês", icon: <TrendingUp className="w-4 h-4 text-emerald-500" /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{s.label}</span>
                <div className="text-slate-300">{s.icon}</div>
              </div>
              <div className="text-2xl font-semibold text-slate-900">{s.value}</div>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-none shadow-sm bg-white rounded-xl overflow-hidden">
            <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input 
                    placeholder="Buscar por nome, WhatsApp..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl" 
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[600px]">
                <div className="divide-y divide-slate-50">
                  {isLoading ? (
                    <div className="p-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>
                  ) : filteredClientes?.length === 0 ? (
                    <div className="p-20 text-center text-slate-400 font-bold">Nenhum cliente encontrado.</div>
                  ) : (
                    filteredClientes?.map((c) => {
                      const status = getStatus(c);
                      return (
                        <div key={c.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer group">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 font-semibold group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                              {c.nome[0]}
                            </div>
                            <div>
                              <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                                {c.nome}
                                <Badge className={cn("font-semibold text-[9px] uppercase tracking-widest px-2 py-0.5 border", statusMap[status as keyof typeof statusMap].color, statusMap[status as keyof typeof statusMap].border)}>
                                  {statusMap[status as keyof typeof statusMap].label}
                                </Badge>
                              </h4>
                              <div className="flex items-center gap-3 mt-1">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                  <Smartphone className="w-3 h-3" /> {c.whatsapp || "Sem whats"}
                                </p>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                  <History className="w-3 h-3" /> Última: {c.ultima_compra ? new Date(c.ultima_compra).toLocaleDateString() : "Nunca"}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-8">
                            {typeof c.score_rfv === 'number' && c.score_rfv > 0 && (
                              <div className="text-right">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-300 block mb-1">Score RFV</span>
                                <span className={cn(
                                  "text-sm font-semibold",
                                  c.score_rfv >= 75 ? "text-emerald-600" :
                                  c.score_rfv >= 50 ? "text-blue-600" :
                                  c.score_rfv >= 25 ? "text-amber-600" : "text-red-500"
                                )}>
                                  {c.score_rfv} • {c.score_rfv >= 75 ? "Campeão" : c.score_rfv >= 50 ? "Leal" : c.score_rfv >= 25 ? "Potencial" : "Em risco"}
                                </span>
                              </div>
                            )}
                            <div className="text-right">
                              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-300 block mb-1">Gasto Total</span>
                              <span className="text-sm font-semibold text-slate-900">R$ {((c.total_compras || 0) / 100).toLocaleString('pt-BR')}</span>
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300 hover:text-slate-900">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="rounded-xl font-bold">
                                <DropdownMenuItem className="cursor-pointer">Ver Perfil</DropdownMenuItem>
                                <DropdownMenuItem 
                                  className="text-red-600 cursor-pointer"
                                  onClick={() => deleteMutation.mutate(c.id)}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" /> Excluir
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar CRM */}
        <div className="space-y-8">
          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-xl p-6 overflow-hidden relative">
             <div className="absolute top-0 right-0 p-4 opacity-10">
               <MessageCircle className="w-24 h-24" />
             </div>
             <h3 className="text-lg font-semibold mb-6 flex items-center gap-2 relative z-10">
               <Gift className="w-5 h-5 text-blue-400" /> Fidelidade & Cashback
             </h3>
             <div className="space-y-4 relative z-10">
               <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                 <div className="flex justify-between items-center mb-2">
                   <span className="text-[10px] font-semibold uppercase tracking-widest text-white/50">Regra Ativa</span>
                   <Badge className="bg-emerald-500 text-[9px] font-semibold border-none">EM DIA</Badge>
                 </div>
                 <div className="text-xl font-semibold">1 Ponto = R$ 1,00</div>
                 <p className="text-[10px] font-bold text-white/40 mt-1 uppercase tracking-widest">Resgate mín: 500 pontos</p>
               </div>
               <Button className="w-full bg-blue-600 hover:bg-blue-700 h-11 rounded-xl font-semibold text-xs uppercase tracking-widest shadow-lg shadow-blue-900">
                 Configurar Regras
               </Button>
             </div>
          </Card>

          <Card className="border-none shadow-sm bg-white rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-6">Automações Sugeridas</h3>
            <div className="space-y-4">
               {[
                 { t: "Pós-Venda Automático", d: "Envia mensagem 2h após a compra", active: true },
                 { t: "Lembrete de Inatividade", d: "Ativa clientes sem compra há 60 dias", active: true },
                 { t: "Aniversariantes", d: "Cupom especial no dia do niver", active: false },
               ].map((aut, i) => (
                 <div key={i} className="p-4 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
                   <div>
                     <p className="text-sm font-semibold text-slate-900">{aut.t}</p>
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{aut.d}</p>
                   </div>
                   <div className={cn("w-10 h-6 rounded-full p-1 transition-all cursor-pointer", aut.active ? "bg-blue-600" : "bg-slate-200")}>
                     <div className={cn("w-4 h-4 bg-white rounded-full transition-transform", aut.active ? "translate-x-4" : "translate-x-0")}></div>
                   </div>
                 </div>
               ))}
            </div>
          </Card>

          <Card className="border-none shadow-sm bg-amber-50 rounded-xl p-6 border border-amber-100">
             <div className="flex items-center gap-3 text-amber-600 mb-4">
                <AlertCircle className="w-6 h-6" />
                <h3 className="font-semibold text-sm uppercase tracking-widest">Atenção Gerente</h3>
             </div>
             <p className="text-xs font-bold text-amber-700 leading-relaxed">
               Sua base de clientes <span className="font-semibold">Em Risco</span> aumentou nos últimos 7 dias. Recomendamos disparar uma campanha de reativação.
             </p>
             <Button variant="link" className="text-amber-600 font-semibold text-xs uppercase tracking-widest p-0 mt-4 h-auto">
               Ver Clientes em Risco <ChevronRight className="w-4 h-4 inline" />
             </Button>
          </Card>
        </div>
      </div>

      <ClienteForm 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen} 
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ["clientes"] })} 
      />
    </div>
  );
}
