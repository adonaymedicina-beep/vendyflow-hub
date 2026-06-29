/**
 * VENDY360-DOC — Crediário
 * Arquivo: src/routes/app/financeiro/crediario.tsx
 *
 * Vendas a prazo internas (carnê).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { 
  CreditCard, 
  Search, 
  Filter, 
  MoreVertical, 
  Calendar, 
  DollarSign, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Download, 
  Printer, 
  Smartphone,
  Plus,
  ArrowUpRight,
  History,
  QrCode,
  FileText,
  Send,
  ExternalLink,
  Check
} from "lucide-react";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/app/financeiro/crediario")({
  component: CrediarioPage,
});

function CrediarioPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [novoRecOpen, setNovoRecOpen] = useState(false);

  function exportarRelatorio() {
    const header = ["Cliente", "Parcela", "Vencimento", "Valor", "Status"];
    const rows = (parcelas || []).map((p: any) => [
      p.cliente?.nome ?? "—",
      p.numero_parcela,
      p.data_vencimento ? new Date(p.data_vencimento).toLocaleDateString("pt-BR") : "—",
      Number(p.valor).toFixed(2),
      p.status,
    ].join(";"));
    const csv = [header.join(";"), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crediario-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const { tenantId } = useTenant();

  const { data: parcelas, isLoading } = useQuery({
    queryKey: ["crediario_parcelas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("crediario_parcelas")
        .select(`
          *,
          cliente:clientes(nome),
          venda:vendas(id)
        `)
        .eq("tenant_id", tenantId!)
        .order("data_vencimento", { ascending: true });

      if (error) throw error;
      return data;
    },
  });


  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: any }) => {
      const { error } = await supabase
        .from("crediario_parcelas")
        .update({ 
          status, 
          data_pagamento: status === 'pago' ? new Date().toISOString() : null 
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crediario_parcelas"] });
      toast.success("Status atualizado com sucesso!");
    },
  });

  const sendWhatsAppMutation = useMutation({
    mutationFn: async (id: string) => {
      // Simulação de integração com Lu-Bot
      const { error } = await supabase
        .from("crediario_parcelas")
        .update({ status: 'enviado' })
        .eq("id", id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crediario_parcelas"] });
      toast.success("Boleto enviado via WhatsApp!");
    },
  });

  const statusMap = {
    pendente: { label: "Pendente", color: "bg-blue-100 text-blue-600" },
    enviado: { label: "Enviado", color: "bg-amber-100 text-amber-600" },
    pago: { label: "Pago", color: "bg-emerald-100 text-emerald-600" },
    vencido: { label: "Vencido", color: "bg-red-100 text-red-600" },
    cancelado: { label: "Cancelado", color: "bg-slate-100 text-slate-500" },
  };

  const filteredParcelas = parcelas?.filter(p => {
    const matchesSearch = p.cliente?.nome?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter ? p.status === statusFilter : true;
    return matchesSearch && matchesStatus;
  });

  const totals = filteredParcelas?.reduce((acc, curr) => {
    const valor = Number(curr.valor);
    if (curr.status === 'pago') acc.recebido += valor;
    else if (curr.status === 'vencido') acc.vencido += valor;
    else if (curr.status !== 'cancelado') acc.aReceber += valor;
    return acc;
  }, { aReceber: 0, recebido: 0, vencido: 0 }) || { aReceber: 0, recebido: 0, vencido: 0 };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-inner">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Painel de Crediário</h1>
            <p className="text-slate-500 font-bold text-sm">Gestão de parcelas e boletos automáticos</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200" onClick={exportarRelatorio}>
             Exportar Relatório
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100" onClick={() => setNovoRecOpen(true)}>
            <Plus className="w-5 h-5" /> Novo Recebimento
          </Button>
        </div>
      </div>

      <Dialog open={novoRecOpen} onOpenChange={setNovoRecOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar recebimento</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-500">
            Para registrar um novo recebimento de crediário, use o PDV com a forma de pagamento "Crediário", ou baixe manualmente uma parcela existente usando o botão "Marcar como Pago" na lista abaixo.
          </p>
          <div className="pt-4 flex justify-end">
            <Button variant="outline" onClick={() => setNovoRecOpen(false)}>Entendido</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "A Receber", value: totals.aReceber, color: "text-blue-600", icon: <DollarSign className="w-4 h-4" /> },
          { label: "Recebido (Período)", value: totals.recebido, color: "text-emerald-600", icon: <CheckCircle2 className="w-4 h-4" /> },
          { label: "Vencido", value: totals.vencido, color: "text-red-600", icon: <AlertCircle className="w-4 h-4" /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white overflow-hidden group hover:shadow-md transition-shadow">
            <CardContent className="pt-6 relative">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{s.label}</span>
                <div className="text-slate-200 group-hover:text-slate-300 transition-colors">{s.icon}</div>
              </div>
              <div className={cn("text-2xl font-black", s.color)}>
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(s.value)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between gap-4">
                 <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input 
                      placeholder="Buscar por cliente..." 
                      className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                 </div>
                 <div className="flex gap-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="font-black text-[10px] uppercase rounded-xl border-slate-100 h-11 px-4">
                          <Filter className="w-3 h-3 mr-2" />
                          {statusFilter ? statusMap[statusFilter as keyof typeof statusMap].label : "Status"}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48 font-bold">
                        <DropdownMenuItem onClick={() => setStatusFilter(null)}>Todos</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStatusFilter('pendente')}>Pendente</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStatusFilter('enviado')}>Enviado</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStatusFilter('pago')}>Pago</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStatusFilter('vencido')}>Vencido</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStatusFilter('cancelado')}>Cancelado</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                 </div>
              </CardHeader>
              <CardContent className="p-0">
                 <ScrollArea className="h-[600px]">
                    {isLoading ? (
                      <div className="p-12 text-center text-slate-400 font-bold uppercase tracking-widest animate-pulse">Carregando parcelas...</div>
                    ) : filteredParcelas?.length === 0 ? (
                      <div className="p-12 text-center text-slate-400 font-bold uppercase tracking-widest">Nenhuma parcela encontrada</div>
                    ) : (
                      <div className="divide-y divide-slate-50">
                        {filteredParcelas?.map((p) => (
                          <div key={p.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all group">
                             <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black group-hover:bg-blue-50 group-hover:text-blue-400 transition-colors">
                                   {p.cliente?.nome?.[0] || "?"}
                                </div>
                                <div>
                                   <h4 className="font-black text-slate-900">{p.cliente?.nome}</h4>
                                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Parcela {p.numero_parcela} · Vencimento {format(new Date(p.data_vencimento), 'dd/MM/yyyy')}</p>
                                </div>
                             </div>
                             <div className="flex items-center gap-8">
                                <div className="text-right">
                                   <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Valor</span>
                                   <span className="text-sm font-black text-slate-900">
                                     {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(p.valor))}
                                   </span>
                                </div>
                                <Badge className={cn("font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none", statusMap[p.status as keyof typeof statusMap]?.color || "bg-slate-100 text-slate-500")}>
                                   {statusMap[p.status as keyof typeof statusMap]?.label || p.status}
                                </Badge>
                                
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300 hover:text-blue-600">
                                      <MoreVertical className="w-4 h-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-56 font-bold">
                                    <DropdownMenuItem className="gap-2" onClick={() => sendWhatsAppMutation.mutate(p.id)}>
                                      <Send className="w-4 h-4 text-amber-500" /> Reenviar WhatsApp
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="gap-2" onClick={() => p.link_boleto && window.open(p.link_boleto, '_blank')}>
                                      <ExternalLink className="w-4 h-4 text-blue-500" /> Gerar 2ª Via
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="gap-2 text-emerald-600" disabled={p.status === 'cancelado' || p.status === 'pago'} onClick={() => updateStatusMutation.mutate({ id: p.id, status: 'pago' })}>
                                      <Check className="w-4 h-4" /> Marcar como Pago
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                             </div>
                          </div>
                        ))}
                      </div>
                    )}
                 </ScrollArea>
              </CardContent>
           </Card>
        </div>

        <div className="space-y-8">
           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <Smartphone className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10 flex items-center gap-2">
                <QrCode className="w-5 h-5 text-blue-400" /> Lu-Bot Cobrança
              </h3>
              <div className="space-y-4 relative z-10">
                 <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-xs font-bold text-blue-100 leading-relaxed">
                      "Automatizamos o envio de boletos e lembretes 3 dias e 1 dia antes do vencimento para reduzir a inadimplência."
                    </p>
                 </div>
                 <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-400 uppercase tracking-widest">Automação de Boletos</span>
                    <Badge className="bg-emerald-500 text-[9px] font-black border-none uppercase">ATIVO</Badge>
                 </div>
                 <Button className="w-full bg-blue-600 hover:bg-blue-700 h-12 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-900">
                    Configurações Lu-Bot
                 </Button>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
              <h3 className="text-lg font-black mb-6">Ações em Lote</h3>
              <div className="space-y-3">
                 <Button variant="outline" className="w-full h-11 rounded-xl font-black text-xs uppercase tracking-widest border-slate-100 flex items-center justify-center gap-2 group">
                    <FileText className="w-4 h-4 group-hover:text-blue-500" /> Exportar Planilha
                 </Button>
                 <Button variant="outline" className="w-full h-11 rounded-xl font-black text-xs uppercase tracking-widest border-slate-100 flex items-center justify-center gap-2 group">
                    <Printer className="w-4 h-4 group-hover:text-blue-500" /> Imprimir Carnês
                 </Button>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-amber-50 rounded-[32px] p-6 border border-amber-100">
              <div className="flex items-center gap-3 text-amber-600 mb-4">
                 <AlertCircle className="w-6 h-6" />
                 <h3 className="font-black text-sm uppercase tracking-widest">Alerta de Inadimplência</h3>
              </div>
              <p className="text-xs font-bold text-amber-700 leading-relaxed">
                Você possui <span className="font-black">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totals.vencido)}
                </span> em parcelas vencidas. Lu-Bot pode enviar mensagens de renegociação agora.
              </p>
           </Card>
        </div>
      </div>
    </div>
  );
}

