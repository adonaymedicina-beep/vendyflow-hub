/**
 * VENDY360-DOC — Malinhas (vendas externas)
 * Arquivo: src/routes/app/malinhas.tsx
 *
 * Controle de produtos enviados em malinhas para vendas externas/consignação.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import {
  Package,
  Calendar,
  User,
  Plus,
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  ShoppingBag,
  ArrowLeftRight,
  Search,
  MoreVertical,
  Filter,
  Check,
  Trash2,
  Loader2,
} from "lucide-react";
import { useTenant } from "@/hooks/use-tenant";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import { PlanGate } from "@/components/PlanGate";

export const Route = createFileRoute("/app/malinhas")({
  component: () => (
    <PlanGate feature="malinha" featureName="Malinhas">
      <MalinhaFashion />
    </PlanGate>
  ),
});


type MalinhaStatus = 'Preparando' | 'Enviada' | 'Com Cliente' | 'Aprovada' | 'Venda Gerada' | 'Devolvida';

interface Malinha {
  id: string;
  status: MalinhaStatus;
  cliente: {
    nome: string;
    whatsapp: string | null;
  };
  vendedor_id: string | null;
  data_entrega: string | null;
  created_at: string;
  itens_count: number;
}

interface MalinhaItem {
  id: string;
  produto_id: string;
  variante_id: string;
  quantidade: number;
  preco_unitario_na_epoca: number;
  status: 'pendente' | 'aprovado' | 'devolvido';
  produto_nome?: string;
  variante_nome?: string;
}

const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function MalinhaFashion() {
  const [malinhas, setMalinhas] = useState<Malinha[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [novaMalinhaOpen, setNovaMalinhaOpen] = useState(false);
  
  const [selectedMalinha, setSelectedMalinha] = useState<Malinha | null>(null);
  const [itens, setItens] = useState<MalinhaItem[]>([]);
  const [detalhesOpen, setDetalhesOpen] = useState(false);
  const [gerarVendaOpen, setGerarVendaOpen] = useState(false);
  const [formaPagamento, setFormaPagamento] = useState<string>("dinheiro");
  const [parcelas, setParcelas] = useState<number>(1);
  const [gerando, setGerando] = useState(false);

  const fetchMalinhas = async () => {
    try {
      const { data, error } = await supabase
        .from('malinhas')
        .select(`
          id, 
          status, 
          created_at, 
          data_entrega,
          cliente:clientes(nome, whatsapp),
          malinha_itens(count)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      setMalinhas(data.map((m: any) => ({
        ...m,
        itens_count: m.malinha_itens?.[0]?.count || 0
      })));
    } catch (e: any) {
      toast.error("Erro ao carregar malinhas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMalinhas();
    
    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'malinhas' }, () => {
        fetchMalinhas();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchItens = async (malinhaId: string) => {
    try {
      const { data, error } = await supabase
        .from('malinha_itens')
        .select(`
          *,
          produto:produtos(nome),
          variante:produto_variantes(nome)
        `)
        .eq('malinha_id', malinhaId);

      if (error) throw error;
      setItens(data.map((i: any) => ({
        ...i,
        produto_nome: i.produto?.nome,
        variante_nome: i.variante?.nome
      })));
    } catch (e) {
      toast.error("Erro ao carregar itens da malinha");
    }
  };

  const handleOpenDetalhes = (malinha: Malinha) => {
    setSelectedMalinha(malinha);
    fetchItens(malinha.id);
    setDetalhesOpen(true);
  };

  const updateStatus = async (malinhaId: string, newStatus: MalinhaStatus) => {
    try {
      const { error } = await supabase
        .from('malinhas')
        .update({ status: newStatus })
        .eq('id', malinhaId);
      
      if (error) throw error;
      toast.success(`Status atualizado para ${newStatus}`);
      if (selectedMalinha?.id === malinhaId) {
        setSelectedMalinha({ ...selectedMalinha, status: newStatus });
      }
    } catch (e) {
      toast.error("Erro ao atualizar status");
    }
  };

  const updateItemStatus = async (itemId: string, status: 'aprovado' | 'devolvido' | 'pendente') => {
    try {
      const { error } = await supabase
        .from('malinha_itens')
        .update({ status })
        .eq('id', itemId);
      
      if (error) throw error;
      setItens(itens.map(i => i.id === itemId ? { ...i, status } : i));
      toast.success("Item atualizado");
    } catch (e) {
      toast.error("Erro ao atualizar item");
    }
  };

  const handleGerarVenda = async () => {
    if (!selectedMalinha || gerando) return;
    if (!formaPagamento) {
      toast.error("Selecione a forma de pagamento");
      return;
    }
    setGerando(true);
    try {
      const { data, error } = await supabase.rpc('converter_malinha_em_venda', {
        p_malinha_id: selectedMalinha.id,
        p_forma_pagamento: formaPagamento,
        p_parcelas: parcelas || 1,
      });
      if (error) throw error;
      const result = data as { venda_id?: string; total?: number } | null;
      toast.success(`Venda gerada com sucesso${result?.venda_id ? ` (#${result.venda_id.slice(0, 8)})` : ''}`);
      setGerarVendaOpen(false);
      setDetalhesOpen(false);
      setSelectedMalinha(null);
      await fetchMalinhas();
    } catch (e: any) {
      console.error("[malinhas] converter_malinha_em_venda", e);
      toast.error(e?.message || "Falha ao gerar venda");
    } finally {
      setGerando(false);
    }
  };


  const getStatusBadge = (status: MalinhaStatus) => {
    const styles: Record<MalinhaStatus, string> = {
      'Preparando': 'bg-slate-100 text-slate-700 border-slate-200',
      'Enviada': 'bg-blue-100 text-blue-700 border-blue-200',
      'Com Cliente': 'bg-purple-100 text-purple-700 border-purple-200',
      'Aprovada': 'bg-amber-100 text-amber-700 border-amber-200',
      'Venda Gerada': 'bg-green-100 text-green-700 border-green-200',
      'Devolvida': 'bg-orange-100 text-orange-700 border-orange-200',
    };
    return <Badge variant="outline" className={cn("font-bold uppercase text-[10px]", styles[status])}>{status}</Badge>;
  };

  const filteredMalinhas = malinhas.filter(m => 
    m.cliente.nome.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <Package className="w-8 h-8 text-blue-600" />
            Malinha Fashion
          </h1>
          
        </div>
        <Button className="h-12 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 font-bold gap-2" onClick={() => setNovaMalinhaOpen(true)}>
          <Plus className="w-5 h-5" />
          Nova Malinha
        </Button>
      </div>

      <Dialog open={novaMalinhaOpen} onOpenChange={setNovaMalinhaOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Malinha</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-500">
            Use o módulo de Malinhas para registrar saídas de produtos para revendedoras.
            Selecione uma revendedora e os produtos abaixo para criar uma nova malinha.
          </p>
          <div className="pt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNovaMalinhaOpen(false)}>Fechar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-none shadow-sm bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-blue-600 mb-2">
              <Truck className="w-5 h-5" />
              <span className="font-bold uppercase text-xs tracking-wider">Enviadas</span>
            </div>
            <p className="text-2xl font-black">{malinhas.filter(m => m.status === 'Enviada').length}</p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-purple-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-purple-600 mb-2">
              <Clock className="w-5 h-5" />
              <span className="font-bold uppercase text-xs tracking-wider">Com Cliente</span>
            </div>
            <p className="text-2xl font-black">{malinhas.filter(m => m.status === 'Com Cliente').length}</p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-amber-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-amber-600 mb-2">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-bold uppercase text-xs tracking-wider">Aguardando Venda</span>
            </div>
            <p className="text-2xl font-black">{malinhas.filter(m => m.status === 'Aprovada').length}</p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-green-600 mb-2">
              <ShoppingBag className="w-5 h-5" />
              <span className="font-bold uppercase text-xs tracking-wider">Convertidas</span>
            </div>
            <p className="text-2xl font-black">{malinhas.filter(m => m.status === 'Venda Gerada').length}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm bg-white overflow-hidden">
        <CardHeader className="pb-0">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input 
                placeholder="Buscar por cliente..." 
                className="pl-10 h-11 bg-slate-50 border-none rounded-xl font-medium"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 mt-6">
          <ScrollArea className="h-[500px]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white/80 backdrop-blur-md z-10">
                <tr className="border-b border-slate-100">
                  <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-widest">Cliente</th>
                  <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-widest">Status</th>
                  <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-widest">Peças</th>
                  <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-widest">Criada em</th>
                  <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-widest">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredMalinhas.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                          {m.cliente.nome.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{m.cliente.nome}</p>
                          <p className="text-xs text-slate-400 font-medium">{m.cliente.whatsapp || 'Sem WhatsApp'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(m.status)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 font-bold text-slate-600">
                        <Package className="w-4 h-4 text-slate-400" />
                        {m.itens_count}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-500">
                      {format(new Date(m.created_at), "dd/MM 'às' HH:mm", { locale: ptBR })}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          className="rounded-lg font-bold text-xs"
                          onClick={() => handleOpenDetalhes(m)}
                        >
                          Gerenciar
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 rounded-xl p-2">
                            <DropdownMenuItem className="rounded-lg font-bold text-xs gap-2" onClick={() => updateStatus(m.id, 'Enviada')}>
                              <Truck className="w-3.5 h-3.5" /> Marcar Enviada
                            </DropdownMenuItem>
                            <DropdownMenuItem className="rounded-lg font-bold text-xs gap-2" onClick={() => updateStatus(m.id, 'Com Cliente')}>
                              <User className="w-3.5 h-3.5" /> Marcar Com Cliente
                            </DropdownMenuItem>
                            <DropdownMenuItem className="rounded-lg font-bold text-xs gap-2" onClick={() => updateStatus(m.id, 'Devolvida')}>
                              <ArrowLeftRight className="w-3.5 h-3.5" /> Devolvida Integral
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredMalinhas.length === 0 && !loading && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-medium italic">
                      Nenhuma malinha encontrada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Dialog de Detalhes / Gerenciamento */}
      <Dialog open={detalhesOpen} onOpenChange={setDetalhesOpen}>
        <DialogContent className="max-w-3xl rounded-3xl p-0 overflow-hidden">
          <DialogHeader className="p-6 bg-slate-50 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-xl font-black flex items-center gap-2">
                  <Package className="w-6 h-6 text-blue-600" />
                  Gerenciar Malinha
                </DialogTitle>
                <DialogDescription className="font-bold text-slate-400">
                  {selectedMalinha?.cliente.nome} • {selectedMalinha?.status}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          
          <div className="p-6">
            <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
              {(['Preparando', 'Enviada', 'Com Cliente', 'Aprovada', 'Devolvida'] as MalinhaStatus[]).map((s) => (
                <Button
                  key={s}
                  variant={selectedMalinha?.status === s ? "default" : "outline"}
                  size="sm"
                  className={cn(
                    "rounded-full font-bold text-[10px] uppercase tracking-wider h-7 px-4",
                    selectedMalinha?.status === s && "bg-blue-600"
                  )}
                  onClick={() => selectedMalinha && updateStatus(selectedMalinha.id, s)}
                >
                  {s}
                </Button>
              ))}
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-black uppercase text-slate-400 tracking-widest">Itens Selecionados ({itens.length})</h3>
              <ScrollArea className="h-[300px] pr-4">
                <div className="space-y-3">
                  {itens.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-300">
                          <Package className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 leading-tight">{item.produto_nome}</p>
                          <p className="text-xs text-slate-400 font-bold uppercase">{item.variante_nome} • {brl(item.preco_unitario_na_epoca)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={cn(
                          "uppercase text-[9px] font-black",
                          item.status === 'aprovado' ? "bg-green-100 text-green-700 hover:bg-green-100" :
                          item.status === 'devolvido' ? "bg-red-100 text-red-700 hover:bg-red-100" :
                          "bg-slate-200 text-slate-600 hover:bg-slate-200"
                        )}>
                          {item.status}
                        </Badge>
                        <div className="flex items-center bg-white rounded-lg p-0.5 border border-slate-200 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 text-green-600 hover:bg-green-50"
                            onClick={() => updateItemStatus(item.id, 'aprovado')}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 text-red-600 hover:bg-red-50"
                            onClick={() => updateItemStatus(item.id, 'devolvido')}
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>

          <DialogFooter className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between sm:justify-between">
            <div className="text-left">
              <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Total Estimado</p>
              <p className="text-xl font-black text-slate-800">
                {brl(itens.reduce((acc, i) => acc + i.preco_unitario_na_epoca * i.quantidade, 0))}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="rounded-2xl font-bold" onClick={() => setDetalhesOpen(false)}>Fechar</Button>
              <Button 
                disabled={
                  itens.filter(i => i.status === 'aprovado').length === 0 ||
                  selectedMalinha?.status === 'Venda Gerada'
                }
                className="bg-green-600 hover:bg-green-700 text-white rounded-2xl font-bold px-8 shadow-lg shadow-green-200 gap-2"
                onClick={() => {
                  setFormaPagamento("dinheiro");
                  setParcelas(1);
                  setGerarVendaOpen(true);
                }}
              >
                Gerar Venda
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={gerarVendaOpen} onOpenChange={(o) => !gerando && setGerarVendaOpen(o)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Gerar Venda da Malinha</DialogTitle>
            <DialogDescription>
              Confirme a forma de pagamento para converter os itens aprovados em uma venda real.
              Estoque, financeiro e comissão serão atualizados.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Total da venda</p>
              <p className="text-2xl font-black text-slate-800">
                {brl(itens.filter(i => i.status === 'aprovado').reduce((acc, i) => acc + i.preco_unitario_na_epoca * i.quantidade, 0))}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {itens.filter(i => i.status === 'aprovado').length} item(ns) aprovado(s)
              </p>
            </div>

            <div>
              <label className="text-sm font-bold text-slate-700 mb-2 block">Forma de pagamento</label>
              <select
                value={formaPagamento}
                onChange={(e) => setFormaPagamento(e.target.value)}
                disabled={gerando}
                className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="dinheiro">Dinheiro</option>
                <option value="pix">PIX</option>
                <option value="debito">Cartão de Débito</option>
                <option value="credito">Cartão de Crédito</option>
                <option value="crediario">Crediário</option>
                <option value="boleto">Boleto</option>
                <option value="credito_loja">Crédito na Loja</option>
                <option value="saldo_troca">Saldo de Troca</option>
              </select>
            </div>

            {(formaPagamento === 'credito' || formaPagamento === 'crediario') && (
              <div>
                <label className="text-sm font-bold text-slate-700 mb-2 block">Parcelas</label>
                <Input
                  type="number"
                  min={1}
                  max={24}
                  value={parcelas}
                  onChange={(e) => setParcelas(Math.max(1, parseInt(e.target.value || '1', 10)))}
                  disabled={gerando}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setGerarVendaOpen(false)} disabled={gerando}>
              Cancelar
            </Button>
            <Button
              onClick={handleGerarVenda}
              disabled={gerando}
              className="bg-green-600 hover:bg-green-700 text-white font-bold"
            >
              {gerando ? "Gerando..." : "Confirmar e Gerar Venda"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default MalinhaFashion;
