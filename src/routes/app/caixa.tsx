/**
 * VENDY360-DOC — Gestão de Caixa
 * Arquivo: src/routes/app/caixa.tsx
 *
 * Abertura, sangria, suprimento e fechamento de caixa por loja.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ArrowDownRight,
  History,
  Lock,
  Unlock,
  DollarSign,
  Loader2,
  Plus,
  Minus,
  FileText,
  TrendingUp,
  Link2,
  CreditCard,
  Banknote,
  Receipt,
  ShoppingCart,
  Wallet,
  ListChecks,
  Download,
  Calendar,
  UserCog,
  Settings,
  ChevronRight,
  ChevronDown,
  Ban,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import {
  IconLock as TbLock,
  IconPlus as TbPlus,
  IconRefresh as TbRefresh,
  IconCalendar as TbCalendar,
  IconChevronDown as TbChevronDown,
} from "@tabler/icons-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useHistoricoCaixa, useOperadoresCaixa, type SessaoCaixaRow } from "@/hooks/useHistoricoCaixa";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { ensureFiscalCancelacaoPermitida } from "@/lib/fiscal-cancel-check";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/app/caixa")({
  component: Caixa,
});

function formatBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function extractVendaIdFromDescricao(descricao?: string | null) {
  return descricao?.match(/Venda #([0-9a-f-]{36})/i)?.[1] ?? null;
}

function isCancelamentoMovimento(movimento: any) {
  const descricao = String(movimento?.descricao ?? "");
  return movimento?.tipo === "estorno_cancelamento"
    || ((movimento?.tipo === "saida" || movimento?.tipo === "estorno") && /estorno|cancelamento/i.test(descricao));
}

function getMovimentoSignedValue(movimento: any) {
  const valor = Math.abs(Number(movimento?.valor) || 0);
  if (["sangria", "saida", "estorno", "estorno_cancelamento"].includes(movimento?.tipo) || isCancelamentoMovimento(movimento)) {
    return -valor;
  }
  return valor;
}

function imprimirRelatorioZ(d: {
  loja: any; sessao: any;
  qtdVendas: number; totalVendas: number; ticketMedio: number;
  totalDinheiro: number; totalPix: number; totalCartao: number;
  totalSuprimentos: number; totalSangrias: number; totalEstornosCancelamento: number; totalOutrasSaidas: number;
  saldoAtual: number; operador: string;
}) {
  const brl = (c: number) => `R$ ${formatBRL(c)}`;
  const agora = new Date().toLocaleString("pt-BR");
  const aberto = d.sessao?.aberto_em ? new Date(d.sessao.aberto_em).toLocaleString("pt-BR") : "—";
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Relatório Z</title>
<style>
@page { size: 80mm auto; margin: 0; }
* { box-sizing: border-box; }
body { font-family: 'Inter', system-ui, sans-serif; width: 80mm; padding: 6mm 5mm; color: #000; font-size: 11px; line-height: 1.35; margin: 0; }
h1 { font-size: 14px; text-align: center; margin: 0 0 2px; letter-spacing: 1px; }
.sub { text-align: center; font-size: 10px; margin-bottom: 8px; }
hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
.row { display: flex; justify-content: space-between; gap: 8px; }
.row b { font-weight: 700; }
.section-title { font-weight: 800; text-transform: uppercase; letter-spacing: 1px; font-size: 10px; margin: 4px 0 2px; }
.total { font-weight: 800; font-size: 13px; }
.footer { text-align: center; font-size: 9px; margin-top: 10px; }
@media print { body { width: 80mm; } }
</style></head><body>
<h1>RELATÓRIO Z</h1>
<div class="sub">${d.loja?.nome ?? "Vendy360"} · Fechamento parcial</div>
<hr>
<div class="row"><span>Emitido</span><b>${agora}</b></div>
<div class="row"><span>Sessão aberta</span><b>${aberto}</b></div>
<div class="row"><span>Operador</span><b>${d.operador}</b></div>
<hr>
<div class="section-title">Vendas</div>
<div class="row"><span>Qtd. vendas</span><b>${d.qtdVendas}</b></div>
<div class="row"><span>Ticket médio</span><b>${brl(d.ticketMedio)}</b></div>
<div class="row total"><span>Total vendido</span><b>${brl(d.totalVendas)}</b></div>
<hr>
<div class="section-title">Pagamentos recebidos</div>
<div class="row"><span>Dinheiro</span><b>${brl(d.totalDinheiro)}</b></div>
<div class="row"><span>Pix</span><b>${brl(d.totalPix)}</b></div>
<div class="row"><span>Cartão</span><b>${brl(d.totalCartao)}</b></div>
<hr>
<div class="section-title">Movimentações</div>
<div class="row"><span>Saldo inicial</span><b>${brl(d.sessao?.saldo_inicial ?? 0)}</b></div>
<div class="row"><span>Suprimentos</span><b>+ ${brl(d.totalSuprimentos)}</b></div>
<div class="row"><span>Sangrias</span><b>- ${brl(d.totalSangrias)}</b></div>
<div class="row"><span>Outras saídas</span><b>- ${brl(d.totalOutrasSaidas)}</b></div>
<div class="row"><span>Estornos/cancel.</span><b>- ${brl(d.totalEstornosCancelamento)}</b></div>
<hr>
<div class="row total"><span>SALDO EM CAIXA</span><b>${brl(d.saldoAtual)}</b></div>
<div class="footer">*** Documento sem valor fiscal ***<br>Vendy360 · Relatório Z parcial</div>
<script>window.onload=()=>{setTimeout(()=>{window.print();},250);};</script>
</body></html>`;
  const w = window.open("", "_blank", "width=420,height=720");
  if (!w) { return; }
  w.document.open(); w.document.write(html); w.document.close();
}


function Caixa() {
  const { tenantId } = useTenant();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [isMovimentacaoOpen, setIsMovimentacaoOpen] = useState(false);
  const [movType, setMovType] = useState<"sangria" | "suprimento">("sangria");
  const [movValor, setMovValor] = useState("");
  const [movDesc, setMovDesc] = useState("");
  const [saldoInicial, setSaldoInicial] = useState("0,00");
  const [showAll, setShowAll] = useState(false);
  const [cancelVendaId, setCancelVendaId] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [mostrarAbertura, setMostrarAbertura] = useState(false);

  const { data: loja } = useQuery({
    queryKey: ["loja_principal", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data, error } = await supabase
        .from("lojas").select("*").eq("tenant_id", tenantId).eq("is_principal", true).single();
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  const { data: sessao, isLoading: isLoadingSessao } = useQuery({
    queryKey: ["caixa_sessao", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data, error } = await supabase
        .from("caixa_sessoes").select("*").eq("tenant_id", tenantId).eq("status", "aberto")
        .order("aberto_em", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  const { data: movimentacoes } = useQuery({
    queryKey: ["caixa_movimentacoes", sessao?.id],
    queryFn: async () => {
      if (!sessao?.id) return [];
      const { data, error } = await supabase
        .from("caixa_movimentacoes").select("*").eq("sessao_id", sessao.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!sessao?.id,
  });

  const { data: vendasSessao } = useQuery({
    queryKey: ["caixa_vendas_sessao", sessao?.id],
    queryFn: async () => {
      if (!sessao?.id) return [];
      const { data, error } = await supabase
        .from("vendas")
        .select("id, total, subtotal, desconto, status, created_at, cliente_id, clientes(nome), pagamentos_venda(forma_pagamento, valor, status)")
        .eq("sessao_id", sessao.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!sessao?.id,
    refetchInterval: 3000,
    refetchOnWindowFocus: true,
  });


  async function handleCancelarVenda() {
    if (!cancelVendaId || !tenantId) return;
    setCancelando(true);
    try {
      await ensureFiscalCancelacaoPermitida(cancelVendaId);
      const { error } = await supabase.rpc("cancelar_venda_completo", {
        p_venda_id: cancelVendaId,
        p_tenant_id: tenantId,
      });
      if (error) throw error;

      toast.success("Venda cancelada com sucesso");
      setCancelVendaId(null);

      [
        "dashboard",
        "vendas",
        "historico-vendas",
        "estoque",
        "estoque-classificacao",
        "produtos",
        "financeiro",
        "fin-receita",
        "fin-despesas",
        "fin-ticket",
        "lancamentos_financeiros",
        "caixa",
        "caixa_vendas_sessao",
        "caixa_movimentacoes",
        "caixa_sessao",
        "metas",
        "goal-progress",
        "clientes",
        "crm-funil-clientes",
        "comissoes",
        "fidelidade",
        "cupons",
        "kpi-card",
        "sales-chart",
        "vendas-dre",
        "itens-venda-dre",
      ].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
    } catch (e: any) {
      toast.error(e?.message || "Erro ao cancelar venda");
    } finally {
      setCancelando(false);
    }
  }

  const openMutation = useMutation({
    mutationFn: async (valor: number) => {
      if (!tenantId || !loja || !user) throw new Error("Dados incompletos");
      const { data, error } = await supabase.from("caixa_sessoes").insert({
        tenant_id: tenantId, loja_id: loja.id, usuario_id: user.id, saldo_inicial: valor, status: "aberto",
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["caixa_sessao"] });
      toast.success("Caixa aberto com sucesso!");
    },
  });

  const closeMutation = useMutation({
    mutationFn: async () => {
      if (!sessao) return;
      const { error } = await supabase.from("caixa_sessoes")
        .update({ status: "fechado", fechado_em: new Date().toISOString() }).eq("id", sessao.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["caixa_sessao"] });
      toast.success("Caixa fechado com sucesso!");
    },
  });

  const movMutation = useMutation({
    mutationFn: async (vars: { type: string; valor: number; desc: string }) => {
      if (!tenantId || !loja || !sessao) throw new Error("Dados incompletos");
      const { error } = await supabase.from("caixa_movimentacoes").insert({
        tenant_id: tenantId, loja_id: loja.id, sessao_id: sessao.id,
        tipo: vars.type, valor: vars.valor, descricao: vars.desc,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["caixa_movimentacoes"] });
      setIsMovimentacaoOpen(false);
      setMovValor("");
      setMovDesc("");
      toast.success("Movimentação registrada!");
    },
  });

  const handleOpenCaixa = () => {
    const valor = Math.round(parseFloat(saldoInicial.replace(",", ".")) * 100);
    openMutation.mutate(valor);
  };

  const handleMovimentacao = (e: React.FormEvent) => {
    e.preventDefault();
    const valor = Math.round(parseFloat(movValor.replace(",", ".")) * 100);
    const finalValor = movType === "sangria" ? -valor : valor;
    movMutation.mutate({ type: movType, valor: finalValor, desc: movDesc });
  };

  if (isLoadingSessao) {
    return (
      <div className="h-64 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!sessao) {
    if (!mostrarAbertura) {
      return (
        <HistoricoCaixaView
          onAbrir={() => setMostrarAbertura(true)}
          queryClient={queryClient}
        />
      );
    }
    return (
      <div className="h-[calc(100vh-160px)] flex items-center justify-center animate-in fade-in zoom-in duration-500">
        <Card className="w-full max-w-md border-none shadow-2xl bg-white rounded-[40px] p-10 text-center">
          <div className="w-24 h-24 bg-slate-50 rounded-[32px] flex items-center justify-center mx-auto mb-8 text-slate-300">
            <Lock className="w-12 h-12" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">Caixa Fechado</h2>
          <p className="text-slate-500 font-bold mb-10 text-lg">Inicie uma nova sessão para realizar vendas e movimentações.</p>
          <div className="space-y-6 text-left mb-10">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Fundo de Caixa Inicial</label>
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 font-black text-slate-300">R$</div>
                <Input value={saldoInicial} onChange={(e) => setSaldoInicial(e.target.value)}
                  className="h-16 pl-12 bg-slate-50 border-none font-black text-2xl rounded-2xl shadow-inner" />
              </div>
            </div>
          </div>
          <Button disabled={openMutation.isPending} onClick={handleOpenCaixa}
            className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-xl shadow-xl shadow-blue-100 transition-all hover:scale-[1.02] active:scale-[0.98]">
            {openMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : "Abrir Caixa Agora"}
          </Button>
          <button
            type="button"
            onClick={() => setMostrarAbertura(false)}
            className="mt-6 text-sm text-slate-500 hover:text-slate-700 underline"
          >
            Voltar ao histórico
          </button>
        </Card>
      </div>
    );
  }


  const movimentos = movimentacoes ?? [];

  // IDs de vendas canceladas — separa vendas ativas, estornos e sangrias reais do operador.
  const cancelledIds = new Set(
    (vendasSessao ?? []).filter((v: any) => v.status === "cancelada").map((v: any) => v.id as string),
  );
  const suprimentos = movimentos.filter((m: any) => m.tipo === "suprimento" || m.tipo === "entrada");
  const sangriasManuais = movimentos.filter((m: any) => m.tipo === "sangria");
  const estornosCancelamento = movimentos.filter(isCancelamentoMovimento);
  const outrasSaidas = movimentos.filter((m: any) => ["saida", "estorno"].includes(m.tipo) && !isCancelamentoMovimento(m));

  const totalSuprimentos = suprimentos.reduce((acc: number, m: any) => acc + Math.abs(Number(m.valor) || 0), 0);
  const totalSangrias = sangriasManuais.reduce((acc: number, m: any) => acc + Math.abs(Number(m.valor) || 0), 0);
  const totalEstornosCancelamento = estornosCancelamento.reduce((acc: number, m: any) => acc + Math.abs(Number(m.valor) || 0), 0);
  const totalOutrasSaidas = outrasSaidas.reduce((acc: number, m: any) => acc + Math.abs(Number(m.valor) || 0), 0);

  const vendasAtivas = (vendasSessao ?? []).filter((v: any) => v.status !== "cancelada");
  const totalVendas = vendasAtivas.reduce((acc: number, v: any) => acc + (v.total || 0), 0);
  const qtdVendas = vendasAtivas.length;
  const ticketMedio = qtdVendas > 0 ? Math.round(totalVendas / qtdVendas) : 0;
  const sumForma = (formas: string[]) =>
    vendasAtivas.reduce((acc: number, v: any) =>
      acc + ((v.pagamentos_venda ?? [])
        .filter((p: any) => p.status !== "cancelado" && formas.includes((p.forma_pagamento || "").toLowerCase()))
        .reduce((s: number, p: any) => s + (p.valor || 0), 0)), 0);
  const totalPix = sumForma(["pix"]);
  const totalCartao = sumForma(["cartao", "cartão", "credito", "crédito", "debito", "débito", "cartao_credito", "cartao_debito"]);
  const totalDinheiro = sumForma(["dinheiro", "cash"]);
  const totalEntradas = totalDinheiro + totalSuprimentos;
  const saldoAtual = (sessao.saldo_inicial || 0) + totalEntradas - totalSangrias - totalOutrasSaidas;

  const visibleMovs = showAll ? movimentacoes : movimentacoes?.slice(0, 4);


  return (
    <div className="space-y-5 animate-in fade-in duration-500 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
            <Unlock className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Caixa Aberto</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-bold gap-2 h-11 px-5 rounded-xl border-slate-200 bg-white" onClick={() => navigate({ to: "/app/conferencia" })}>
            <History className="w-4 h-4" /> Histórico
          </Button>
          <Button onClick={() => closeMutation.mutate()}
            className="font-bold gap-2 h-11 px-5 rounded-xl bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-100">
            <Lock className="w-4 h-4" /> Fechar Caixa
          </Button>
        </div>
      </div>

      {/* Top row: Saldo + Ações Rápidas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Saldo card */}
        <div className="lg:col-span-2 relative overflow-hidden rounded-[28px] bg-[#0D1B3E] text-white p-7">
          <div className="absolute -right-4 top-4 opacity-10">
            <DollarSign className="w-48 h-48" strokeWidth={1.5} />
          </div>
          <div className="relative z-10">
            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-white/60">Saldo Atual em Caixa</span>
            <div className="text-5xl font-black mt-2">R$ {formatBRL(saldoAtual)}</div>
            <p className="text-sm text-white/50 font-medium mt-2">Este é o valor disponível no momento em dinheiro no caixa.</p>

            <div className="border-t border-white/10 mt-6 pt-5 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                  <ArrowDownRight className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-white/50">Entradas no caixa</div>
                  <div className="text-xl font-black text-emerald-400 mt-0.5">R$ {formatBRL(totalEntradas)}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-300">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-white/50">Estornos/cancel.</div>
                  <div className="text-xl font-black text-amber-300 mt-0.5">R$ {formatBRL(totalEstornosCancelamento)}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-red-500/15 flex items-center justify-center text-red-300">
                  <ArrowUpRight className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-white/50">Sangrias manuais</div>
                  <div className="text-xl font-black text-red-300 mt-0.5">R$ {formatBRL(totalSangrias)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ações Rápidas */}
        <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400 mb-3 px-1">Ações Rápidas</div>
          <div className="space-y-2.5">
            <ActionRow color="emerald" icon={<Plus className="w-5 h-5" />}
              title="Suprimento" desc="Adicionar valores ao caixa"
              onClick={() => { setMovType("suprimento"); setIsMovimentacaoOpen(true); }} />
            <ActionRow color="red" icon={<Minus className="w-5 h-5" />}
              title="Sangria" desc="Retirar valores do caixa"
              onClick={() => { setMovType("sangria"); setIsMovimentacaoOpen(true); }} />
            <ActionRow color="blue" icon={<FileText className="w-5 h-5" />}
              title="Relatório Z" desc="Imprimir fechamento parcial"
              onClick={() => imprimirRelatorioZ({
                loja, sessao, qtdVendas, totalVendas, ticketMedio,
                totalDinheiro, totalPix, totalCartao,
                totalSuprimentos, totalSangrias, totalEstornosCancelamento, totalOutrasSaidas,
                saldoAtual, operador: user?.email ?? "—",
              })} />
          </div>
        </Card>
      </div>

      {/* Resumo do turno */}
      <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
        <div className="flex items-center gap-2 mb-4 px-1">
          <TrendingUp className="w-4 h-4 text-slate-400" />
          <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">Resumo do Turno</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <ResumoItem color="emerald" icon={<Wallet className="w-5 h-5" />} label="Vendas" value={`R$ ${formatBRL(totalVendas)}`} />
          <ResumoItem color="teal" icon={<Link2 className="w-5 h-5" />} label="Pix" value={`R$ ${formatBRL(totalPix)}`} />
          <ResumoItem color="blue" icon={<CreditCard className="w-5 h-5" />} label="Cartão" value={`R$ ${formatBRL(totalCartao)}`} />
          <ResumoItem color="amber" icon={<Banknote className="w-5 h-5" />} label="Dinheiro" value={`R$ ${formatBRL(totalDinheiro)}`} />
          <ResumoItem color="violet" icon={<Receipt className="w-5 h-5" />} label="Ticket médio" value={`R$ ${formatBRL(ticketMedio)}`} />
          <ResumoItem color="sky" icon={<ShoppingCart className="w-5 h-5" />} label="Qtd. vendas" value={String(qtdVendas)} />

        </div>
      </Card>

      {/* Vendas da Sessão (com cancelamento) */}
      <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
        <div className="flex items-center justify-between mb-4 px-1">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-slate-400" />
            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">Vendas da Sessão</span>
          </div>
          <span className="text-xs font-bold text-slate-400">{vendasAtivas.length} ativa(s) · {cancelledIds.size} cancelada(s)</span>
        </div>
        {vendasSessao && vendasSessao.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {vendasSessao.map((v: any) => {
              const cancelada = v.status === "cancelada";
              return (
                <div key={v.id} className="flex items-center gap-4 py-3 px-1">
                  <div className="w-14 text-[11px] font-bold text-slate-400 tabular-nums">
                    {new Date(v.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                  <div className={cn("w-9 h-9 rounded-full flex items-center justify-center shrink-0",
                    cancelada ? "bg-red-50 text-red-500" : "bg-emerald-50 text-emerald-600")}>
                    {cancelada ? <Ban className="w-4 h-4" /> : <DollarSign className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-black text-slate-900 truncate">
                      Venda #{v.id.substring(0, 8)} {cancelada && <span className="text-red-500 text-xs ml-2">CANCELADA</span>}
                    </p>
                    <p className="text-xs text-slate-400 font-medium truncate">
                      {v.clientes?.nome || "Cliente avulso"}
                      {v.desconto > 0 && ` · desconto R$ ${formatBRL(v.desconto)}`}
                    </p>
                  </div>
                  <p className={cn("text-sm font-black tabular-nums shrink-0",
                    cancelada ? "text-slate-400 line-through" : "text-emerald-600")}>
                    R$ {formatBRL(v.total)}
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={cancelada}
                    onClick={() => setCancelVendaId(v.id)}
                    className="font-bold gap-1.5 text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-30"
                  >
                    <XCircle className="w-4 h-4" /> Cancelar
                  </Button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center text-slate-400 font-bold text-sm">
            Nenhuma venda registrada nesta sessão.
          </div>
        )}
      </Card>

      {/* Bottom row: Movimentações + Atalhos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 border-none shadow-sm bg-white rounded-[28px] p-5">
          <div className="flex items-center justify-between mb-4 px-1">
            <div className="flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-slate-400" />
              <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">Movimentações do Turno</span>
            </div>
            <button className="flex items-center gap-1.5 text-blue-600 font-bold text-sm hover:underline">
              <Download className="w-4 h-4" /> Exportar log
            </button>
          </div>

          <div className="relative">
            <div className="absolute left-[68px] top-2 bottom-2 w-px bg-slate-100" />
            <div className="space-y-1">
              {visibleMovs && visibleMovs.length > 0 ? (
                visibleMovs.map((move) => {
                  const isVenda = move.tipo === "venda";
                  const isSangria = move.tipo === "sangria";
                  const isSupr = move.tipo === "suprimento" || move.tipo === "entrada";
                  const isCancelamento = isCancelamentoMovimento(move);
                  const vendaMovId = extractVendaIdFromDescricao(move.descricao);
                  const isVendaCancelada = isVenda && vendaMovId && cancelledIds.has(vendaMovId);
                  const signedValue = getMovimentoSignedValue(move);
                  const cfg = isCancelamento
                    ? { bg: "bg-amber-50", text: "text-amber-600", icon: <Ban className="w-4 h-4" /> }
                    : isVendaCancelada
                    ? { bg: "bg-slate-100", text: "text-slate-500", icon: <DollarSign className="w-4 h-4" /> }
                    : isVenda
                    ? { bg: "bg-emerald-50", text: "text-emerald-600", icon: <DollarSign className="w-4 h-4" /> }
                    : isSangria || signedValue < 0
                    ? { bg: "bg-red-50", text: "text-red-500", icon: <Minus className="w-4 h-4" /> }
                    : { bg: "bg-emerald-50", text: "text-emerald-600", icon: <Plus className="w-4 h-4" /> };
                  const title = isCancelamento
                    ? "Estorno de cancelamento"
                    : isVendaCancelada
                    ? "Venda cancelada — entrada original"
                    : isVenda
                    ? `Venda #${move.id.substring(0, 8)}`
                    : isSangria ? "Sangria" : isSupr ? "Suprimento" : move.descricao || move.tipo;
                  return (
                    <div key={move.id} className="flex items-center gap-4 py-3 px-1 relative">
                      <div className="w-12 text-[11px] font-bold text-slate-400 tabular-nums">
                        {new Date(move.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                      <div className={cn("relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0", cfg.bg, cfg.text)}>
                        {cfg.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black text-slate-900 truncate">{title}</p>
                        <p className="text-xs text-slate-400 font-medium truncate">{move.descricao || (isVenda ? "Crédito" : "—")}</p>
                      </div>
                      <p className={cn("text-sm font-black tabular-nums shrink-0", signedValue < 0 ? "text-red-500" : "text-emerald-600")}>
                        {signedValue < 0 ? "- " : "+ "}R$ {formatBRL(Math.abs(signedValue))}
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 text-center text-slate-400 font-bold text-sm">Nenhuma movimentação registrada.</div>
              )}
              {/* Abertura row sempre */}
              <div className="flex items-center gap-4 py-3 px-1 relative">
                <div className="w-12 text-[11px] font-bold text-slate-400 tabular-nums">
                  {new Date(sessao.aberto_em).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
                <div className="relative z-10 w-9 h-9 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-black text-slate-900">Abertura de Caixa</p>
                  <p className="text-xs text-slate-400 font-medium">Fundo inicial</p>
                </div>
                <p className="text-sm font-black tabular-nums text-emerald-600 shrink-0">
                  + R$ {formatBRL(sessao.saldo_inicial || 0)}
                </p>
              </div>
            </div>
          </div>

          {movimentacoes && movimentacoes.length > 4 && (
            <div className="flex justify-center mt-4">
              <button onClick={() => setShowAll((v) => !v)}
                className="inline-flex items-center gap-2 px-5 h-10 rounded-full border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50">
                {showAll ? "Ver menos" : "Ver todas as movimentações"} <ChevronDown className={cn("w-4 h-4 transition-transform", showAll && "rotate-180")} />
              </button>
            </div>
          )}
        </Card>

        {/* Atalhos */}
        <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400 mb-3 px-1">Atalhos</div>
          <div className="space-y-2.5">
            <ShortcutRow icon={<Calendar className="w-5 h-5" />} title="Histórico de Caixas" desc="Ver todos os caixas abertos e fechados" />
            <ShortcutRow icon={<UserCog className="w-5 h-5" />} title="Trocar Operador" desc="Alterar operador do caixa atual" />
            <ShortcutRow icon={<Settings className="w-5 h-5" />} title="Configurações do Caixa" desc="Preferências e configurações" />
          </div>
        </Card>
      </div>

      {/* Confirmação de cancelamento de venda */}
      <Dialog open={!!cancelVendaId} onOpenChange={(o) => !o && setCancelVendaId(null)}>
        <DialogContent className="max-w-md rounded-[32px] border-none shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <Ban className="w-6 h-6 text-red-500" /> Cancelar venda?
            </DialogTitle>
            <DialogDescription className="font-bold text-slate-500">
              Esta ação estornará o estoque, removerá os lançamentos financeiros, devolverá crédito/fidelidade ao cliente e registrará estorno no caixa. Não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button variant="outline" onClick={() => setCancelVendaId(null)} className="font-black">
              Voltar
            </Button>
            <Button
              onClick={handleCancelarVenda}
              disabled={cancelando}
              className="font-black bg-red-500 hover:bg-red-600 text-white px-6 gap-2"
            >
              {cancelando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ban className="w-4 h-4" />}
              Confirmar cancelamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isMovimentacaoOpen} onOpenChange={setIsMovimentacaoOpen}>
        <DialogContent className="max-w-md rounded-[32px] border-none shadow-2xl p-0 overflow-hidden">
          <form onSubmit={handleMovimentacao}>
            <DialogHeader className="p-8 pb-0">
              <DialogTitle className="text-2xl font-black text-slate-900">
                Registrar {movType === "sangria" ? "Sangria" : "Suprimento"}
              </DialogTitle>
              <DialogDescription className="font-bold text-slate-500">
                {movType === "sangria"
                  ? "Retirada de dinheiro do caixa (ex: depósito, pagamento)."
                  : "Entrada de dinheiro extra (ex: troco inicial)."}
              </DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Valor (R$)</label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-300">R$</div>
                  <Input required value={movValor} onChange={(e) => setMovValor(e.target.value)} placeholder="0,00"
                    className="h-14 pl-12 bg-slate-50 border-none font-black text-xl rounded-2xl" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Motivo / Descrição</label>
                <Input required value={movDesc} onChange={(e) => setMovDesc(e.target.value)}
                  placeholder="Ex: Retirada para depósito"
                  className="h-14 bg-slate-50 border-none font-bold rounded-2xl" />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50/50 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={() => setIsMovimentacaoOpen(false)} className="font-black text-slate-500">Cancelar</Button>
              <Button type="submit" disabled={movMutation.isPending}
                className={cn("font-black px-8 h-12 rounded-xl shadow-lg",
                  movType === "sangria" ? "bg-red-500 hover:bg-red-600 shadow-red-100" : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-100")}>
                {movMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : `Confirmar ${movType}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ActionRow({ color, icon, title, desc, onClick }: {
  color: "emerald" | "red" | "blue"; icon: React.ReactNode; title: string; desc: string; onClick: () => void;
}) {
  const map = {
    emerald: { bg: "bg-emerald-50/60", icon: "bg-emerald-500 text-white", title: "text-emerald-700" },
    red: { bg: "bg-red-50/60", icon: "bg-red-500 text-white", title: "text-red-600" },
    blue: { bg: "bg-blue-50/60", icon: "bg-blue-50 text-blue-600", title: "text-blue-600" },
  }[color];
  return (
    <button onClick={onClick} className={cn("w-full flex items-center gap-3 p-3 rounded-2xl transition-all hover:scale-[1.01] text-left", map.bg)}>
      <div className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0", map.icon)}>{icon}</div>
      <div className="flex-1 min-w-0">
        <div className={cn("text-sm font-black", map.title)}>{title}</div>
        <div className="text-xs text-slate-500 font-medium truncate">{desc}</div>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
    </button>
  );
}

function ShortcutRow({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <button className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 transition-all text-left">
      <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-black text-slate-900">{title}</div>
        <div className="text-xs text-slate-400 font-medium truncate">{desc}</div>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
    </button>
  );
}

function ResumoItem({ color, icon, label, value }: {
  color: "emerald" | "teal" | "blue" | "amber" | "violet" | "sky"; icon: React.ReactNode; label: string; value: string;
}) {
  const map = {
    emerald: "bg-emerald-50 text-emerald-600",
    teal: "bg-teal-50 text-teal-600",
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
    sky: "bg-sky-50 text-sky-600",
  }[color];
  return (
    <div className="flex items-center gap-3">
      <div className={cn("w-11 h-11 rounded-2xl flex items-center justify-center shrink-0", map)}>{icon}</div>
      <div className="min-w-0">
        <div className="text-xs text-slate-500 font-medium">{label}</div>
        <div className="text-base font-black text-slate-900 truncate">{value}</div>
      </div>
    </div>
  );
}
