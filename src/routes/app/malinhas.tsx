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

type MalinhaStatus =
  | "Preparando"
  | "Enviada"
  | "Com Cliente"
  | "Aprovada"
  | "Venda Gerada"
  | "Devolvida";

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
  status: "pendente" | "aprovado" | "devolvido";
  produto_nome?: string;
  variante_nome?: string;
}

const brl = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function MalinhaFashion() {
  const { tenantId } = useTenant();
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

  // Nova Malinha — dados de suporte e formulário
  const [lojas, setLojas] = useState<Array<{ id: string; nome: string }>>([]);
  const [clientesList, setClientesList] = useState<Array<{ id: string; nome: string }>>([]);
  const [vendedoresList, setVendedoresList] = useState<
    Array<{ user_id: string; nome: string | null }>
  >([]);
  const [produtosList, setProdutosList] = useState<any[]>([]);
  const [formLoading, setFormLoading] = useState(false);
  const [criando, setCriando] = useState(false);
  const [novaLojaId, setNovaLojaId] = useState<string>("");
  const [novaClienteId, setNovaClienteId] = useState<string>("");
  const [novaVendedorId, setNovaVendedorId] = useState<string>("");
  const [novaDataEntrega, setNovaDataEntrega] = useState<string>("");
  const [novaObservacoes, setNovaObservacoes] = useState<string>("");
  const [novaItens, setNovaItens] = useState<
    Array<{
      produto_id: string;
      variante_id: string;
      quantidade: number;
      preco_unitario: number;
      produto_nome?: string;
      variante_nome?: string;
      estoque?: number;
    }>
  >([]);
  const [addProdutoId, setAddProdutoId] = useState<string>("");
  const [addVarianteId, setAddVarianteId] = useState<string>("");

  const resetNovaMalinha = () => {
    setNovaLojaId("");
    setNovaClienteId("");
    setNovaVendedorId("");
    setNovaDataEntrega("");
    setNovaObservacoes("");
    setNovaItens([]);
    setAddProdutoId("");
    setAddVarianteId("");
  };

  const loadFormData = async () => {
    if (!tenantId) return;
    setFormLoading(true);
    try {
      const [lojasRes, clisRes, vendsRes, prodsRes] = await Promise.all([
        supabase.from("lojas").select("id, nome").eq("tenant_id", tenantId),
        supabase
          .from("clientes")
          .select("id, nome")
          .eq("tenant_id", tenantId)
          .order("nome")
          .limit(500),
        supabase
          .from("tenant_members")
          .select("user_id, nome, role, ativo")
          .eq("tenant_id", tenantId)
          .in("role", ["vendedor", "gerente", "admin", "caixa"])
          .eq("ativo", true),
        supabase
          .from("produtos")
          .select("id, nome, preco, produto_variantes(id, nome, estoque, preco)")
          .eq("tenant_id", tenantId)
          .eq("ativo", true)
          .eq("produto_variantes.ativo", true)
          .limit(500),
      ]);
      if (lojasRes.error) throw lojasRes.error;
      if (clisRes.error) throw clisRes.error;
      if (vendsRes.error) throw vendsRes.error;
      if (prodsRes.error) throw prodsRes.error;
      setLojas(lojasRes.data || []);
      setClientesList(clisRes.data || []);
      setVendedoresList((vendsRes.data || []) as any);
      setProdutosList(prodsRes.data || []);
      if ((lojasRes.data || []).length === 1) setNovaLojaId(lojasRes.data![0].id);
    } catch (e: any) {
      console.error("[malinhas] loadFormData", e);
      toast.error("Falha ao carregar dados para nova malinha");
    } finally {
      setFormLoading(false);
    }
  };

  const handleOpenNovaMalinha = () => {
    resetNovaMalinha();
    setNovaMalinhaOpen(true);
    loadFormData();
  };

  const produtoSelecionadoAdd = produtosList.find((p) => p.id === addProdutoId);
  const variantesDoProduto: any[] = produtoSelecionadoAdd?.produto_variantes || [];

  const handleAddItem = () => {
    if (!addProdutoId || !addVarianteId) {
      toast.error("Selecione produto e variante");
      return;
    }
    if (novaItens.some((i) => i.variante_id === addVarianteId)) {
      toast.error("Variante já adicionada");
      return;
    }
    const produto = produtosList.find((p) => p.id === addProdutoId);
    const variante = (produto?.produto_variantes || []).find((v: any) => v.id === addVarianteId);
    if (!produto || !variante) return;
    const preco = variante.preco ?? produto.preco ?? 0;
    if ((variante.estoque ?? 0) <= 0) {
      toast.error("Variante sem estoque disponível");
      return;
    }
    setNovaItens((prev) => [
      ...prev,
      {
        produto_id: produto.id,
        variante_id: variante.id,
        quantidade: 1,
        preco_unitario: preco,
        produto_nome: produto.nome,
        variante_nome: variante.nome,
        estoque: variante.estoque ?? 0,
      },
    ]);
    setAddProdutoId("");
    setAddVarianteId("");
  };

  const updateItemLocal = (
    variante_id: string,
    patch: Partial<{ quantidade: number; preco_unitario: number }>,
  ) => {
    setNovaItens((prev) =>
      prev.map((i) => (i.variante_id === variante_id ? { ...i, ...patch } : i)),
    );
  };
  const removeItemLocal = (variante_id: string) => {
    setNovaItens((prev) => prev.filter((i) => i.variante_id !== variante_id));
  };

  const totalNovaMalinha = novaItens.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);

  const handleCriarMalinha = async () => {
    if (!tenantId) {
      toast.error("Tenant não identificado");
      return;
    }
    if (!novaLojaId) {
      toast.error("Selecione a loja");
      return;
    }
    if (!novaClienteId) {
      toast.error("Selecione o cliente");
      return;
    }
    if (!novaVendedorId) {
      toast.error("Selecione o vendedor");
      return;
    }
    if (novaItens.length === 0) {
      toast.error("Adicione ao menos um item");
      return;
    }
    for (const i of novaItens) {
      if (i.quantidade <= 0) {
        toast.error("Quantidade inválida");
        return;
      }
      if (i.estoque !== undefined && i.quantidade > i.estoque) {
        toast.error(`Estoque insuficiente para ${i.variante_nome}`);
        return;
      }
      if (i.preco_unitario < 0) {
        toast.error("Preço inválido");
        return;
      }
    }
    setCriando(true);
    try {
      const payload = {
        tenant_id: tenantId,
        loja_id: novaLojaId,
        cliente_id: novaClienteId,
        vendedor_id: novaVendedorId,
        data_entrega: novaDataEntrega ? new Date(novaDataEntrega).toISOString() : null,
        observacoes: novaObservacoes || null,
        itens: novaItens.map((i) => ({
          produto_id: i.produto_id,
          variante_id: i.variante_id,
          quantidade: i.quantidade,
          preco_unitario: Math.round(i.preco_unitario),
        })),
      };
      const { data, error } = await (supabase as any).rpc("criar_malinha", { _payload: payload });
      if (error) throw error;
      const result = data as { malinha_id?: string; itens?: number } | null;
      toast.success(
        `Malinha criada${result?.malinha_id ? ` (#${result.malinha_id.slice(0, 8)})` : ""}`,
      );
      setNovaMalinhaOpen(false);
      resetNovaMalinha();
      await fetchMalinhas();
    } catch (e: any) {
      console.error("[malinhas] criar_malinha", e);
      toast.error(e?.message || "Falha ao criar malinha");
    } finally {
      setCriando(false);
    }
  };

  const fetchMalinhas = async () => {
    try {
      const { data, error } = await supabase
        .from("malinhas")
        .select(
          `
          id, 
          status, 
          created_at, 
          data_entrega,
          cliente:clientes(nome, whatsapp),
          malinha_itens(count)
        `,
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      setMalinhas(
        data.map((m: any) => ({
          ...m,
          itens_count: m.malinha_itens?.[0]?.count || 0,
        })),
      );
    } catch (e: any) {
      toast.error("Erro ao carregar malinhas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMalinhas();

    const channel = supabase
      .channel("schema-db-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "malinhas" }, () => {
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
        .from("malinha_itens")
        .select(
          `
          *,
          produto:produtos(nome),
          variante:produto_variantes(nome)
        `,
        )
        .eq("malinha_id", malinhaId);

      if (error) throw error;
      setItens(
        data.map((i: any) => ({
          ...i,
          produto_nome: i.produto?.nome,
          variante_nome: i.variante?.nome,
        })),
      );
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
        .from("malinhas")
        .update({ status: newStatus })
        .eq("id", malinhaId);

      if (error) throw error;
      toast.success(`Status atualizado para ${newStatus}`);
      if (selectedMalinha?.id === malinhaId) {
        setSelectedMalinha({ ...selectedMalinha, status: newStatus });
      }
    } catch (e) {
      toast.error("Erro ao atualizar status");
    }
  };

  const updateItemStatus = async (
    itemId: string,
    status: "aprovado" | "devolvido" | "pendente",
  ) => {
    try {
      const { error } = await supabase.from("malinha_itens").update({ status }).eq("id", itemId);

      if (error) throw error;
      setItens(itens.map((i) => (i.id === itemId ? { ...i, status } : i)));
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
      const { data, error } = await supabase.rpc("converter_malinha_em_venda", {
        p_malinha_id: selectedMalinha.id,
        p_forma_pagamento: formaPagamento,
        p_parcelas: parcelas || 1,
      });
      if (error) throw error;
      const result = data as { venda_id?: string; total?: number } | null;
      toast.success(
        `Venda gerada com sucesso${result?.venda_id ? ` (#${result.venda_id.slice(0, 8)})` : ""}`,
      );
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
      Preparando: "bg-slate-100 text-slate-700 border-slate-200",
      Enviada: "bg-blue-100 text-blue-700 border-blue-200",
      "Com Cliente": "bg-purple-100 text-purple-700 border-purple-200",
      Aprovada: "bg-amber-100 text-amber-700 border-amber-200",
      "Venda Gerada": "bg-green-100 text-green-700 border-green-200",
      Devolvida: "bg-orange-100 text-orange-700 border-orange-200",
    };
    return (
      <Badge variant="outline" className={cn("font-bold uppercase text-[10px]", styles[status])}>
        {status}
      </Badge>
    );
  };

  const filteredMalinhas = malinhas.filter((m) =>
    m.cliente.nome.toLowerCase().includes(search.toLowerCase()),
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
        <Button
          className="h-12 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 font-bold gap-2"
          onClick={handleOpenNovaMalinha}
        >
          <Plus className="w-5 h-5" />
          Nova Malinha
        </Button>
      </div>

      <Dialog
        open={novaMalinhaOpen}
        onOpenChange={(o) => {
          if (!criando) setNovaMalinhaOpen(o);
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-600" />
              Nova Malinha
            </DialogTitle>
            <DialogDescription>
              Reserve produtos para envio à revendedora. O estoque será reservado no momento da
              criação.
            </DialogDescription>
          </DialogHeader>

          {formLoading ? (
            <div className="py-12 flex items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Carregando dados...
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block uppercase tracking-wide">
                    Loja
                  </label>
                  <select
                    className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    value={novaLojaId}
                    onChange={(e) => setNovaLojaId(e.target.value)}
                    disabled={criando}
                  >
                    <option value="">Selecione...</option>
                    {lojas.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block uppercase tracking-wide">
                    Cliente
                  </label>
                  <select
                    className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    value={novaClienteId}
                    onChange={(e) => setNovaClienteId(e.target.value)}
                    disabled={criando}
                  >
                    <option value="">Selecione...</option>
                    {clientesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block uppercase tracking-wide">
                    Vendedor
                  </label>
                  <select
                    className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    value={novaVendedorId}
                    onChange={(e) => setNovaVendedorId(e.target.value)}
                    disabled={criando}
                  >
                    <option value="">Selecione...</option>
                    {vendedoresList.map((v) => (
                      <option key={v.user_id} value={v.user_id}>
                        {v.nome || v.user_id.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block uppercase tracking-wide">
                    Data prevista de entrega
                  </label>
                  <Input
                    type="datetime-local"
                    value={novaDataEntrega}
                    onChange={(e) => setNovaDataEntrega(e.target.value)}
                    disabled={criando}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block uppercase tracking-wide">
                  Observações
                </label>
                <Input
                  placeholder="Opcional"
                  value={novaObservacoes}
                  onChange={(e) => setNovaObservacoes(e.target.value)}
                  disabled={criando}
                />
              </div>

              <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/50">
                <p className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                  Adicionar produto
                </p>
                <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2">
                  <select
                    className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    value={addProdutoId}
                    onChange={(e) => {
                      setAddProdutoId(e.target.value);
                      setAddVarianteId("");
                    }}
                    disabled={criando}
                  >
                    <option value="">Produto...</option>
                    {produtosList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome}
                      </option>
                    ))}
                  </select>
                  <select
                    className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm disabled:opacity-50"
                    value={addVarianteId}
                    onChange={(e) => setAddVarianteId(e.target.value)}
                    disabled={criando || !addProdutoId}
                  >
                    <option value="">Variante...</option>
                    {variantesDoProduto.map((v: any) => (
                      <option key={v.id} value={v.id} disabled={(v.estoque ?? 0) <= 0}>
                        {v.nome} — estoque {v.estoque ?? 0}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    onClick={handleAddItem}
                    disabled={criando || !addProdutoId || !addVarianteId}
                    className="h-10 gap-1"
                  >
                    <Plus className="w-4 h-4" /> Adicionar
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                  Itens ({novaItens.length})
                </p>
                {novaItens.length === 0 ? (
                  <p className="text-sm text-slate-400 italic text-center py-6 border border-dashed border-slate-200 rounded-xl">
                    Nenhum item adicionado.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {novaItens.map((i) => (
                      <div
                        key={i.variante_id}
                        className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-white"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-800 truncate">
                            {i.produto_nome}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {i.variante_nome} • estoque {i.estoque ?? 0}
                          </p>
                        </div>
                        <div className="w-20">
                          <label className="text-[10px] text-slate-400 block">Qtd</label>
                          <Input
                            type="number"
                            min={1}
                            max={i.estoque ?? undefined}
                            value={i.quantidade}
                            onChange={(e) =>
                              updateItemLocal(i.variante_id, {
                                quantidade: Math.max(1, parseInt(e.target.value || "1", 10)),
                              })
                            }
                            className="h-8"
                            disabled={criando}
                          />
                        </div>
                        <div className="w-28">
                          <label className="text-[10px] text-slate-400 block">Preço (R$)</label>
                          <Input
                            type="number"
                            min={0}
                            step={0.01}
                            value={(i.preco_unitario / 100).toFixed(2)}
                            onChange={(e) =>
                              updateItemLocal(i.variante_id, {
                                preco_unitario: Math.round(parseFloat(e.target.value || "0") * 100),
                              })
                            }
                            className="h-8"
                            disabled={criando}
                          />
                        </div>
                        <div className="w-24 text-right">
                          <label className="text-[10px] text-slate-400 block">Subtotal</label>
                          <p className="text-sm font-bold text-slate-800">
                            {brl(i.preco_unitario * i.quantidade)}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500"
                          onClick={() => removeItemLocal(i.variante_id)}
                          disabled={criando}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <p className="text-xs text-slate-500">Total estimado</p>
                <p className="text-xl font-black text-slate-800">{brl(totalNovaMalinha)}</p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setNovaMalinhaOpen(false)} disabled={criando}>
              Cancelar
            </Button>
            <Button
              onClick={handleCriarMalinha}
              disabled={criando || formLoading || novaItens.length === 0}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold"
            >
              {criando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Criando...
                </>
              ) : (
                "Criar Malinha"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-none shadow-sm bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-blue-600 mb-2">
              <Truck className="w-5 h-5" />
              <span className="font-bold uppercase text-xs tracking-wider">Enviadas</span>
            </div>
            <p className="text-2xl font-black">
              {malinhas.filter((m) => m.status === "Enviada").length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-purple-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-purple-600 mb-2">
              <Clock className="w-5 h-5" />
              <span className="font-bold uppercase text-xs tracking-wider">Com Cliente</span>
            </div>
            <p className="text-2xl font-black">
              {malinhas.filter((m) => m.status === "Com Cliente").length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-amber-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-amber-600 mb-2">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-bold uppercase text-xs tracking-wider">Aguardando Venda</span>
            </div>
            <p className="text-2xl font-black">
              {malinhas.filter((m) => m.status === "Aprovada").length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-green-600 mb-2">
              <ShoppingBag className="w-5 h-5" />
              <span className="font-bold uppercase text-xs tracking-wider">Convertidas</span>
            </div>
            <p className="text-2xl font-black">
              {malinhas.filter((m) => m.status === "Venda Gerada").length}
            </p>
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
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 mt-6">
          <ScrollArea className="h-[500px]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white/80 backdrop-blur-md z-10">
                <tr className="border-b border-slate-100">
                  <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-widest">
                    Cliente
                  </th>
                  <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-widest">
                    Status
                  </th>
                  <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-widest">
                    Peças
                  </th>
                  <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-widest">
                    Criada em
                  </th>
                  <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-widest">
                    Ações
                  </th>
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
                          <p className="text-xs text-slate-400 font-medium">
                            {m.cliente.whatsapp || "Sem WhatsApp"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(m.status)}</td>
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
                            <DropdownMenuItem
                              className="rounded-lg font-bold text-xs gap-2"
                              onClick={() => updateStatus(m.id, "Enviada")}
                            >
                              <Truck className="w-3.5 h-3.5" /> Marcar Enviada
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="rounded-lg font-bold text-xs gap-2"
                              onClick={() => updateStatus(m.id, "Com Cliente")}
                            >
                              <User className="w-3.5 h-3.5" /> Marcar Com Cliente
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="rounded-lg font-bold text-xs gap-2"
                              onClick={() => updateStatus(m.id, "Devolvida")}
                            >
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
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-slate-400 font-medium italic"
                    >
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
              {(
                ["Preparando", "Enviada", "Com Cliente", "Aprovada", "Devolvida"] as MalinhaStatus[]
              ).map((s) => (
                <Button
                  key={s}
                  variant={selectedMalinha?.status === s ? "default" : "outline"}
                  size="sm"
                  className={cn(
                    "rounded-full font-bold text-[10px] uppercase tracking-wider h-7 px-4",
                    selectedMalinha?.status === s && "bg-blue-600",
                  )}
                  onClick={() => selectedMalinha && updateStatus(selectedMalinha.id, s)}
                >
                  {s}
                </Button>
              ))}
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-black uppercase text-slate-400 tracking-widest">
                Itens Selecionados ({itens.length})
              </h3>
              <ScrollArea className="h-[300px] pr-4">
                <div className="space-y-3">
                  {itens.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-300">
                          <Package className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 leading-tight">
                            {item.produto_nome}
                          </p>
                          <p className="text-xs text-slate-400 font-bold uppercase">
                            {item.variante_nome} • {brl(item.preco_unitario_na_epoca)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          className={cn(
                            "uppercase text-[9px] font-black",
                            item.status === "aprovado"
                              ? "bg-green-100 text-green-700 hover:bg-green-100"
                              : item.status === "devolvido"
                                ? "bg-red-100 text-red-700 hover:bg-red-100"
                                : "bg-slate-200 text-slate-600 hover:bg-slate-200",
                          )}
                        >
                          {item.status}
                        </Badge>
                        <div className="flex items-center bg-white rounded-lg p-0.5 border border-slate-200 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-green-600 hover:bg-green-50"
                            onClick={() => updateItemStatus(item.id, "aprovado")}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-600 hover:bg-red-50"
                            onClick={() => updateItemStatus(item.id, "devolvido")}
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
              <p className="text-xs font-black uppercase text-slate-400 tracking-widest">
                Total Estimado
              </p>
              <p className="text-xl font-black text-slate-800">
                {brl(itens.reduce((acc, i) => acc + i.preco_unitario_na_epoca * i.quantidade, 0))}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="rounded-2xl font-bold"
                onClick={() => setDetalhesOpen(false)}
              >
                Fechar
              </Button>
              <Button
                disabled={
                  itens.filter((i) => i.status === "aprovado").length === 0 ||
                  selectedMalinha?.status === "Venda Gerada"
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
              <p className="text-xs font-black uppercase text-slate-400 tracking-widest">
                Total da venda
              </p>
              <p className="text-2xl font-black text-slate-800">
                {brl(
                  itens
                    .filter((i) => i.status === "aprovado")
                    .reduce((acc, i) => acc + i.preco_unitario_na_epoca * i.quantidade, 0),
                )}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {itens.filter((i) => i.status === "aprovado").length} item(ns) aprovado(s)
              </p>
            </div>

            <div>
              <label className="text-sm font-bold text-slate-700 mb-2 block">
                Forma de pagamento
              </label>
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

            {(formaPagamento === "credito" || formaPagamento === "crediario") && (
              <div>
                <label className="text-sm font-bold text-slate-700 mb-2 block">Parcelas</label>
                <Input
                  type="number"
                  min={1}
                  max={24}
                  value={parcelas}
                  onChange={(e) => setParcelas(Math.max(1, parseInt(e.target.value || "1", 10)))}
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
