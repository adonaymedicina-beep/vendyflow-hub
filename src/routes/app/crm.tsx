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
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Clientes</h1>
            <p className="text-sm text-muted-foreground">Histórico, fidelidade e automações em um só lugar</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">Exportar</Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/app/nps">
              <Heart className="w-4 h-4 text-destructive" /> NPS
            </Link>
          </Button>
          <Button onClick={() => setIsFormOpen(true)} size="sm">
            <UserPlus className="w-4 h-4" /> Novo cliente
          </Button>
        </div>
      </div>

      {/* Stats Row — hierarquia: 1 principal + 3 secundários */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {[
          { label: "Base Total", value: filteredClientes?.length.toString() || "0", sub: "Clientes ativos", icon: <Users className="w-4 h-4 text-muted-foreground" />, primary: true },
          { label: "Clientes VIP", value: totalVIP.toString(), sub: "Gasto > R$ 1.000", icon: <Star className="w-4 h-4 text-muted-foreground" /> },
          { label: "Em Risco", value: totalRisco.toString(), sub: "Sem compra 60d+", icon: <AlertCircle className="w-4 h-4 text-muted-foreground" /> },
          { label: "Recuperados", value: "0", sub: "Este mês", icon: <TrendingUp className="w-4 h-4 text-muted-foreground" /> },
        ].map((s, i) => (
          <Card key={i}>
            <CardContent className={cn("p-4", s.primary && "p-5")}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground">{s.label}</span>
                {s.icon}
              </div>
              <div className={cn("tracking-tight text-foreground leading-none", s.primary ? "text-2xl font-bold" : "text-xl font-semibold")}>{s.value}</div>
              <p className="text-xs text-muted-foreground mt-2">{s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>


      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="p-4 border-b border-border flex flex-row items-center justify-between">
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nome, WhatsApp, e-mail…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-9 text-sm"
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[600px]">
                <div className="divide-y divide-border">
                  {isLoading ? (
                    <div className="p-16 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                  ) : filteredClientes?.length === 0 ? (
                    <div className="p-16 text-center text-sm text-muted-foreground">Nenhum cliente encontrado.</div>
                  ) : (
                    filteredClientes?.map((c) => {
                      const status = getStatus(c);
                      const st = statusMap[status as keyof typeof statusMap];
                      return (
                        <div key={c.id} className="px-4 py-3 flex items-center justify-between hover:bg-muted/60 transition-colors cursor-pointer group">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 bg-muted rounded-full flex items-center justify-center text-sm font-semibold text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
                              {c.nome[0]?.toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-medium text-foreground truncate">{c.nome}</h4>
                                <Badge className={cn("text-[10px] font-medium px-1.5 py-0 h-5 border", st.color, st.border)}>
                                  {st.label}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Smartphone className="w-3 h-3" /> {c.whatsapp || "—"}
                                </span>
                                <span className="flex items-center gap-1">
                                  <History className="w-3 h-3" /> {c.ultima_compra ? new Date(c.ultima_compra).toLocaleDateString('pt-BR') : "Sem compras"}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-6 shrink-0">
                            {typeof c.score_rfv === 'number' && c.score_rfv > 0 && (
                              <div className="text-right hidden md:block">
                                <span className="text-[11px] text-muted-foreground block">RFV</span>
                                <span className={cn(
                                  "text-sm font-semibold",
                                  c.score_rfv >= 75 ? "text-emerald-600" :
                                  c.score_rfv >= 50 ? "text-primary" :
                                  c.score_rfv >= 25 ? "text-amber-600" : "text-destructive"
                                )}>
                                  {c.score_rfv}
                                </span>
                              </div>
                            )}
                            <div className="text-right">
                              <span className="text-[11px] text-muted-foreground block">Total</span>
                              <span className="text-sm font-semibold text-foreground">R$ {((c.total_compras || 0) / 100).toLocaleString('pt-BR')}</span>
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem className="cursor-pointer">Ver perfil</DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive cursor-pointer"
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
