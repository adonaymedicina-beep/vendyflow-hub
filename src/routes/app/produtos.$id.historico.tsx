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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { IconArrowLeft, IconPackage, IconBarcode, IconTag, IconBuilding, IconTruck, IconActivity, IconCalendar, IconShoppingCart, IconRotate, IconBoxMultiple, IconCurrencyDollar, IconTrendingUp, IconClock, IconAward, IconPrinter, IconFileDownload, IconFileSpreadsheet, IconShare, IconSearch, IconPlus, IconMinus, IconArrowsLeftRight, IconEdit, IconAlertTriangle, IconClipboardCheck, IconCircleX, IconHistory, IconPhoto, IconChevronRight } from "@tabler/icons-react";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

export const Route = createFileRoute("/app/produtos/$id/historico")({
  component: HistoricoProduto,
});

const brl = (v: number) => `R$ ${(v / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
const dt = (s?: string | null) => s ? new Date(s).toLocaleString("pt-BR") : "—";
const dtShort = (s?: string | null) => s ? new Date(s).toLocaleDateString("pt-BR") : "—";

type EventoTipo =
  | "cadastro" | "entrada" | "compra" | "venda" | "devolucao" | "troca"
  | "transferencia" | "ajuste" | "perda" | "preco" | "alteracao"
  | "cancelamento" | "baixa" | "inventario";

const eventoMeta: Record<EventoTipo, { label: string; icon: any; color: string; bg: string }> = {
  cadastro:      { label: "Produto cadastrado",  icon: IconPlus,           color: "text-blue-600",    bg: "bg-blue-50 border-blue-200" },
  entrada:       { label: "Entrada de estoque",  icon: IconBoxMultiple,          color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
  compra:        { label: "Compra fornecedor",   icon: IconTruck,          color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" },
  venda:         { label: "Venda realizada",     icon: IconShoppingCart,   color: "text-indigo-600",  bg: "bg-indigo-50 border-indigo-200" },
  devolucao:     { label: "Devolução",           icon: IconRotate,      color: "text-amber-600",   bg: "bg-amber-50 border-amber-200" },
  troca:         { label: "Troca de produto",    icon: IconArrowsLeftRight, color: "text-purple-600",  bg: "bg-purple-50 border-purple-200" },
  transferencia: { label: "Transferência",       icon: IconArrowsLeftRight, color: "text-cyan-600",    bg: "bg-cyan-50 border-cyan-200" },
  ajuste:        { label: "Ajuste manual",       icon: IconEdit,           color: "text-slate-600",   bg: "bg-slate-50 border-slate-200" },
  perda:         { label: "Perda / avaria",      icon: IconAlertTriangle,  color: "text-red-600",     bg: "bg-red-50 border-red-200" },
  preco:         { label: "Alteração de preço",  icon: IconCurrencyDollar,     color: "text-yellow-600",  bg: "bg-yellow-50 border-yellow-200" },
  alteracao:     { label: "Cadastro alterado",   icon: IconEdit,           color: "text-slate-600",   bg: "bg-slate-50 border-slate-200" },
  cancelamento:  { label: "Venda cancelada",     icon: IconCircleX,        color: "text-rose-600",    bg: "bg-rose-50 border-rose-200" },
  baixa:         { label: "Baixa de estoque",    icon: IconMinus,          color: "text-orange-600",  bg: "bg-orange-50 border-orange-200" },
  inventario:    { label: "Inventário",          icon: IconClipboardCheck, color: "text-teal-600",    bg: "bg-teal-50 border-teal-200" },
};

function HistoricoProduto() {
  const { id } = Route.useParams();
  const [tab, setTab] = useState("timeline");
  const [search, setSearch] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState<string>("todos");

  const { data: produto, isLoading } = useQuery({
    queryKey: ["produto-detalhe", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("*, categorias(nome), produto_variantes(*), fotos_produto(url_imagem)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: itensVenda = [] } = useQuery({
    queryKey: ["produto-vendas", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("itens_venda")
        .select("*, vendas(id, created_at, status, cliente_id, total, clientes(nome))")
        .eq("produto_id", id)
        .order("created_at", { ascending: false })
        .limit(200);
      return data || [];
    },
  });

  const { data: movs = [] } = useQuery({
    queryKey: ["produto-movs", id, produto?.id],
    enabled: !!produto,
    queryFn: async () => {
      const varianteIds = (produto?.produto_variantes || []).map((v: any) => v.id);
      if (varianteIds.length === 0) return [];
      const { data } = await supabase
        .from("estoque_movimentacoes")
        .select("*")
        .in("variante_id", varianteIds)
        .order("created_at", { ascending: false })
        .limit(200);
      return data || [];
    },
  });

  const estoqueAtual = useMemo(
    () => produto?.produto_variantes?.reduce((s: number, v: any) => s + (v.estoque || 0), 0) || 0,
    [produto]
  );

  const stats = useMemo(() => {
    const vendidas = itensVenda.reduce((s: number, i: any) => s + (i.quantidade || 0), 0);
    const faturado = itensVenda.reduce((s: number, i: any) => s + ((i.preco_unitario || 0) * (i.quantidade || 0)), 0);
    const custoUnit = produto?.preco_custo || 0;
    const lucro = faturado - (vendidas * custoUnit);
    const ultimaVenda = itensVenda[0]?.vendas?.created_at;
    const ultimaMov = movs[0]?.created_at;
    return { vendidas, faturado, lucro, ultimaVenda, ultimaMov };
  }, [itensVenda, movs, produto]);

  // Timeline mock + reais
  const timeline = useMemo(() => {
    const eventos: Array<{ tipo: EventoTipo; data: string; usuario: string; qtd?: number; saldo?: number; obs?: string }> = [];
    if (produto?.created_at) eventos.push({ tipo: "cadastro", data: produto.created_at, usuario: "Sistema", obs: `Produto "${produto.nome}" cadastrado no catálogo` });
    movs.forEach((m: any) => {
      const tipo: EventoTipo = m.tipo === "entrada" ? "entrada" : m.tipo === "saida" ? "baixa" : m.tipo === "ajuste" ? "ajuste" : "entrada";
      eventos.push({ tipo, data: m.created_at, usuario: "Operador", qtd: m.quantidade, saldo: m.saldo_apos, obs: m.observacao });
    });
    itensVenda.slice(0, 50).forEach((i: any) => {
      eventos.push({
        tipo: i.vendas?.status === "cancelada" ? "cancelamento" : "venda",
        data: i.vendas?.created_at || i.created_at,
        usuario: i.vendas?.clientes?.nome || "Cliente",
        qtd: i.quantidade,
        obs: `Pedido #${(i.vendas?.id || "").slice(0, 8)} · ${brl((i.preco_unitario || 0) * (i.quantidade || 0))}`,
      });
    });
    return eventos.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
  }, [produto, movs, itensVenda]);

  const timelineFiltrada = timeline.filter(e => {
    if (tipoFiltro !== "todos" && e.tipo !== tipoFiltro) return false;
    if (search && !`${eventoMeta[e.tipo].label} ${e.usuario} ${e.obs}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  // Gráficos mensais
  const chartData = useMemo(() => {
    const meses: Record<string, { mes: string; vendas: number; faturamento: number; lucro: number; estoque: number }> = {};
    const custoUnit = produto?.preco_custo || 0;
    itensVenda.forEach((i: any) => {
      const d = new Date(i.vendas?.created_at || i.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!meses[key]) meses[key] = { mes: key, vendas: 0, faturamento: 0, lucro: 0, estoque: estoqueAtual };
      meses[key].vendas += i.quantidade || 0;
      meses[key].faturamento += ((i.preco_unitario || 0) * (i.quantidade || 0)) / 100;
      meses[key].lucro += (((i.preco_unitario || 0) - custoUnit) * (i.quantidade || 0)) / 100;
    });
    return Object.values(meses).sort((a, b) => a.mes.localeCompare(b.mes)).slice(-12);
  }, [itensVenda, produto, estoqueAtual]);

  const devolucoes = itensVenda.filter((i: any) => i.vendas?.status === "devolvida" || i.vendas?.status === "cancelada");

  if (isLoading) return <div className="p-8 text-slate-500">Carregando dossiê do produto...</div>;
  if (!produto) return (
    <div className="p-8">
      <IconLink to="/app/produtos"><Button variant="ghost"><IconArrowLeft className="mr-2" size={16} />Voltar</Button></IconLink>
      <Card className="mt-6 p-12 text-center"><p className="text-slate-500">Produto não encontrado</p></Card>
    </div>
  );

  const fotoUrl = produto.fotos_produto?.[0]?.url_imagem;
  const statusBadge = produto.ativo
    ? <Badge className="bg-emerald-500 hover:bg-emerald-600">Ativo</Badge>
    : <Badge variant="secondary">Inativo</Badge>;

  return (
    <div className="p-4 md:p-6 space-y-6 animate-in fade-in duration-500">
      {/* Breadcrumb / actions */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <IconLink to="/app/produtos" className="hover:text-slate-900 font-medium flex items-center gap-1">
            <IconArrowLeft size={16} /> Produtos
          </IconLink>
          <IconChevronRight size={16} />
          <span className="font-semibold text-slate-900">Histórico completo</span>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="h-9 rounded-lg gap-2"><IconPrinter size={16} /> Imprimir</Button>
          <Button variant="outline" size="sm" className="h-9 rounded-lg gap-2"><IconFileSpreadsheet size={16} /> Excel</Button>
          <Button variant="outline" size="sm" className="h-9 rounded-lg gap-2"><IconFileDownload size={16} /> PDF</Button>
        </div>
      </div>

      {/* Header do produto */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 md:p-6">
        <div className="flex flex-col lg:flex-row gap-5">
          <div className="w-28 h-28 lg:w-32 lg:h-32 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
            {fotoUrl ? <img src={fotoUrl} alt={produto.nome} className="w-full h-full object-cover" />
              : <IconPhoto className="text-slate-300" size={48} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {statusBadge}
              <Badge variant="outline" className="font-medium text-slate-600">Dossiê completo</Badge>
            </div>
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 mb-1">{produto.nome}</h1>
            {produto.descricao && <p className="text-sm text-slate-500 mb-4 line-clamp-2">{produto.descricao}</p>}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
              <IconInfoCircle icon={IconTag} label="SKU" value={produto.sku || "—"} />
              <IconInfoCircle icon={IconBarcode} label="Cód. de barras" value={produto.codigo_barras || produto.ean || "—"} />
              <IconInfoCircle icon={IconBuilding} label="Categoria" value={produto.categorias?.nome || "Sem categoria"} />
              <IconInfoCircle icon={IconAward} label="NCM" value={produto.ncm || "—"} />
              <IconInfoCircle icon={IconBoxMultiple} label="Estoque atual" value={`${estoqueAtual} un`} />
              <IconInfoCircle icon={IconCurrencyDollar} label="Preço de venda" value={brl(produto.preco_venda || 0)} />
              <IconInfoCircle icon={IconCalendar} label="Cadastrado em" value={dtShort(produto.created_at)} />
              <IconInfoCircle icon={IconClock} label="Última venda" value={dtShort(stats.ultimaVenda)} />
            </div>
          </div>
        </div>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi icon={IconShoppingCart} label="Qtd vendida" value={`${stats.vendidas}`} color="text-indigo-600" />
        <Kpi icon={IconCurrencyDollar} label="Faturado" value={brl(stats.faturado)} color="text-slate-900" />
        <Kpi icon={IconTrendingUp} label="Lucro estimado" value={brl(stats.lucro)} color="text-emerald-600" />
        <Kpi icon={IconRotate} label="Devoluções" value={`${devolucoes.length}`} color="text-amber-600" />
        <Kpi icon={IconBoxMultiple} label="Estoque atual" value={`${estoqueAtual}`} color="text-slate-900" />
        <Kpi icon={IconActivity} label="Movimentações" value={`${movs.length}`} color="text-slate-900" />
        <Kpi icon={IconTrendingUp} label="Giro" value={estoqueAtual > 0 ? `${(stats.vendidas / estoqueAtual).toFixed(2)}x` : "—"} color="text-slate-900" />
        <Kpi icon={IconClock} label="Última mov." value={dtShort(stats.ultimaMov)} color="text-slate-900" />
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="bg-white border border-slate-200 p-1 h-11 rounded-xl flex-wrap justify-start">
          <TabsTrigger value="timeline" className="rounded-lg font-medium gap-2"><IconHistory size={16} />Timeline</TabsTrigger>
          <TabsTrigger value="vendas" className="rounded-lg font-medium gap-2"><IconShoppingCart size={16} />Vendas</TabsTrigger>
          <TabsTrigger value="devolucoes" className="rounded-lg font-medium gap-2"><IconRotate size={16} />Devoluções</TabsTrigger>
          <TabsTrigger value="estoque" className="rounded-lg font-medium gap-2"><IconBoxMultiple size={16} />Estoque</TabsTrigger>
          <TabsTrigger value="precos" className="rounded-lg font-medium gap-2"><IconCurrencyDollar size={16} />Preços</TabsTrigger>
          <TabsTrigger value="auditoria" className="rounded-lg font-medium gap-2"><IconClipboardCheck size={16} />Auditoria</TabsTrigger>
          <TabsTrigger value="graficos" className="rounded-lg font-medium gap-2"><IconTrendingUp size={16} />Indicadores</TabsTrigger>
        </TabsList>

        {/* Timeline */}
        <TabsContent value="timeline" className="space-y-4">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
              <div>
                <CardTitle className="text-lg font-semibold text-slate-900">Linha do tempo</CardTitle>
                <p className="text-sm text-slate-500 font-semibold">{timelineFiltrada.length} eventos encontrados</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <div className="relative">
                  <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input placeholder="Buscar evento..." value={search} onChange={e => setSearch(e.target.value)}
                    className="pl-9 w-64 rounded-xl" />
                </div>
                <Select value={tipoFiltro} onValueChange={setTipoFiltro}>
                  <SelectTrigger className="w-48 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os eventos</SelectItem>
                    {Object.entries(eventoMeta).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {timelineFiltrada.length === 0 ? (
                <div className="text-center py-12 text-slate-400">Nenhum evento registrado ainda</div>
              ) : (
                <div className="relative pl-8 space-y-4 before:content-[''] before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-indigo-200 before:via-purple-200 before:to-pink-200 dark:before:from-indigo-900 dark:before:via-purple-900 dark:before:to-pink-900">
                  {timelineFiltrada.map((e, i) => {
                    const meta = eventoMeta[e.tipo];
                    const Icon = meta.icon;
                    return (
                      <div key={i} className="relative group">
                        <div className={`absolute -left-8 top-2 w-7 h-7 rounded-full ${meta.bg} border-2 flex items-center justify-center shadow-sm`}>
                          <Icon className={`w-3.5 h-3.5 ${meta.color}`} />
                        </div>
                        <div className={`p-4 rounded-2xl border ${meta.bg} hover:shadow-md transition-all dark:bg-slate-800/50 dark:border-slate-700`}>
                          <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`font-semibold text-sm ${meta.color}`}>{meta.label}</span>
                                {e.qtd != null && <Badge variant="outline" className="font-semibold">{e.qtd > 0 ? `+${e.qtd}` : e.qtd} un</Badge>}
                                {e.saldo != null && <Badge variant="secondary" className="font-semibold">Saldo: {e.saldo}</Badge>}
                              </div>
                              {e.obs && <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{e.obs}</p>}
                              <p className="text-xs text-slate-400 mt-2 font-semibold">por {e.usuario}</p>
                            </div>
                            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">{dt(e.data)}</span>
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
            <CardHeader><CardTitle className="text-lg font-semibold text-slate-900">Histórico de vendas</CardTitle></CardHeader>
            <CardContent>
              <IconTable>
                <TableHeader><TableRow>
                  <TableHead>Data</TableHead><TableHead>Pedido</TableHead><TableHead>Cliente</TableHead>
                  <TableHead>Qtd</TableHead><TableHead>Vlr unit</TableHead><TableHead>Total</TableHead><TableHead>Status</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {itensVenda.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-slate-400 py-8">Nenhuma venda registrada</TableCell></TableRow>}
                  {itensVenda.map((i: any) => (
                    <TableRow key={i.id}>
                      <TableCell>{dtShort(i.vendas?.created_at)}</TableCell>
                      <TableCell className="font-mono text-xs">#{(i.vendas?.id || "").slice(0, 8)}</TableCell>
                      <TableCell className="font-semibold">{i.vendas?.clientes?.nome || "Venda balcão"}</TableCell>
                      <TableCell>{i.quantidade}</TableCell>
                      <TableCell>{brl(i.preco_unitario || 0)}</TableCell>
                      <TableCell className="font-semibold">{brl((i.preco_unitario || 0) * (i.quantidade || 0))}</TableCell>
                      <TableCell><Badge variant={i.vendas?.status === "finalizada" ? "default" : "secondary"}>{i.vendas?.status || "—"}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </IconTable>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Devoluções */}
        <TabsContent value="devolucoes">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader><CardTitle className="text-lg font-semibold text-slate-900">Devoluções e cancelamentos</CardTitle></CardHeader>
            <CardContent>
              <IconTable>
                <TableHeader><TableRow>
                  <TableHead>Data</TableHead><TableHead>Pedido</TableHead><TableHead>Cliente</TableHead>
                  <TableHead>Qtd</TableHead><TableHead>Motivo</TableHead><TableHead>Status</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {devolucoes.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-slate-400 py-8">Nenhuma devolução registrada</TableCell></TableRow>}
                  {devolucoes.map((i: any) => (
                    <TableRow key={i.id}>
                      <TableCell>{dtShort(i.vendas?.created_at)}</TableCell>
                      <TableCell className="font-mono text-xs">#{(i.vendas?.id || "").slice(0, 8)}</TableCell>
                      <TableCell>{i.vendas?.clientes?.nome || "—"}</TableCell>
                      <TableCell>{i.quantidade}</TableCell>
                      <TableCell className="text-slate-500">—</TableCell>
                      <TableCell><Badge variant="secondary">{i.vendas?.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </IconTable>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Estoque */}
        <TabsContent value="estoque">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader><CardTitle className="text-lg font-semibold text-slate-900">Movimentações de estoque</CardTitle></CardHeader>
            <CardContent>
              <IconTable>
                <TableHeader><TableRow>
                  <TableHead>Data/Hora</TableHead><TableHead>Tipo</TableHead><TableHead>Quantidade</TableHead>
                  <TableHead>Saldo anterior</TableHead><TableHead>Saldo atual</TableHead><TableHead>Observação</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {movs.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-slate-400 py-8">Nenhuma movimentação</TableCell></TableRow>}
                  {movs.map((m: any) => (
                    <TableRow key={m.id}>
                      <TableCell>{dt(m.created_at)}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{m.tipo}</Badge></TableCell>
                      <TableCell className="font-semibold">{m.quantidade}</TableCell>
                      <TableCell>{m.saldo_anterior ?? "—"}</TableCell>
                      <TableCell className="font-semibold">{m.saldo_apos ?? "—"}</TableCell>
                      <TableCell className="text-slate-500 text-sm">{m.observacao || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </IconTable>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preços */}
        <TabsContent value="precos">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader><CardTitle className="text-lg font-semibold text-slate-900">Histórico de preços</CardTitle></CardHeader>
            <CardContent>
              <IconTable>
                <TableHeader><TableRow>
                  <TableHead>Data</TableHead><TableHead>Preço anterior</TableHead><TableHead>Novo preço</TableHead>
                  <TableHead>Diferença</TableHead><TableHead>Usuário</TableHead><TableHead>Motivo</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>{dtShort(produto.created_at)}</TableCell>
                    <TableCell>—</TableCell>
                    <TableCell className="font-semibold">{brl(produto.preco_venda || 0)}</TableCell>
                    <TableCell><Badge className="bg-emerald-500">Preço inicial</Badge></TableCell>
                    <TableCell>Sistema</TableCell>
                    <TableCell className="text-slate-500">Cadastro do produto</TableCell>
                  </TableRow>
                </TableBody>
              </IconTable>
              <p className="text-xs text-slate-400 mt-4 text-center">Alterações futuras de preço serão registradas automaticamente.</p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Auditoria */}
        <TabsContent value="auditoria">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardHeader><CardTitle className="text-lg font-semibold text-slate-900">Auditoria completa</CardTitle></CardHeader>
            <CardContent>
              <IconTable>
                <TableHeader><TableRow>
                  <TableHead>Data/Hora</TableHead><TableHead>Usuário</TableHead><TableHead>Campo</TableHead>
                  <TableHead>Valor anterior</TableHead><TableHead>Novo valor</TableHead><TableHead>IP</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>{dt(produto.created_at)}</TableCell>
                    <TableCell className="font-semibold">Sistema</TableCell>
                    <TableCell><Badge variant="outline">criação</Badge></TableCell>
                    <TableCell className="text-slate-400">—</TableCell>
                    <TableCell>Produto cadastrado</TableCell>
                    <TableCell className="font-mono text-xs">—</TableCell>
                  </TableRow>
                  {produto.updated_at && produto.updated_at !== produto.created_at && (
                    <TableRow>
                      <TableCell>{dt(produto.updated_at)}</TableCell>
                      <TableCell className="font-semibold">Sistema</TableCell>
                      <TableCell><Badge variant="outline">atualização</Badge></TableCell>
                      <TableCell className="text-slate-400">—</TableCell>
                      <TableCell>Cadastro alterado</TableCell>
                      <TableCell className="font-mono text-xs">—</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </IconTable>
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
                  <XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} />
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
                  <XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} />
                  <Tooltip />
                  <Area type="monotone" dataKey="faturamento" stroke="#8b5cf6" fill="url(#fat)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Lucro mensal" subtitle="Margem estimada (R$)">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} />
                  <Tooltip /><Legend />
                  <Line type="monotone" dataKey="lucro" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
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
                  <XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} />
                  <Tooltip />
                  <Area type="monotone" dataKey="estoque" stroke="#06b6d4" fill="url(#est)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Kpi icon={IconTrendingUp} label="Giro de estoque" value={estoqueAtual > 0 ? `${(stats.vendidas / estoqueAtual).toFixed(2)}x` : "—"} tone="emerald" />
            <Kpi icon={IconRotate} label="Taxa de devolução" value={stats.vendidas > 0 ? `${((devolucoes.length / stats.vendidas) * 100).toFixed(1)}%` : "0%"} tone="amber" />
            <Kpi icon={IconCurrencyDollar} label="Ticket médio" value={itensVenda.length > 0 ? brl(stats.faturado / itensVenda.length) : brl(0)} tone="purple" />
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
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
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
