/**
 * VENDY360-DOC — Histórico do Produto
 * Arquivo: src/routes/app/produtos.$id.historico.tsx
 *
 * Linha do tempo completa do produto: KPIs, vendas, devoluções, movimentações de estoque, histórico de preço e auditoria.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { PageHeader, StatStrip } from "@/components/layout/v2";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Package,
  Barcode,
  Tag,
  Building2,
  Truck,
  Activity,
  Calendar,
  ShoppingCart,
  RotateCcw,
  Boxes,
  DollarSign,
  TrendingUp,
  Clock,
  Award,
  Printer,
  FileDown,
  FileSpreadsheet,
  Share2,
  Search,
  Plus,
  Minus,
  ArrowLeftRight,
  Edit,
  AlertTriangle,
  ClipboardCheck,
  XCircle,
  History,
  Image as ImageIcon,
  ChevronRight,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import { downloadXlsx, downloadPdfTable, withExportFeedback } from "@/lib/export-helpers";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/app/produtos/$id/historico")({
  component: HistoricoProduto,
});

const brl = (v: number) => `R$ ${(v / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
const dt = (s?: string | null) => (s ? new Date(s).toLocaleString("pt-BR") : "—");
const dtShort = (s?: string | null) => (s ? new Date(s).toLocaleDateString("pt-BR") : "—");

type EventoTipo =
  | "cadastro"
  | "entrada"
  | "compra"
  | "venda"
  | "devolucao"
  | "troca"
  | "transferencia"
  | "ajuste"
  | "perda"
  | "preco"
  | "alteracao"
  | "cancelamento"
  | "baixa"
  | "inventario";

const eventoMeta: Record<EventoTipo, { label: string; icon: any; color: string; bg: string }> = {
  cadastro: {
    label: "Produto cadastrado",
    icon: Plus,
    color: "text-blue-600",
    bg: "bg-blue-50 border-blue-200",
  },
  entrada: {
    label: "Entrada de estoque",
    icon: Boxes,
    color: "text-emerald-600",
    bg: "bg-emerald-50 border-emerald-200",
  },
  compra: {
    label: "Compra fornecedor",
    icon: Truck,
    color: "text-emerald-700",
    bg: "bg-emerald-50 border-emerald-200",
  },
  venda: {
    label: "Venda realizada",
    icon: ShoppingCart,
    color: "text-blue-600",
    bg: "bg-blue-50 border-blue-200",
  },
  devolucao: {
    label: "Devolução",
    icon: RotateCcw,
    color: "text-amber-600",
    bg: "bg-amber-50 border-amber-200",
  },
  troca: {
    label: "Troca de produto",
    icon: ArrowLeftRight,
    color: "text-blue-600",
    bg: "bg-blue-50 border-blue-200",
  },
  transferencia: {
    label: "Transferência",
    icon: ArrowLeftRight,
    color: "text-cyan-600",
    bg: "bg-cyan-50 border-cyan-200",
  },
  ajuste: {
    label: "Ajuste manual",
    icon: Edit,
    color: "text-slate-600",
    bg: "bg-slate-50 border-slate-200",
  },
  perda: {
    label: "Perda / avaria",
    icon: AlertTriangle,
    color: "text-red-600",
    bg: "bg-red-50 border-red-200",
  },
  preco: {
    label: "Alteração de preço",
    icon: DollarSign,
    color: "text-yellow-600",
    bg: "bg-yellow-50 border-yellow-200",
  },
  alteracao: {
    label: "Cadastro alterado",
    icon: Edit,
    color: "text-slate-600",
    bg: "bg-slate-50 border-slate-200",
  },
  cancelamento: {
    label: "Venda cancelada",
    icon: XCircle,
    color: "text-rose-600",
    bg: "bg-rose-50 border-rose-200",
  },
  baixa: {
    label: "Baixa de estoque",
    icon: Minus,
    color: "text-orange-600",
    bg: "bg-orange-50 border-orange-200",
  },
  inventario: {
    label: "Inventário",
    icon: ClipboardCheck,
    color: "text-teal-600",
    bg: "bg-teal-50 border-teal-200",
  },
};

function HistoricoProduto() {
  const { id } = Route.useParams();
  const { tenantId } = useTenant();
  const [tab, setTab] = useState("timeline");
  const [search, setSearch] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState<string>("todos");
  const [exportando, setExportando] = useState<null | "excel" | "pdf">(null);

  // Produto: valida que pertence ao tenant ativo (RLS + filtro explícito).
  const {
    data: produto,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["produto-detalhe", id, tenantId],
    enabled: !!id && !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("*, categorias(nome), produto_variantes(*), fotos_produto(url_imagem)")
        .eq("id", id)
        .eq("tenant_id", tenantId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: itensVenda = [] } = useQuery({
    queryKey: ["produto-vendas", id, tenantId],
    enabled: !!produto && !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("itens_venda")
        .select("*, vendas(id, created_at, status, cliente_id, total, tenant_id, clientes(nome))")
        .eq("tenant_id", tenantId!)
        .eq("produto_id", id)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: movs = [] } = useQuery({
    queryKey: ["produto-movs", id, produto?.id, tenantId],
    enabled: !!produto && !!tenantId,
    queryFn: async () => {
      const varianteIds = (produto?.produto_variantes || []).map((v: any) => v.id);
      if (varianteIds.length === 0) return [];
      const { data, error } = await supabase
        .from("movimentacoes_estoque")
        .select(
          "id, tipo, quantidade, motivo, created_at, created_by, variante_id, loja_id, tenant_id",
        )
        .eq("tenant_id", tenantId!)
        .in("variante_id", varianteIds)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data || [];
    },
  });

  // Auditoria: mudanças no cadastro/preço registradas em audit_logs.
  const { data: auditoria = [] } = useQuery({
    queryKey: ["produto-auditoria", id, tenantId],
    enabled: !!id && !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_logs")
        .select("id, action, resource, resource_id, actor_user_id, details, created_at, tenant_id")
        .eq("tenant_id", tenantId!)
        .eq("resource", "produto")
        .eq("resource_id", id)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data || [];
    },
  });

  const estoqueAtual = useMemo(
    () => produto?.produto_variantes?.reduce((s: number, v: any) => s + (v.estoque || 0), 0) || 0,
    [produto],
  );

  const stats = useMemo(() => {
    const finalizadas = itensVenda.filter(
      (i: any) => i.vendas?.status !== "cancelada" && i.vendas?.status !== "devolvida",
    );
    const vendidas = finalizadas.reduce((s: number, i: any) => s + (i.quantidade || 0), 0);
    const faturado = finalizadas.reduce(
      (s: number, i: any) => s + (i.preco_unitario || 0) * (i.quantidade || 0),
      0,
    );
    const custoUnit = produto?.preco_custo || 0;
    const lucro = faturado - vendidas * custoUnit;
    const ultimaVenda = itensVenda[0]?.vendas?.created_at;
    const ultimaMov = movs[0]?.created_at;
    return { vendidas, faturado, lucro, ultimaVenda, ultimaMov };
  }, [itensVenda, movs, produto]);

  // Timeline construída somente a partir de dados reais (produto, movs, vendas, audit).
  const timeline = useMemo(() => {
    const eventos: Array<{
      tipo: EventoTipo;
      data: string;
      usuario: string;
      qtd?: number;
      saldo?: number;
      obs?: string;
      referencia?: string;
    }> = [];

    if (produto?.created_at) {
      eventos.push({
        tipo: "cadastro",
        data: produto.created_at,
        usuario: "Sistema",
        obs: `Produto "${produto.nome}" cadastrado no catálogo`,
        referencia: `produto:${produto.id}`,
      });
    }

    movs.forEach((m: any) => {
      const t = String(m.tipo || "").toLowerCase();
      let tipo: EventoTipo = "ajuste";
      if (t === "entrada") tipo = "entrada";
      else if (t === "saida") tipo = "baixa";
      else if (t === "ajuste") tipo = "ajuste";
      else if (t === "transferencia") tipo = "transferencia";
      else if (t === "perda") tipo = "perda";
      else if (t === "inventario") tipo = "inventario";
      else if (t === "cancelamento") tipo = "cancelamento";
      eventos.push({
        tipo,
        data: m.created_at,
        usuario: m.created_by ? `Usuário ${String(m.created_by).slice(0, 8)}` : "Sistema",
        qtd: m.quantidade,
        obs: m.motivo || undefined,
        referencia: `mov:${m.id}`,
      });
    });

    itensVenda.forEach((i: any) => {
      const status = i.vendas?.status;
      eventos.push({
        tipo: status === "cancelada" || status === "devolvida" ? "cancelamento" : "venda",
        data: i.vendas?.created_at || i.created_at,
        usuario: i.vendas?.clientes?.nome || "Venda balcão",
        qtd: i.quantidade,
        obs: `Pedido #${(i.vendas?.id || "").slice(0, 8)} · ${brl((i.preco_unitario || 0) * (i.quantidade || 0))}`,
        referencia: `venda:${i.vendas?.id}`,
      });
    });

    auditoria.forEach((a: any) => {
      const action = String(a.action || "").toLowerCase();
      let tipo: EventoTipo = "alteracao";
      if (action.includes("preco") || action.includes("price")) tipo = "preco";
      else if (action.includes("delete") || action.includes("remove")) tipo = "perda";
      const det = a.details ?? {};
      const obs =
        typeof det === "object" && det
          ? Object.entries(det)
              .slice(0, 4)
              .map(([k, v]) => `${k}: ${String(v)}`)
              .join(" · ")
          : undefined;
      eventos.push({
        tipo,
        data: a.created_at,
        usuario: a.actor_user_id ? `Usuário ${String(a.actor_user_id).slice(0, 8)}` : "Sistema",
        obs: obs || a.action,
        referencia: `audit:${a.id}`,
      });
    });

    return eventos.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
  }, [produto, movs, itensVenda, auditoria]);

  const timelineFiltrada = timeline.filter((e) => {
    if (tipoFiltro !== "todos" && e.tipo !== tipoFiltro) return false;
    if (
      search &&
      !`${eventoMeta[e.tipo].label} ${e.usuario} ${e.obs ?? ""} ${e.referencia ?? ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
      return false;
    return true;
  });

  // Gráficos mensais
  const chartData = useMemo(() => {
    const meses: Record<
      string,
      { mes: string; vendas: number; faturamento: number; lucro: number; estoque: number }
    > = {};
    const custoUnit = produto?.preco_custo || 0;
    itensVenda.forEach((i: any) => {
      const d = new Date(i.vendas?.created_at || i.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!meses[key])
        meses[key] = { mes: key, vendas: 0, faturamento: 0, lucro: 0, estoque: estoqueAtual };
      meses[key].vendas += i.quantidade || 0;
      meses[key].faturamento += ((i.preco_unitario || 0) * (i.quantidade || 0)) / 100;
      meses[key].lucro += (((i.preco_unitario || 0) - custoUnit) * (i.quantidade || 0)) / 100;
    });
    return Object.values(meses)
      .sort((a, b) => a.mes.localeCompare(b.mes))
      .slice(-12);
  }, [itensVenda, produto, estoqueAtual]);

  const devolucoes = itensVenda.filter(
    (i: any) => i.vendas?.status === "devolvida" || i.vendas?.status === "cancelada",
  );

  if (isLoading) return <div className="p-8 text-slate-500">Carregando dossiê do produto...</div>;
  if (isError)
    return (
      <div className="p-8">
        <Link to="/app/produtos">
          <Button variant="ghost">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
        </Link>
        <Card className="mt-6 p-12 text-center">
          <p className="text-red-500">Erro ao carregar histórico do produto</p>
        </Card>
      </div>
    );
  if (!produto)
    return (
      <div className="p-8">
        <Link to="/app/produtos">
          <Button variant="ghost">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
        </Link>
        <Card className="mt-6 p-12 text-center">
          <p className="text-slate-500">Produto não encontrado neste tenant</p>
        </Card>
      </div>
    );

  const fotoUrl = produto.fotos_produto?.[0]?.url_imagem;
  const statusBadge = produto.ativo ? (
    <Badge className="bg-emerald-500 hover:bg-emerald-600">Ativo</Badge>
  ) : (
    <Badge variant="secondary">Inativo</Badge>
  );

  return (
    <div className="space-y-5">
      {/* Breadcrumb / actions */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Link
            to="/app/produtos"
            className="hover:text-slate-900 font-medium flex items-center gap-1"
          >
            <ArrowLeft className="w-4 h-4" /> Produtos
          </Link>
          <ChevronRight className="w-4 h-4" />
          <span className="font-semibold text-slate-900">Histórico completo</span>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-9 rounded-lg gap-2"
            onClick={() => window.print()}
          >
            <Printer className="w-4 h-4" /> Imprimir
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={exportando === "excel"}
            className="h-9 rounded-lg gap-2"
            onClick={() =>
              withExportFeedback(
                "Exportação Excel",
                () =>
                  downloadXlsx(
                    timelineFiltrada.map((e) => ({
                      Data: new Date(e.data).toLocaleString("pt-BR"),
                      Tipo: eventoMeta[e.tipo]?.label ?? e.tipo,
                      Usuario: e.usuario,
                      Quantidade: e.qtd ?? "",
                      Observacao: e.obs ?? "",
                      Referencia: e.referencia ?? "",
                    })),
                    `historico-${produto?.nome?.replace(/[^a-z0-9]+/gi, "_") || id}.xlsx`,
                    "Histórico",
                  ),
                (b) => setExportando(b ? "excel" : null),
              )
            }
          >
            {exportando === "excel" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4" />
            )}{" "}
            Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={exportando === "pdf"}
            className="h-9 rounded-lg gap-2"
            onClick={() =>
              withExportFeedback(
                "Exportação PDF",
                () =>
                  downloadPdfTable(
                    `Histórico — ${produto?.nome ?? ""}`,
                    ["Data", "Tipo", "Usuário", "Qtd", "Observação"],
                    timelineFiltrada.map((e) => [
                      new Date(e.data).toLocaleString("pt-BR"),
                      eventoMeta[e.tipo]?.label ?? e.tipo,
                      e.usuario,
                      e.qtd != null ? String(e.qtd) : "",
                      e.obs ?? "",
                    ]),
                    `historico-${produto?.nome?.replace(/[^a-z0-9]+/gi, "_") || id}.pdf`,
                  ),
                (b) => setExportando(b ? "pdf" : null),
              )
            }
          >
            {exportando === "pdf" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileDown className="w-4 h-4" />
            )}{" "}
            PDF
          </Button>
        </div>
      </div>

      <PageHeader
        title={produto.nome}
        sub={produto.descricao || "Ficha completa: dados, vendas, estoque e preços deste produto."}
        actions={<div className="flex items-center gap-2">{statusBadge}</div>}
      />

      <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
        <div className="flex flex-col gap-5 lg:flex-row">
          <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E4E7EC] bg-[#F6F7F9] lg:h-32 lg:w-32">
            {fotoUrl ? (
              <img src={fotoUrl} alt={produto.nome} className="h-full w-full object-cover" />
            ) : (
              <ImageIcon className="h-12 w-12 text-slate-300" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 ">
              <Info icon={Tag} label="SKU" value={produto.sku || "—"} />
              <Info
                icon={Barcode}
                label="Cód. de barras"
                value={produto.codigo_barras || produto.ean || "—"}
              />
              <Info
                icon={Building2}
                label="Categoria"
                value={produto.categorias?.nome || "Sem categoria"}
              />
              <Info icon={Award} label="NCM" value={produto.ncm || "—"} />
              <Info icon={Boxes} label="Estoque atual" value={`${estoqueAtual} un`} />
              <Info
                icon={DollarSign}
                label="Preço de venda"
                value={brl(produto.preco_venda || 0)}
              />
              <Info icon={Calendar} label="Cadastrado em" value={dtShort(produto.created_at)} />
              <Info icon={Clock} label="Última venda" value={dtShort(stats.ultimaVenda)} />
            </div>
          </div>
        </div>
      </div>

      <StatStrip
        items={[
          ["Qtd vendida", `${stats.vendidas}`],
          ["Faturado", brl(stats.faturado)],
          ["Lucro estimado", brl(stats.lucro)],
          ["Devoluções", `${devolucoes.length}`],
          ["Estoque atual", `${estoqueAtual}`, `${movs.length} movimentações`],
          [
            "Giro",
            estoqueAtual > 0 ? `${(stats.vendidas / estoqueAtual).toFixed(2)}x` : "—",
            `última mov. ${dtShort(stats.ultimaMov)}`,
          ],
        ]}
      />

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="h-11 flex-wrap justify-start rounded-none border-b border-[#E4E7EC] bg-transparent p-0">
          <TabsTrigger
            value="timeline"
            className="gap-2 rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            <History className="w-4 h-4" />
            Timeline
          </TabsTrigger>
          <TabsTrigger
            value="vendas"
            className="gap-2 rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            <ShoppingCart className="w-4 h-4" />
            Vendas
          </TabsTrigger>
          <TabsTrigger
            value="devolucoes"
            className="gap-2 rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            <RotateCcw className="w-4 h-4" />
            Devoluções
          </TabsTrigger>
          <TabsTrigger
            value="estoque"
            className="gap-2 rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            <Boxes className="w-4 h-4" />
            Estoque
          </TabsTrigger>
          <TabsTrigger
            value="precos"
            className="gap-2 rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            <DollarSign className="w-4 h-4" />
            Preços
          </TabsTrigger>
          <TabsTrigger
            value="auditoria"
            className="gap-2 rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            <ClipboardCheck className="w-4 h-4" />
            Auditoria
          </TabsTrigger>
          <TabsTrigger
            value="graficos"
            className="gap-2 rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            <TrendingUp className="w-4 h-4" />
            Indicadores
          </TabsTrigger>
        </TabsList>

        {/* Timeline */}
        <TabsContent value="timeline" className="space-y-4">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
              <div>
                <CardTitle className="text-lg font-semibold text-slate-900">
                  Linha do tempo
                </CardTitle>
                <p className="text-sm text-slate-500 font-bold">
                  {timelineFiltrada.length} eventos encontrados
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Buscar evento..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 w-64 rounded-xl"
                  />
                </div>
                <Select value={tipoFiltro} onValueChange={setTipoFiltro}>
                  <SelectTrigger className="w-48 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os eventos</SelectItem>
                    {Object.entries(eventoMeta).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {timelineFiltrada.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  Nenhum evento registrado ainda
                </div>
              ) : (
                <div className="relative pl-8 space-y-4 before:content-[''] before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-blue-200 before:via-blue-200 before:to-pink-200 dark:before:from-blue-900 dark:before:via-blue-900 dark:before:to-pink-900">
                  {timelineFiltrada.map((e, i) => {
                    const meta = eventoMeta[e.tipo];
                    const Icon = meta.icon;
                    return (
                      <div key={i} className="relative group">
                        <div
                          className={`absolute -left-8 top-2 w-7 h-7 rounded-full ${meta.bg} border-2 flex items-center justify-center shadow-sm`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${meta.color}`} />
                        </div>
                        <div
                          className={`p-4 rounded-2xl border ${meta.bg} hover:shadow-md transition-all dark:bg-slate-800/50 dark:border-slate-700`}
                        >
                          <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`font-black text-sm ${meta.color}`}>
                                  {meta.label}
                                </span>
                                {e.qtd != null && (
                                  <Badge variant="outline" className="font-bold">
                                    {e.qtd > 0 ? `+${e.qtd}` : e.qtd} un
                                  </Badge>
                                )}
                                {e.saldo != null && (
                                  <Badge variant="secondary" className="font-bold">
                                    Saldo: {e.saldo}
                                  </Badge>
                                )}
                              </div>
                              {e.obs && (
                                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                                  {e.obs}
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-2 flex-wrap">
                                <span className="text-xs text-slate-400 font-bold">
                                  por {e.usuario}
                                </span>
                                {e.referencia && (
                                  <Badge variant="outline" className="font-mono text-[10px]">
                                    {e.referencia}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <span className="text-xs font-bold text-slate-500 whitespace-nowrap">
                              {dt(e.data)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Vendas */}
        <TabsContent value="vendas">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900">
                Histórico de vendas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Qtd</TableHead>
                    <TableHead>Vlr unit</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {itensVenda.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-slate-400 py-8">
                        Nenhuma venda registrada
                      </TableCell>
                    </TableRow>
                  )}
                  {itensVenda.map((i: any) => (
                    <TableRow key={i.id}>
                      <TableCell>{dtShort(i.vendas?.created_at)}</TableCell>
                      <TableCell className="font-mono text-xs">
                        #{(i.vendas?.id || "").slice(0, 8)}
                      </TableCell>
                      <TableCell className="font-semibold">
                        {i.vendas?.clientes?.nome || "Venda balcão"}
                      </TableCell>
                      <TableCell>{i.quantidade}</TableCell>
                      <TableCell>{brl(i.preco_unitario || 0)}</TableCell>
                      <TableCell className="font-bold">
                        {brl((i.preco_unitario || 0) * (i.quantidade || 0))}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={i.vendas?.status === "finalizada" ? "default" : "secondary"}
                        >
                          {i.vendas?.status || "—"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Devoluções */}
        <TabsContent value="devolucoes">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900">
                Devoluções e cancelamentos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Qtd</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {devolucoes.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-slate-400 py-8">
                        Nenhuma devolução registrada
                      </TableCell>
                    </TableRow>
                  )}
                  {devolucoes.map((i: any) => (
                    <TableRow key={i.id}>
                      <TableCell>{dtShort(i.vendas?.created_at)}</TableCell>
                      <TableCell className="font-mono text-xs">
                        #{(i.vendas?.id || "").slice(0, 8)}
                      </TableCell>
                      <TableCell>{i.vendas?.clientes?.nome || "—"}</TableCell>
                      <TableCell>{i.quantidade}</TableCell>
                      <TableCell className="text-slate-500">—</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{i.vendas?.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Estoque */}
        <TabsContent value="estoque">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900">
                Movimentações de estoque
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data/Hora</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Quantidade</TableHead>
                    <TableHead>Saldo anterior</TableHead>
                    <TableHead>Saldo atual</TableHead>
                    <TableHead>Observação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-slate-400 py-8">
                        Nenhuma movimentação
                      </TableCell>
                    </TableRow>
                  )}
                  {movs.map((m: any) => (
                    <TableRow key={m.id}>
                      <TableCell>{dt(m.created_at)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {m.tipo}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-bold">{m.quantidade}</TableCell>
                      <TableCell>{m.saldo_anterior ?? "—"}</TableCell>
                      <TableCell className="font-bold">{m.saldo_apos ?? "—"}</TableCell>
                      <TableCell className="text-slate-500 text-sm">{m.motivo || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preços */}
        <TabsContent value="precos">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900">
                Histórico de preços
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const eventosPreco = auditoria.filter((a: any) => {
                  const act = String(a.action || "").toLowerCase();
                  return act.includes("preco") || act.includes("price");
                });
                return (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Preço anterior</TableHead>
                        <TableHead>Novo preço</TableHead>
                        <TableHead>Diferença</TableHead>
                        <TableHead>Usuário</TableHead>
                        <TableHead>Motivo</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {eventosPreco.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-slate-400 py-8">
                            Nenhuma alteração de preço registrada
                          </TableCell>
                        </TableRow>
                      )}
                      {eventosPreco.map((a: any) => {
                        const d = a.details ?? {};
                        const antigo = Number(d.preco_anterior ?? d.old_price ?? 0);
                        const novo = Number(d.preco_novo ?? d.new_price ?? 0);
                        const dif = novo - antigo;
                        return (
                          <TableRow key={a.id}>
                            <TableCell>{dtShort(a.created_at)}</TableCell>
                            <TableCell>{antigo ? brl(antigo) : "—"}</TableCell>
                            <TableCell className="font-bold">{novo ? brl(novo) : "—"}</TableCell>
                            <TableCell>
                              <Badge className={dif >= 0 ? "bg-emerald-500" : "bg-red-500"}>
                                {dif >= 0 ? "+" : ""}
                                {brl(dif)}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {a.actor_user_id ? String(a.actor_user_id).slice(0, 8) : "Sistema"}
                            </TableCell>
                            <TableCell className="text-slate-500">{d.motivo ?? a.action}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Auditoria */}
        <TabsContent value="auditoria">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900">
                Auditoria completa
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data/Hora</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Detalhes</TableHead>
                    <TableHead>Referência</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditoria.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-slate-400 py-8">
                        Nenhum evento de auditoria registrado
                      </TableCell>
                    </TableRow>
                  )}
                  {auditoria.map((a: any) => (
                    <TableRow key={a.id}>
                      <TableCell>{dt(a.created_at)}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {a.actor_user_id ? String(a.actor_user_id).slice(0, 8) : "Sistema"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{a.action}</Badge>
                      </TableCell>
                      <TableCell className="text-slate-500 text-xs max-w-md truncate">
                        {a.details ? JSON.stringify(a.details) : "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {String(a.id).slice(0, 8)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Gráficos */}
        <TabsContent value="graficos" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Vendas por mês" subtitle="Unidades vendidas">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="mes" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="vendas" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Faturamento mensal" subtitle="Receita gerada (R$)">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="fat" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="mes" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="faturamento"
                    stroke="#8b5cf6"
                    fill="url(#fat)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Lucro mensal" subtitle="Margem estimada (R$)">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="mes" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="lucro"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Evolução de estoque" subtitle="Saldo histórico">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="est" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="mes" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="estoque"
                    stroke="#06b6d4"
                    fill="url(#est)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Kpi
              icon={TrendingUp}
              label="Giro de estoque"
              value={estoqueAtual > 0 ? `${(stats.vendidas / estoqueAtual).toFixed(2)}x` : "—"}
              tone="emerald"
            />
            <Kpi
              icon={RotateCcw}
              label="Taxa de devolução"
              value={
                stats.vendidas > 0
                  ? `${((devolucoes.length / stats.vendidas) * 100).toFixed(1)}%`
                  : "0%"
              }
              tone="amber"
            />
            <Kpi
              icon={DollarSign}
              label="Ticket médio"
              value={itensVenda.length > 0 ? brl(stats.faturado / itensVenda.length) : brl(0)}
              tone="purple"
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Info({ icon: Icon, label, value }: any) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="text-sm font-semibold text-slate-900 truncate">{value}</p>
      </div>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, color = "text-slate-900" }: any) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <Icon className="w-4 h-4 text-slate-400" />
      </div>
      <div className={`text-2xl font-semibold ${color} truncate`}>{value}</div>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: any) {
  return (
    <Card className="border border-slate-200 shadow-none rounded-xl">
      <CardHeader>
        <CardTitle className="text-base font-semibold text-slate-900">{title}</CardTitle>
        <p className="text-xs font-medium text-slate-500">{subtitle}</p>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
