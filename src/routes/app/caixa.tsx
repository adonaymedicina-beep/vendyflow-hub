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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  useHistoricoCaixa,
  useOperadoresCaixa,
  type SessaoCaixaRow,
} from "@/hooks/useHistoricoCaixa";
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
import { downloadCsv, withExportFeedback } from "@/lib/export-helpers";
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
  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function extractVendaIdFromDescricao(descricao?: string | null) {
  return descricao?.match(/Venda #([0-9a-f-]{36})/i)?.[1] ?? null;
}

function isCancelamentoMovimento(movimento: any) {
  const descricao = String(movimento?.descricao ?? "");
  return (
    movimento?.tipo === "estorno_cancelamento" ||
    ((movimento?.tipo === "saida" || movimento?.tipo === "estorno") &&
      /estorno|cancelamento/i.test(descricao))
  );
}

function getMovimentoSignedValue(movimento: any) {
  const valor = Math.abs(Number(movimento?.valor) || 0);
  if (
    ["sangria", "saida", "estorno", "estorno_cancelamento"].includes(movimento?.tipo) ||
    isCancelamentoMovimento(movimento)
  ) {
    return -valor;
  }
  return valor;
}

function imprimirRelatorioZ(d: {
  loja: any;
  sessao: any;
  qtdVendas: number;
  totalVendas: number;
  ticketMedio: number;
  totalDinheiro: number;
  totalPix: number;
  totalCartao: number;
  totalSuprimentos: number;
  totalSangrias: number;
  totalEstornosCancelamento: number;
  totalOutrasSaidas: number;
  saldoAtual: number;
  operador: string;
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
  if (!w) {
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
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
  const [isFecharCaixaOpen, setIsFecharCaixaOpen] = useState(false);
  const [valorDeclarado, setValorDeclarado] = useState("");

  const { data: loja } = useQuery({
    queryKey: ["loja_principal", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data, error } = await supabase
        .from("lojas")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("is_principal", true)
        .single();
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
        .from("caixa_sessoes")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("status", "aberto")
        .order("aberto_em", { ascending: false })
        .limit(1)
        .maybeSingle();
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
        .from("caixa_movimentacoes")
        .select("*")
        .eq("sessao_id", sessao.id)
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
        .select(
          "id, total, subtotal, desconto, status, created_at, cliente_id, clientes(nome), pagamentos_venda(forma_pagamento, valor, status)",
        )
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
      const { data, error } = await supabase
        .from("caixa_sessoes")
        .insert({
          tenant_id: tenantId,
          loja_id: loja.id,
          usuario_id: user.id,
          saldo_inicial: valor,
          status: "aberto",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["caixa_sessao"] });
      toast.success("Caixa aberto com sucesso!");
    },
    onError: (err: Error) => toast.error(err.message || "Falha ao abrir caixa"),
  });

  const closeMutation = useMutation({
    mutationFn: async (valorDeclaradoCentavos: number) => {
      if (!sessao) throw new Error("Sessão inexistente");
      const { data, error } = await supabase.rpc("fechar_caixa", {
        _sessao_id: sessao.id,
        _valor_declarado: valorDeclaradoCentavos,
      });
      if (error) throw error;
      return data as {
        saldo_esperado: number;
        saldo_declarado: number;
        diferenca: number;
      } | null;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["caixa_sessao"] });
      queryClient.invalidateQueries({ queryKey: ["caixa_movimentacoes"] });
      setIsFecharCaixaOpen(false);
      setValorDeclarado("");
      const diff = data?.diferenca ?? 0;
      if (diff === 0) toast.success("Caixa fechado — sem diferença");
      else if (diff > 0)
        toast.success(`Caixa fechado — sobra de R$ ${formatBRL(diff)}`);
      else toast.warning(`Caixa fechado — falta de R$ ${formatBRL(Math.abs(diff))}`);
    },
    onError: (err: Error) => toast.error(err.message || "Falha ao fechar caixa"),
  });

  const movMutation = useMutation({
    mutationFn: async (vars: { type: string; valor: number; desc: string }) => {
      if (!tenantId || !loja || !sessao) throw new Error("Dados incompletos");
      const { error } = await supabase.from("caixa_movimentacoes").insert({
        tenant_id: tenantId,
        loja_id: loja.id,
        sessao_id: sessao.id,
        tipo: vars.type,
        valor: vars.valor,
        descricao: vars.desc,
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
    onError: (err: Error) => toast.error(err.message || "Falha ao registrar movimentação"),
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
        <HistoricoCaixaView onAbrir={() => setMostrarAbertura(true)} queryClient={queryClient} />
      );
    }
    return (
      <div className="h-[calc(100vh-160px)] flex items-center justify-center animate-in fade-in zoom-in duration-500">
        <Card className="w-full max-w-md border-none shadow-2xl bg-white rounded-[40px] p-10 text-center">
          <div className="w-24 h-24 bg-slate-50 rounded-[32px] flex items-center justify-center mx-auto mb-8 text-slate-300">
            <Lock className="w-12 h-12" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">Caixa Fechado</h2>
          <p className="text-slate-500 font-bold mb-10 text-lg">
            Inicie uma nova sessão para realizar vendas e movimentações.
          </p>
          <div className="space-y-6 text-left mb-10">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">
                Fundo de Caixa Inicial
              </label>
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 font-black text-slate-300">
                  R$
                </div>
                <Input
                  value={saldoInicial}
                  onChange={(e) => setSaldoInicial(e.target.value)}
                  className="h-16 pl-12 bg-slate-50 border-none font-black text-2xl rounded-2xl shadow-inner"
                />
              </div>
            </div>
          </div>
          <Button
            disabled={openMutation.isPending}
            onClick={handleOpenCaixa}
            className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-xl shadow-xl shadow-blue-100 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            {openMutation.isPending ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              "Abrir Caixa Agora"
            )}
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
    (vendasSessao ?? [])
      .filter((v: any) => v.status === "cancelada")
      .map((v: any) => v.id as string),
  );
  const suprimentos = movimentos.filter(
    (m: any) => m.tipo === "suprimento" || m.tipo === "entrada",
  );
  const sangriasManuais = movimentos.filter((m: any) => m.tipo === "sangria");
  const estornosCancelamento = movimentos.filter(isCancelamentoMovimento);
  const outrasSaidas = movimentos.filter(
    (m: any) => ["saida", "estorno"].includes(m.tipo) && !isCancelamentoMovimento(m),
  );

  const totalSuprimentos = suprimentos.reduce(
    (acc: number, m: any) => acc + Math.abs(Number(m.valor) || 0),
    0,
  );
  const totalSangrias = sangriasManuais.reduce(
    (acc: number, m: any) => acc + Math.abs(Number(m.valor) || 0),
    0,
  );
  const totalEstornosCancelamento = estornosCancelamento.reduce(
    (acc: number, m: any) => acc + Math.abs(Number(m.valor) || 0),
    0,
  );
  const totalOutrasSaidas = outrasSaidas.reduce(
    (acc: number, m: any) => acc + Math.abs(Number(m.valor) || 0),
    0,
  );

  const vendasAtivas = (vendasSessao ?? []).filter((v: any) => v.status !== "cancelada");
  const totalVendas = vendasAtivas.reduce((acc: number, v: any) => acc + (v.total || 0), 0);
  const qtdVendas = vendasAtivas.length;
  const ticketMedio = qtdVendas > 0 ? Math.round(totalVendas / qtdVendas) : 0;
  const sumForma = (formas: string[]) =>
    vendasAtivas.reduce(
      (acc: number, v: any) =>
        acc +
        (v.pagamentos_venda ?? [])
          .filter(
            (p: any) =>
              p.status !== "cancelado" && formas.includes((p.forma_pagamento || "").toLowerCase()),
          )
          .reduce((s: number, p: any) => s + (p.valor || 0), 0),
      0,
    );
  const totalPix = sumForma(["pix"]);
  const totalCartao = sumForma([
    "cartao",
    "cartão",
    "credito",
    "crédito",
    "debito",
    "débito",
    "cartao_credito",
    "cartao_debito",
  ]);
  // pagamentos_venda.valor JÁ é o líquido (valor da venda coberto por dinheiro), sem
  // o troco. A RPC finalizar_venda grava valor_recebido + troco em pagamentos_venda
  // apenas para auditoria/recibo — no caixa entra o líquido, porque o troco sai
  // fisicamente da gaveta no ato da venda. Assim o saldo esperado bate sem ajuste.
  const totalDinheiro = sumForma(["dinheiro", "cash"]);
  const totalEntradas = totalDinheiro + totalSuprimentos;
  const saldoAtual =
    (sessao.saldo_inicial || 0) + totalEntradas - totalSangrias - totalOutrasSaidas;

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
          <Button
            variant="outline"
            className="font-bold gap-2 h-11 px-5 rounded-xl border-slate-200 bg-white"
            onClick={() => navigate({ to: "/app/conferencia" })}
          >
            <History className="w-4 h-4" /> Histórico
          </Button>
          <Button
            onClick={() => {
              setValorDeclarado(formatBRL(saldoAtual).replace(/\./g, "").replace(",", ","));
              setIsFecharCaixaOpen(true);
            }}
            className="font-bold gap-2 h-11 px-5 rounded-xl bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-100"
          >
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
            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-white/60">
              Saldo Atual em Caixa
            </span>
            <div className="text-5xl font-black mt-2">R$ {formatBRL(saldoAtual)}</div>
            <p className="text-sm text-white/50 font-medium mt-2">
              Este é o valor disponível no momento em dinheiro no caixa.
            </p>

            <div className="border-t border-white/10 mt-6 pt-5 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                  <ArrowDownRight className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                    Entradas no caixa
                  </div>
                  <div className="text-xl font-black text-emerald-400 mt-0.5">
                    R$ {formatBRL(totalEntradas)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-300">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                    Estornos/cancel.
                  </div>
                  <div className="text-xl font-black text-amber-300 mt-0.5">
                    R$ {formatBRL(totalEstornosCancelamento)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-red-500/15 flex items-center justify-center text-red-300">
                  <ArrowUpRight className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                    Sangrias manuais
                  </div>
                  <div className="text-xl font-black text-red-300 mt-0.5">
                    R$ {formatBRL(totalSangrias)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ações Rápidas */}
        <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400 mb-3 px-1">
            Ações Rápidas
          </div>
          <div className="space-y-2.5">
            <ActionRow
              color="emerald"
              icon={<Plus className="w-5 h-5" />}
              title="Suprimento"
              desc="Adicionar valores ao caixa"
              onClick={() => {
                setMovType("suprimento");
                setIsMovimentacaoOpen(true);
              }}
            />
            <ActionRow
              color="red"
              icon={<Minus className="w-5 h-5" />}
              title="Sangria"
              desc="Retirar valores do caixa"
              onClick={() => {
                setMovType("sangria");
                setIsMovimentacaoOpen(true);
              }}
            />
            <ActionRow
              color="blue"
              icon={<FileText className="w-5 h-5" />}
              title="Relatório Z"
              desc="Imprimir fechamento parcial"
              onClick={() =>
                imprimirRelatorioZ({
                  loja,
                  sessao,
                  qtdVendas,
                  totalVendas,
                  ticketMedio,
                  totalDinheiro,
                  totalPix,
                  totalCartao,
                  totalSuprimentos,
                  totalSangrias,
                  totalEstornosCancelamento,
                  totalOutrasSaidas,
                  saldoAtual,
                  operador: user?.email ?? "—",
                })
              }
            />
          </div>
        </Card>
      </div>

      {/* Resumo do turno */}
      <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
        <div className="flex items-center gap-2 mb-4 px-1">
          <TrendingUp className="w-4 h-4 text-slate-400" />
          <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">
            Resumo do Turno
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <ResumoItem
            color="emerald"
            icon={<Wallet className="w-5 h-5" />}
            label="Vendas"
            value={`R$ ${formatBRL(totalVendas)}`}
          />
          <ResumoItem
            color="teal"
            icon={<Link2 className="w-5 h-5" />}
            label="Pix"
            value={`R$ ${formatBRL(totalPix)}`}
          />
          <ResumoItem
            color="blue"
            icon={<CreditCard className="w-5 h-5" />}
            label="Cartão"
            value={`R$ ${formatBRL(totalCartao)}`}
          />
          <ResumoItem
            color="amber"
            icon={<Banknote className="w-5 h-5" />}
            label="Dinheiro"
            value={`R$ ${formatBRL(totalDinheiro)}`}
          />
          <ResumoItem
            color="violet"
            icon={<Receipt className="w-5 h-5" />}
            label="Ticket médio"
            value={`R$ ${formatBRL(ticketMedio)}`}
          />
          <ResumoItem
            color="sky"
            icon={<ShoppingCart className="w-5 h-5" />}
            label="Qtd. vendas"
            value={String(qtdVendas)}
          />
        </div>
      </Card>

      {/* Vendas da Sessão (com cancelamento) */}
      <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
        <div className="flex items-center justify-between mb-4 px-1">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-slate-400" />
            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">
              Vendas da Sessão
            </span>
          </div>
          <span className="text-xs font-bold text-slate-400">
            {vendasAtivas.length} ativa(s) · {cancelledIds.size} cancelada(s)
          </span>
        </div>
        {vendasSessao && vendasSessao.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {vendasSessao.map((v: any) => {
              const cancelada = v.status === "cancelada";
              return (
                <div key={v.id} className="flex items-center gap-4 py-3 px-1">
                  <div className="w-14 text-[11px] font-bold text-slate-400 tabular-nums">
                    {new Date(v.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                  <div
                    className={cn(
                      "w-9 h-9 rounded-full flex items-center justify-center shrink-0",
                      cancelada ? "bg-red-50 text-red-500" : "bg-emerald-50 text-emerald-600",
                    )}
                  >
                    {cancelada ? <Ban className="w-4 h-4" /> : <DollarSign className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-black text-slate-900 truncate">
                      Venda #{v.id.substring(0, 8)}{" "}
                      {cancelada && <span className="text-red-500 text-xs ml-2">CANCELADA</span>}
                    </p>
                    <p className="text-xs text-slate-400 font-medium truncate">
                      {v.clientes?.nome || "Cliente avulso"}
                      {v.desconto > 0 && ` · desconto R$ ${formatBRL(v.desconto)}`}
                    </p>
                  </div>
                  <p
                    className={cn(
                      "text-sm font-black tabular-nums shrink-0",
                      cancelada ? "text-slate-400 line-through" : "text-emerald-600",
                    )}
                  >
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
              <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">
                Movimentações do Turno
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!movimentacoes?.length) {
                  toast.error("Nenhuma movimentação para exportar.");
                  return;
                }
                withExportFeedback("Exportação do log", async () => {
                  const rows: (string | number)[][] = [
                    ["Data", "Tipo", "Valor (R$)", "Descrição", "ID"],
                    ...movimentacoes.map((m: any) => [
                      new Date(m.created_at).toLocaleString("pt-BR"),
                      m.tipo ?? "",
                      (Number(m.valor || 0) / 100).toFixed(2).replace(".", ","),
                      m.descricao ?? "",
                      m.id,
                    ]),
                  ];
                  const stamp = sessao?.id?.slice(0, 8) || "sessao";
                  downloadCsv(rows, `caixa-${stamp}.csv`);
                });
              }}
              className="flex items-center gap-1.5 text-blue-600 font-bold text-sm hover:underline"
            >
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
                    ? {
                        bg: "bg-amber-50",
                        text: "text-amber-600",
                        icon: <Ban className="w-4 h-4" />,
                      }
                    : isVendaCancelada
                      ? {
                          bg: "bg-slate-100",
                          text: "text-slate-500",
                          icon: <DollarSign className="w-4 h-4" />,
                        }
                      : isVenda
                        ? {
                            bg: "bg-emerald-50",
                            text: "text-emerald-600",
                            icon: <DollarSign className="w-4 h-4" />,
                          }
                        : isSangria || signedValue < 0
                          ? {
                              bg: "bg-red-50",
                              text: "text-red-500",
                              icon: <Minus className="w-4 h-4" />,
                            }
                          : {
                              bg: "bg-emerald-50",
                              text: "text-emerald-600",
                              icon: <Plus className="w-4 h-4" />,
                            };
                  const title = isCancelamento
                    ? "Estorno de cancelamento"
                    : isVendaCancelada
                      ? "Venda cancelada — entrada original"
                      : isVenda
                        ? `Venda #${move.id.substring(0, 8)}`
                        : isSangria
                          ? "Sangria"
                          : isSupr
                            ? "Suprimento"
                            : move.descricao || move.tipo;
                  return (
                    <div key={move.id} className="flex items-center gap-4 py-3 px-1 relative">
                      <div className="w-12 text-[11px] font-bold text-slate-400 tabular-nums">
                        {new Date(move.created_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                      <div
                        className={cn(
                          "relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0",
                          cfg.bg,
                          cfg.text,
                        )}
                      >
                        {cfg.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black text-slate-900 truncate">{title}</p>
                        <p className="text-xs text-slate-400 font-medium truncate">
                          {move.descricao || (isVenda ? "Crédito" : "—")}
                        </p>
                      </div>
                      <p
                        className={cn(
                          "text-sm font-black tabular-nums shrink-0",
                          signedValue < 0 ? "text-red-500" : "text-emerald-600",
                        )}
                      >
                        {signedValue < 0 ? "- " : "+ "}R$ {formatBRL(Math.abs(signedValue))}
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 text-center text-slate-400 font-bold text-sm">
                  Nenhuma movimentação registrada.
                </div>
              )}
              {/* Abertura row sempre */}
              <div className="flex items-center gap-4 py-3 px-1 relative">
                <div className="w-12 text-[11px] font-bold text-slate-400 tabular-nums">
                  {new Date(sessao.aberto_em).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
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
              <button
                onClick={() => setShowAll((v) => !v)}
                className="inline-flex items-center gap-2 px-5 h-10 rounded-full border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                {showAll ? "Ver menos" : "Ver todas as movimentações"}{" "}
                <ChevronDown
                  className={cn("w-4 h-4 transition-transform", showAll && "rotate-180")}
                />
              </button>
            </div>
          )}
        </Card>

        {/* Atalhos */}
        <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400 mb-3 px-1">
            Atalhos
          </div>
          <div className="space-y-2.5">
            <ShortcutRow
              icon={<Calendar className="w-5 h-5" />}
              title="Histórico de Caixas"
              desc="Role até a seção 'Histórico' abaixo"
              onClick={() => {
                document
                  .getElementById("historico-caixa")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            />
            <ShortcutRow
              icon={<UserCog className="w-5 h-5" />}
              title="Trocar Operador"
              desc="Em breve — troque via logout/login"
              disabled
            />
            <ShortcutRow
              icon={<Settings className="w-5 h-5" />}
              title="Configurações do Caixa"
              desc="Preferências e configurações"
              onClick={() => navigate({ to: "/app/configuracoes" })}
            />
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
              Esta ação estornará o estoque, removerá os lançamentos financeiros, devolverá
              crédito/fidelidade ao cliente e registrará estorno no caixa. Não pode ser desfeita.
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
              {cancelando ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Ban className="w-4 h-4" />
              )}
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
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Valor (R$)
                </label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-300">
                    R$
                  </div>
                  <Input
                    required
                    value={movValor}
                    onChange={(e) => setMovValor(e.target.value)}
                    placeholder="0,00"
                    className="h-14 pl-12 bg-slate-50 border-none font-black text-xl rounded-2xl"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Motivo / Descrição
                </label>
                <Input
                  required
                  value={movDesc}
                  onChange={(e) => setMovDesc(e.target.value)}
                  placeholder="Ex: Retirada para depósito"
                  className="h-14 bg-slate-50 border-none font-bold rounded-2xl"
                />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50/50 border-t border-slate-100">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsMovimentacaoOpen(false)}
                className="font-black text-slate-500"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={movMutation.isPending}
                className={cn(
                  "font-black px-8 h-12 rounded-xl shadow-lg",
                  movType === "sangria"
                    ? "bg-red-500 hover:bg-red-600 shadow-red-100"
                    : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-100",
                )}
              >
                {movMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  `Confirmar ${movType}`
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isFecharCaixaOpen} onOpenChange={setIsFecharCaixaOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Fechar Caixa</DialogTitle>
            <DialogDescription>
              Conte o dinheiro em caixa e informe o valor contado para registrar a
              conciliação (saldo esperado × valor contado).
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseFloat(
                valorDeclarado.replace(/\./g, "").replace(",", "."),
              );
              if (Number.isNaN(parsed) || parsed < 0) {
                toast.error("Informe um valor válido");
                return;
              }
              closeMutation.mutate(Math.round(parsed * 100));
            }}
            className="space-y-4"
          >
            <div className="rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Saldo esperado</span>
                <b className="text-slate-900">R$ {formatBRL(saldoAtual)}</b>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">
                Valor contado (R$)
              </label>
              <Input
                autoFocus
                inputMode="decimal"
                value={valorDeclarado}
                onChange={(e) => setValorDeclarado(e.target.value)}
                placeholder="0,00"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFecharCaixaOpen(false)}
                disabled={closeMutation.isPending}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={closeMutation.isPending}
                className="bg-red-500 hover:bg-red-600 text-white"
              >
                {closeMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Confirmar fechamento"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ActionRow({
  color,
  icon,
  title,
  desc,
  onClick,
}: {
  color: "emerald" | "red" | "blue";
  icon: React.ReactNode;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  const map = {
    emerald: {
      bg: "bg-emerald-50/60",
      icon: "bg-emerald-500 text-white",
      title: "text-emerald-700",
    },
    red: { bg: "bg-red-50/60", icon: "bg-red-500 text-white", title: "text-red-600" },
    blue: { bg: "bg-blue-50/60", icon: "bg-blue-50 text-blue-600", title: "text-blue-600" },
  }[color];
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 p-3 rounded-2xl transition-all hover:scale-[1.01] text-left",
        map.bg,
      )}
    >
      <div
        className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0", map.icon)}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className={cn("text-sm font-black", map.title)}>{title}</div>
        <div className="text-xs text-slate-500 font-medium truncate">{desc}</div>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
    </button>
  );
}

function ShortcutRow({
  icon,
  title,
  desc,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={disabled ? desc : undefined}
      className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
    >
      <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-black text-slate-900">{title}</div>
        <div className="text-xs text-slate-400 font-medium truncate">{desc}</div>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
    </button>
  );
}

function ResumoItem({
  color,
  icon,
  label,
  value,
}: {
  color: "emerald" | "teal" | "blue" | "amber" | "violet" | "sky";
  icon: React.ReactNode;
  label: string;
  value: string;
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
      <div className={cn("w-11 h-11 rounded-2xl flex items-center justify-center shrink-0", map)}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-xs text-slate-500 font-medium">{label}</div>
        <div className="text-base font-black text-slate-900 truncate">{value}</div>
      </div>
    </div>
  );
}

// ============================================================
// Nova visão: HISTÓRICO DE CAIXA (mostrada quando não há caixa aberto)
// ============================================================

const HC_PRIMARY = "#4F3EF5";
const HC_PRIMARY_BG = "#EEEDFE";
const HC_SUCCESS = "#0F6E56";
const HC_SUCCESS_BG = "#E7F4F0";
const HC_DANGER = "#B4413C";
const HC_DANGER_BG = "#FBEAEA";
const HC_WARN = "#A66A00";
const HC_WARN_BG = "#FFF3E0";

function toISODateHC(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function brl(cents: number | null | undefined) {
  if (cents === null || cents === undefined) return "—";
  return `R$ ${((cents || 0) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function HistoricoCaixaView({
  onAbrir,
  queryClient,
}: {
  onAbrir: () => void;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const { tenantId } = useTenant();

  // Últimos 30 dias por padrão (janela ampla o suficiente para pegar fechamentos recentes)
  const hoje = new Date();
  const inicioPadrao = new Date(hoje);
  inicioPadrao.setDate(hoje.getDate() - 30);
  const [range, setRange] = useState<DateRange | undefined>({ from: inicioPadrao, to: hoje });
  const [lojaId, setLojaId] = useState<string>("todas");
  const [operadorId, setOperadorId] = useState<string>("todos");
  const [confirmarId, setConfirmarId] = useState<string | null>(null);
  const [reabrindo, setReabrindo] = useState(false);

  const { data: lojas } = useQuery({
    queryKey: ["lojas_tenant", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data } = await supabase
        .from("lojas")
        .select("id, nome")
        .eq("tenant_id", tenantId)
        .order("nome");
      return data ?? [];
    },
    enabled: !!tenantId,
  });

  const { data: operadores } = useOperadoresCaixa();

  const filtros = useMemo(
    () => ({
      dataInicio: range?.from ? toISODateHC(range.from) : toISODateHC(inicioPadrao),
      dataFim: range?.to ? toISODateHC(range.to) : toISODateHC(hoje),
      lojaId: lojaId === "todas" ? null : lojaId,
      operadorId: operadorId === "todos" ? null : operadorId,
    }),
    [range, lojaId, operadorId],
  );

  const { data: sessoes, isLoading } = useHistoricoCaixa(filtros);

  const grupos = useMemo(() => {
    const map = new Map<string, SessaoCaixaRow[]>();
    (sessoes ?? []).forEach((s) => {
      const dia = s.aberto_em.slice(0, 10);
      if (!map.has(dia)) map.set(dia, []);
      map.get(dia)!.push(s);
    });
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [sessoes]);

  const ultimoFechamento = useMemo(() => {
    const fechadas = (sessoes ?? []).filter((s) => s.fechado_em);
    if (fechadas.length === 0) return null;
    return fechadas.sort((a, b) => (a.fechado_em! < b.fechado_em! ? 1 : -1))[0];
  }, [sessoes]);

  async function handleReabrir(id: string) {
    setReabrindo(true);
    try {
      const { error } = await supabase.rpc("reabrir_caixa" as any, { p_sessao_id: id });
      if (error) throw error;
      toast.success("Caixa reaberto com sucesso");
      queryClient.invalidateQueries({ queryKey: ["caixa_sessao"] });
      queryClient.invalidateQueries({ queryKey: ["historico-caixa"] });
      setConfirmarId(null);
    } catch (e: any) {
      toast.error(e?.message || "Erro ao reabrir caixa");
    } finally {
      setReabrindo(false);
    }
  }

  const rangeLabel = range?.from
    ? range.to
      ? `${format(range.from, "dd/MM")} → ${format(range.to, "dd/MM")}`
      : format(range.from, "dd/MM/yyyy")
    : "Selecione o período";

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Caixa</h1>
        <p className="text-[13px] text-slate-500 mt-1">
          Nenhum caixa aberto — histórico de fechamentos recentes
        </p>
      </div>

      {/* Filtros */}
      <div className="border rounded-[14px] p-4 bg-white">
        <div className="flex flex-wrap gap-3 items-end">
          {(lojas?.length ?? 0) > 1 && (
            <div className="min-w-[180px]">
              <label className="text-xs text-slate-500 mb-1 block">Loja</label>
              <Select value={lojaId} onValueChange={setLojaId}>
                <SelectTrigger className="h-9 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as lojas</SelectItem>
                  {(lojas ?? []).map((l: any) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="min-w-[180px]">
            <label className="text-xs text-slate-500 mb-1 block">Operador</label>
            <Select value={operadorId} onValueChange={setOperadorId}>
              <SelectTrigger className="h-9 rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                {(operadores ?? []).map((o) => (
                  <SelectItem key={o.id!} value={o.id!}>
                    {o.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[240px]">
            <label className="text-xs text-slate-500 mb-1 block">Período</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="h-9 rounded-lg justify-start font-normal gap-2 w-full"
                >
                  <TbCalendar className="w-4 h-4" />
                  {rangeLabel}
                  <TbChevronDown className="w-4 h-4 ml-auto" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                <CalendarPicker
                  mode="range"
                  selected={range}
                  onSelect={setRange}
                  numberOfMonths={2}
                  locale={ptBR}
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      {/* Banner Caixa fechado */}
      <div className="border rounded-[14px] p-4 bg-white flex items-center gap-4">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center"
          style={{ background: HC_WARN_BG, color: HC_WARN }}
        >
          <TbLock className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-slate-900">Caixa fechado</div>
          <div className="text-[13px] text-slate-500 truncate">
            {ultimoFechamento
              ? `Último fechamento: ${format(new Date(ultimoFechamento.fechado_em!), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })} por ${ultimoFechamento.operador.nome}`
              : "Sem fechamentos no período selecionado"}
          </div>
        </div>
        <Button
          onClick={onAbrir}
          className="gap-2 h-10 rounded-lg text-white"
          style={{ background: HC_PRIMARY }}
        >
          <TbPlus className="w-4 h-4" /> Abrir caixa
        </Button>
      </div>

      {/* Lista por dia */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      ) : grupos.length === 0 ? (
        <div className="border rounded-[14px] p-8 text-center text-slate-500 text-[13px]">
          Nenhuma sessão de caixa encontrada no período.
        </div>
      ) : (
        <div className="space-y-5">
          {grupos.map(([dia, itens]) => {
            const totalVendasDia = itens.reduce((a, s) => a + s.totalVendas, 0);
            const totalDiferenca = itens.reduce((a, s) => a + (s.diferenca || 0), 0);
            const dataDia = new Date(`${dia}T12:00:00`);
            return (
              <div key={dia} className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {format(dataDia, "dd 'de' MMMM", { locale: ptBR })}
                    </div>
                    <div className="text-[12px] text-slate-500">
                      {format(dataDia, "EEEE", { locale: ptBR })}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="text-[12px] px-2 py-1 rounded-md font-medium"
                      style={{ background: HC_PRIMARY_BG, color: HC_PRIMARY }}
                    >
                      {itens.length} {itens.length === 1 ? "sessão" : "sessões"}
                    </span>
                    <span
                      className="text-[12px] px-2 py-1 rounded-md font-medium"
                      style={{ background: HC_PRIMARY_BG, color: HC_PRIMARY }}
                    >
                      Vendas {brl(totalVendasDia)}
                    </span>
                    {totalDiferenca === 0 ? (
                      <span
                        className="text-[12px] px-2 py-1 rounded-md font-medium"
                        style={{ background: HC_SUCCESS_BG, color: HC_SUCCESS }}
                      >
                        Sem diferença
                      </span>
                    ) : (
                      <span
                        className="text-[12px] px-2 py-1 rounded-md font-medium"
                        style={{ background: HC_DANGER_BG, color: HC_DANGER }}
                      >
                        Diferença {brl(totalDiferenca)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  {itens.map((s) => (
                    <SessaoCard key={s.id} s={s} onReabrir={() => setConfirmarId(s.id)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de confirmação */}
      <AlertDialog open={!!confirmarId} onOpenChange={(o) => !o && setConfirmarId(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Reabrir caixa?</AlertDialogTitle>
            <AlertDialogDescription>
              A sessão voltará ao status "aberto" e a reabertura ficará registrada no histórico de
              auditoria. Apenas administradores podem reabrir, e somente a última sessão do dia.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={reabrindo}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={reabrindo}
              onClick={(e) => {
                e.preventDefault();
                if (confirmarId) handleReabrir(confirmarId);
              }}
              style={{ background: HC_PRIMARY }}
            >
              {reabrindo ? <Loader2 className="w-4 h-4 animate-spin" /> : "Reabrir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SessaoCard({ s, onReabrir }: { s: SessaoCaixaRow; onReabrir: () => void }) {
  const badgeStyle =
    s.status === "aberto"
      ? { background: HC_SUCCESS_BG, color: HC_SUCCESS, label: "Aberto" }
      : s.reaberto_em
        ? { background: HC_WARN_BG, color: HC_WARN, label: "Reaberto" }
        : { background: HC_PRIMARY_BG, color: HC_PRIMARY, label: "Fechado" };
  const dif = s.diferenca;

  return (
    <div className="border rounded-[14px] p-4 bg-white">
      <div className="flex items-start gap-3">
        <div
          className="w-[34px] h-[34px] rounded-full flex items-center justify-center font-semibold text-white text-[13px] shrink-0"
          style={{ background: HC_PRIMARY }}
        >
          {s.operador.iniciais}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-slate-900 truncate">{s.operador.nome}</div>
          <div className="text-[12px] text-slate-500 truncate">
            {format(new Date(s.aberto_em), "HH:mm", { locale: ptBR })}
            {" → "}
            {s.fechado_em ? format(new Date(s.fechado_em), "HH:mm", { locale: ptBR }) : "—"}
            {" · "}
            {s.loja_nome}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="text-[12px] px-2 py-1 rounded-md font-medium"
            style={{ background: badgeStyle.background, color: badgeStyle.color }}
          >
            {badgeStyle.label}
          </span>
          {s.podeReabrir && (
            <Button
              variant="outline"
              onClick={onReabrir}
              className="h-8 gap-1.5 rounded-lg text-[12px] font-semibold"
              style={{ color: HC_WARN, borderColor: "#E5E7EB" }}
            >
              <TbRefresh className="w-4 h-4" /> Reabrir
            </Button>
          )}
        </div>
      </div>

      <div className="mt-3 pt-3 border-t grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <ValorHC label="Saldo inicial" value={brl(s.saldo_inicial)} />
        <ValorHC label="Vendas" value={brl(s.totalVendas)} />
        <ValorHC label="Suprimentos" value={brl(s.totalSuprimentos)} />
        <ValorHC label="Sangrias" value={brl(s.totalSangrias)} />
        <ValorHC label="Saldo sistema" value={brl(s.saldo_final)} />
        <ValorHC
          label="Diferença"
          value={brl(dif)}
          color={dif === null || dif === undefined ? undefined : dif >= 0 ? HC_SUCCESS : HC_DANGER}
        />
      </div>

      {s.reaberto_em && (
        <div className="mt-3 text-[12px]" style={{ color: HC_WARN }}>
          Reaberto por {s.reaberto_por_nome ?? "—"} em{" "}
          {format(new Date(s.reaberto_em), "dd/MM/yyyy", { locale: ptBR })} às{" "}
          {format(new Date(s.reaberto_em), "HH:mm", { locale: ptBR })}
        </div>
      )}
      {!s.ehUltimaDoDia && s.status === "fechado" && (
        <div className="mt-2 text-[12px] text-slate-500 flex items-center gap-1.5">
          <TbLock className="w-3.5 h-3.5" /> Só a última sessão do dia pode ser reaberta
        </div>
      )}
    </div>
  );
}

function ValorHC({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[12px] text-slate-500">{label}</div>
      <div className="text-[13px] font-semibold truncate" style={{ color: color ?? "#0F172A" }}>
        {value}
      </div>
    </div>
  );
}
