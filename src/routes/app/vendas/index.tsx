/**
 * VENDY360-DOC — Histórico de Vendas
 * Arquivo: src/routes/app/vendas/index.tsx
 *
 * Listagem de vendas com filtros (status, pagamento, vendedor), KPIs, drawer de detalhes e cancelamento via RPC.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ListPager } from "@/components/ui/list-pager";
import { toast } from "sonner";
import { ensureFiscalCancelacaoPermitida } from "@/lib/fiscal-cancel-check";
import {
  IconDownload,
  IconLoader2,
  IconSearch,
  IconX,
  IconReceipt,
  IconBan,
  IconQrcode,
  IconCreditCard,
  IconCash,
  IconHanger,
  IconPrinter,
  IconBrandWhatsapp,
} from "@tabler/icons-react";

import { supabase } from "@/integrations/supabase/client";
import { reportError } from "@/lib/report-error";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Receipt as ReceiptDialog } from "@/components/app/pos/Receipt";
import { NfceBadge } from "@/components/fiscal/NfceBadge";

export const Route = createFileRoute("/app/vendas/")({
  component: HistoricoVendas,
});

const PAGE_SIZE = 50;
const BRAND = "#1A56DB";
const LIGHT = "#EEF3FF";
const DARK = "#1A44B4";

type VendaRow = {
  id: string;
  created_at: string;
  status: string;
  subtotal: number;
  desconto: number;
  total: number;
  cliente_id: string | null;
  vendedor_id: string;
  observacao?: string | null;
  clientes: { nome: string | null; documento?: string | null; whatsapp?: string | null } | null;
  funcionarios: { nome: string | null } | null;
  pagamentos_venda: {
    forma_pagamento: string;
    valor: number;
    parcelas?: number | null;
    maquininha_nome?: string | null;
    valor_recebido?: number | null;
    troco?: number | null;
    status?: string | null;
  }[];
  itens_venda: {
    quantidade: number;
    preco_unitario: number;
    desconto?: number | null;
    total: number;
    produtos: { nome: string | null; sku?: string | null } | null;
    produto_variantes: { cor: string | null; tamanho: string | null } | null;
  }[];
};

type VendedorOption = {
  id: string;
  nome: string;
};

function fmtBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function initials(name?: string | null) {
  if (!name) return "??";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "??";
}

function pagamentoLabel(p?: string) {
  if (!p) return "—";
  if (p.toLowerCase().startsWith("cred")) return "Crédito";
  if (p.toLowerCase().startsWith("deb")) return "Débito";
  if (p.toLowerCase() === "pix") return "PIX";
  if (p.toLowerCase().startsWith("dinhe")) return "Dinheiro";
  return p;
}

function PagIcon({ forma }: { forma: string }) {
  const f = forma.toLowerCase();
  if (f === "pix") return <IconQrcode size={12} />;
  if (f.startsWith("cred") || f.startsWith("deb")) return <IconCreditCard size={12} />;
  if (f.startsWith("dinhe")) return <IconCash size={12} />;
  return <IconCash size={12} />;
}

function statusBadgeClass(s: string) {
  if (s === "cancelada") return "bg-red-50 text-red-600";
  if (s === "pendente") return "bg-yellow-50 text-yellow-700";
  return "bg-green-50 text-green-700";
}

function statusLabel(s: string) {
  if (s === "cancelada") return "Cancelada";
  if (s === "pendente") return "Parcial";
  return "Concluída";
}

function HistoricoVendas() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();

  useEffect(() => {
    if (!tenantId) return;

    const atualizarHistorico = () => {
      qc.invalidateQueries({ queryKey: ["historico-vendas"] });
      qc.invalidateQueries({ queryKey: ["vendas"] });
      qc.invalidateQueries({ queryKey: ["caixa_vendas_sessao"] });
      qc.refetchQueries({ type: "active", queryKey: ["historico-vendas"] });
    };

    const channel = supabase.channel(`historico-vendas-live-${tenantId}`);

    (["vendas", "itens_venda", "pagamentos_venda"] as const).forEach((table) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table, filter: `tenant_id=eq.${tenantId}` },
        atualizarHistorico,
      );
    });

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc, tenantId]);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [pagFilter, setPagFilter] = useState<string>("todas");
  const [vendFilter, setVendFilter] = useState<string>("todas");
  const [page, setPage] = useState(0);

  // Reset página ao mudar qualquer filtro
  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, statusFilter, pagFilter, vendFilter]);

  const [selected, setSelected] = useState<VendaRow | null>(null);
  const [cancelTarget, setCancelTarget] = useState<VendaRow | null>(null);
  const [cancelando, setCancelando] = useState(false);

  // Se tem busca, resolve os cliente_ids no banco antes (ilike server-side)
  const clienteIdsQuery = useQuery({
    queryKey: ["historico-vendas-clientes-busca", tenantId, debouncedSearch],
    enabled: !!tenantId && debouncedSearch.trim().length > 0,
    queryFn: async () => {
      const termo = debouncedSearch.trim().replace(/[,()]/g, " ");
      const { data, error } = await supabase
        .from("clientes")
        .select("id")
        .eq("tenant_id", tenantId!)
        .ilike("nome", `%${termo}%`)
        .limit(200);
      if (error) throw error;
      return (data ?? []).map((c) => c.id);
    },
    staleTime: 30_000,
  });

  const buscaAtiva = debouncedSearch.trim().length > 0;
  const clienteIdsBusca = clienteIdsQuery.data ?? [];

  const vendasQuery = useQuery({
    queryKey: [
      "historico-vendas",
      tenantId,
      statusFilter,
      pagFilter,
      vendFilter,
      page,
      buscaAtiva,
      buscaAtiva ? clienteIdsBusca.join(",") : "",
    ],
    enabled:
      !!tenantId &&
      // Se tem busca, só roda quando tiver a lista de cliente_ids resolvida
      (!buscaAtiva || !clienteIdsQuery.isLoading),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      // Busca ativa sem nenhum cliente encontrado → 0 resultados
      if (buscaAtiva && clienteIdsBusca.length === 0) {
        return { rows: [] as VendaRow[], count: 0 };
      }

      let q = supabase
        .from("vendas")
        .select(
          `id, created_at, status, subtotal, desconto, total, cliente_id, vendedor_id, observacao,
           clientes(nome, documento, whatsapp),
           pagamentos_venda(forma_pagamento, valor, parcelas, maquininha_nome, valor_recebido, troco, status),
           itens_venda(quantidade, preco_unitario, desconto, total,
             produtos(nome, sku),
             produto_variantes(cor, tamanho)
           )`,
          { count: "exact" },
        )
        .eq("tenant_id", tenantId!)
        .order("created_at", { ascending: false });

      if (statusFilter !== "todos") {
        const map: Record<string, string> = {
          concluido: "finalizada",
          cancelado: "cancelada",
          parcial: "pendente",
        };
        q = q.eq("status", map[statusFilter]);
      }
      if (vendFilter !== "todas") q = q.eq("vendedor_id", vendFilter);
      if (pagFilter !== "todas") {
        const map: Record<string, string> = {
          pix: "pix",
          credito: "credito",
          debito: "debito",
          dinheiro: "dinheiro",
        };
        // Filtro server-side via join com pagamentos_venda
        q = q.filter("pagamentos_venda.forma_pagamento", "ilike", `${map[pagFilter]}%`);
      }
      if (buscaAtiva) {
        q = q.in("cliente_id", clienteIdsBusca);
      }

      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, error, count } = await q.range(from, to);
      if (error) throw error;

      let rows = (data ?? []) as unknown as VendaRow[];

      const vendedorIds = Array.from(new Set(rows.map((r) => r.vendedor_id).filter(Boolean)));

      if (vendedorIds.length > 0) {
        const { data: membros, error: membrosError } = await supabase
          .from("tenant_members")
          .select("user_id, nome")
          .eq("tenant_id", tenantId!)
          .in("user_id", vendedorIds);

        if (membrosError) throw membrosError;

        const nomesPorUsuario = new Map(
          (membros ?? []).map((m: any) => [m.user_id, m.nome ?? "Usuário"]),
        );

        rows = rows.map((r) => ({
          ...r,
          funcionarios: { nome: nomesPorUsuario.get(r.vendedor_id) ?? "Usuário" },
        }));
      }

      return { rows, count: count ?? 0 };
    },
    staleTime: 0,
    refetchInterval: 3000,
    refetchOnWindowFocus: true,
  });

  const vendedorasQuery = useQuery({
    queryKey: ["historico-vendedoras", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tenant_members")
        .select("user_id, nome")
        .eq("tenant_id", tenantId!)
        .in("role", ["vendedor", "gerente", "admin", "caixa"])
        .eq("ativo", true)
        .order("nome");
      if (error) throw error;
      return (data ?? []).map((v: any): VendedorOption => ({
        id: v.user_id,
        nome: v.nome ?? "Usuário",
      }));
    },
  });

  const rowsRaw = vendasQuery.data?.rows ?? [];
  const total = vendasQuery.data?.count ?? 0;

  // Busca já foi aplicada no banco; usar rowsRaw diretamente.
  const filtered = rowsRaw;

  const resumo = useMemo(() => {
    const ativos = filtered.filter((r) => r.status !== "cancelada");
    const totalCents = ativos.reduce((a, r) => a + (r.total || 0), 0);
    const count = ativos.length;
    const ticket = count ? Math.round(totalCents / count) : 0;
    const cancel = filtered.filter((r) => r.status === "cancelada").length;
    return { totalCents, count, ticket, cancel };
  }, [filtered]);

  const hoje = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
  });

  function limpar() {
    setSearch("");
    setStatusFilter("todos");
    setPagFilter("todas");
    setVendFilter("todas");
    setPage(0);
  }

  async function exportarCSV() {
    const header = ["ID", "Data", "Cliente", "Vendedora", "Total", "Status"];
    const lines = filtered.map((r) =>
      [
        r.id.slice(0, 8),
        new Date(r.created_at).toLocaleString("pt-BR"),
        r.clientes?.nome ?? "",
        r.funcionarios?.nome ?? "",
        (r.total / 100).toFixed(2),
        r.status,
      ].join(";"),
    );
    const csv = [header.join(";"), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vendas-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function confirmarCancelamento() {
    if (!cancelTarget || !tenantId) return;
    setCancelando(true);
    try {
      await ensureFiscalCancelacaoPermitida(cancelTarget.id);
      const { error } = await supabase.rpc("cancelar_venda_completo", {
        p_venda_id: cancelTarget.id,
        p_tenant_id: tenantId,
      });
      if (error) throw error;

      toast.success("Venda cancelada com sucesso");
      setCancelTarget(null);
      setSelected((s) => (s?.id === cancelTarget.id ? { ...s, status: "cancelada" } : s));

      [
        "dashboard",
        "vendas",
        "historico-vendas",
        "estoque",
        "estoque-classificacao",
        "financeiro",
        "fin-receita",
        "fin-despesas",
        "fin-ticket",
        "caixa",
        "caixa_vendas_sessao",
        "caixa_movimentacoes",
        "caixa_sessao",
        "metas",
        "goal-progress",
        "clientes",
        "cliente-profile",
        "cliente-vendas",
        "crm-funil-clientes",
        "comissoes",
        "fidelidade",
        "cupons",
        "kpi-card",
        "sales-chart",
        "vendas-dre",
        "itens-venda-dre",
      ].forEach((key) => qc.invalidateQueries({ queryKey: [key] }));
    } catch (e: any) {
      void reportError("vendas.cancelar_venda_completo", e, {
        tenant_id: tenantId,
        venda_id: cancelTarget?.id,
      });
      toast.error(e?.message || "Erro ao cancelar venda");
    } finally {
      setCancelando(false);
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* HEADER */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Histórico de Vendas</h1>
          <p className="text-slate-500 font-bold text-sm">
            {hoje} · {total} vendas
          </p>
        </div>
        <Button
          variant="outline"
          onClick={exportarCSV}
          className="rounded-xl gap-2 h-11 font-semibold"
        >
          <IconDownload size={16} /> Exportar
        </Button>
      </div>

      {/* FILTROS */}
      <div className="flex gap-3 flex-wrap items-end">
        <FilterField label="Status">
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v);
              setPage(0);
            }}
          >
            <SelectTrigger className="min-w-[160px] rounded-xl h-11 bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os status</SelectItem>
              <SelectItem value="concluido">Concluída</SelectItem>
              <SelectItem value="cancelado">Cancelada</SelectItem>
              <SelectItem value="parcial">Parcial</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label="Forma de pagamento">
          <Select
            value={pagFilter}
            onValueChange={(v) => {
              setPagFilter(v);
              setPage(0);
            }}
          >
            <SelectTrigger className="min-w-[160px] rounded-xl h-11 bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as formas</SelectItem>
              <SelectItem value="pix">PIX</SelectItem>
              <SelectItem value="credito">Crédito</SelectItem>
              <SelectItem value="debito">Débito</SelectItem>
              <SelectItem value="dinheiro">Dinheiro</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label="Vendedora">
          <Select
            value={vendFilter}
            onValueChange={(v) => {
              setVendFilter(v);
              setPage(0);
            }}
          >
            <SelectTrigger className="min-w-[160px] rounded-xl h-11 bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as vendedoras</SelectItem>
              {(vendedorasQuery.data ?? []).map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label="Buscar" className="flex-1 min-w-[200px]">
          <div className="relative">
            <IconSearch
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cliente, vendedora ou peça"
              className="pl-9 rounded-xl h-11 bg-white"
            />
          </div>
        </FilterField>

        <Button variant="outline" onClick={limpar} className="rounded-xl gap-2 h-11 font-semibold">
          <IconX size={14} /> Limpar
        </Button>
      </div>

      {/* RESUMO */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <ResumoCard
          label="Total filtrado"
          value={fmtBRL(resumo.totalCents)}
          color="text-emerald-600"
        />
        <ResumoCard label="Vendas" value={String(resumo.count)} color="text-slate-900" />
        <ResumoCard label="Ticket médio" value={fmtBRL(resumo.ticket)} color="text-blue-600" />
        <ResumoCard label="Cancelamentos" value={String(resumo.cancel)} color="text-red-500" />
      </div>

      {/* TABELA */}
      <div className="bg-white rounded-[32px] border-none shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ tableLayout: "fixed" }}>
            <colgroup>
              <col style={{ width: 175 }} />
              <col style={{ width: 160 }} />
              <col style={{ width: 90 }} />
              <col style={{ width: 115 }} />
              <col style={{ width: 90 }} />
              <col style={{ width: 75 }} />
              <col style={{ width: 85 }} />
              <col style={{ width: 70 }} />
            </colgroup>
            <thead className="bg-muted text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                {[
                  "Cliente",
                  "Peças",
                  "Valor",
                  "Pagamento",
                  "Vendedora",
                  "Horário",
                  "Status",
                  "Ações",
                ].map((h) => (
                  <th
                    key={h}
                    className="text-left px-3 py-2 font-medium"
                    style={{ borderBottomWidth: "0.5px" }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vendasQuery.error && (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-red-500 text-sm">
                    Erro ao carregar dados. Tente recarregar a página.
                  </td>
                </tr>
              )}
              {vendasQuery.isLoading && !vendasQuery.error && (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-muted-foreground text-sm">
                    Carregando...
                  </td>
                </tr>
              )}
              {!vendasQuery.isLoading && filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-muted-foreground text-sm">
                    Nenhuma venda encontrada
                  </td>
                </tr>
              )}
              {filtered.map((r) => {
                const pag = r.pagamentos_venda?.[0];
                const itens = r.itens_venda ?? [];
                const desc = r.subtotal > 0 ? Math.round((r.desconto / r.subtotal) * 100) : 0;
                return (
                  <tr
                    key={r.id}
                    className="hover:bg-muted cursor-pointer"
                    style={{ borderBottomWidth: "0.5px", borderColor: "hsl(var(--border))" }}
                    onClick={() => setSelected(r)}
                  >
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-medium shrink-0"
                          style={{ background: LIGHT, color: DARK }}
                        >
                          {initials(r.clientes?.nome)}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">
                            {r.clientes?.nome ?? "Cliente final"}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            #{r.id.slice(0, 8)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="space-y-1">
                        {itens.slice(0, 2).map((i, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="bg-background rounded text-[10px] px-1 shrink-0"
                              style={{
                                borderWidth: "0.5px",
                                borderStyle: "solid",
                                borderColor: "hsl(var(--border))",
                              }}
                            >
                              {i.quantidade}x
                            </span>
                            <span className="text-xs text-muted-foreground truncate">
                              {i.produtos?.nome ?? "Item"}
                            </span>
                          </div>
                        ))}
                        {itens.length > 2 && (
                          <div className="text-[11px] text-muted-foreground">
                            +{itens.length - 2}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium">{fmtBRL(r.total)}</div>
                      {r.desconto > 0 && <div className="text-[11px] text-red-500">-{desc}%</div>}
                    </td>
                    <td className="px-3 py-2.5">
                      {pag ? (
                        <span
                          className="inline-flex items-center gap-1 bg-background rounded-full text-[11px] px-2 py-0.5"
                          style={{
                            borderWidth: "0.5px",
                            borderStyle: "solid",
                            borderColor: "hsl(var(--border))",
                          }}
                        >
                          <PagIcon forma={pag.forma_pagamento} />
                          {pagamentoLabel(pag.forma_pagamento)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs truncate">{r.funcionarios?.nome ?? "—"}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {new Date(r.created_at).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full text-[11px] font-medium px-2 py-1",
                            statusBadgeClass(r.status),
                          )}
                        >
                          {statusLabel(r.status)}
                        </span>
                        <NfceBadge vendaId={r.id} />
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          className="w-7 h-7 rounded flex items-center justify-center hover:bg-muted"
                          style={{
                            borderWidth: "0.5px",
                            borderStyle: "solid",
                            borderColor: "hsl(var(--border))",
                          }}
                          onClick={() => setSelected(r)}
                          aria-label="Ver detalhes"
                        >
                          <IconReceipt size={14} />
                        </button>
                        <button
                          className="w-7 h-7 rounded flex items-center justify-center text-red-500 hover:bg-red-50 disabled:opacity-30"
                          style={{
                            borderWidth: "0.5px",
                            borderStyle: "solid",
                            borderColor: "rgb(254 202 202)",
                          }}
                          onClick={() => setCancelTarget(r)}
                          disabled={r.status === "cancelada"}
                          aria-label="Cancelar venda"
                        >
                          <IconBan size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* PAGINAÇÃO */}
        <div className="px-6 py-4 border-t border-slate-100">
          <ListPager
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
            isFetching={vendasQuery.isFetching}
          />
        </div>
      </div>

      {/* DRAWER */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side="right" className="w-[380px] sm:max-w-[380px] p-0 overflow-y-auto">
          {selected && (
            <DetailDrawer venda={selected} onCancelClick={() => setCancelTarget(selected)} />
          )}
        </SheetContent>
      </Sheet>

      {/* MODAL CANCEL */}
      <Dialog open={!!cancelTarget} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar venda #{cancelTarget?.id.slice(0, 8)}</DialogTitle>
            <DialogDescription>
              Esta ação não pode ser desfeita. O estoque das peças será restaurado automaticamente.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Voltar
            </Button>
            <Button
              onClick={confirmarCancelamento}
              disabled={cancelando}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              {cancelando && <IconLoader2 size={16} className="mr-2 animate-spin" />}
              Confirmar cancelamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function FilterField({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

function ResumoCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-white rounded-2xl p-6 border-none shadow-sm">
      <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
        {label}
      </div>
      <div className={cn("text-2xl font-bold mt-2", color)}>{value}</div>
    </div>
  );
}

function DetailDrawer({ venda, onCancelClick }: { venda: VendaRow; onCancelClick: () => void }) {
  const pag = venda.pagamentos_venda?.[0];
  const dt = new Date(venda.created_at);
  const cancelada = venda.status === "cancelada";
  const [receiptOpen, setReceiptOpen] = useState(false);

  // Adapta o registro da venda para o formato esperado pelo Receipt do PDV
  const receiptVenda = useMemo(
    () => ({
      numero: venda.id.slice(0, 8),
      cart: (venda.itens_venda ?? []).map((i) => ({
        nome: i.produtos?.nome ?? "Item",
        sku: i.produtos?.sku ?? null,
        variante_nome:
          [i.produto_variantes?.tamanho, i.produto_variantes?.cor].filter(Boolean).join(" · ") ||
          null,
        quantidade: i.quantidade,
        preco_unitario: i.preco_unitario,
        desconto_centavos: Number(i.desconto ?? 0),
      })),
      pagamentos: venda.pagamentos_venda ?? [],
      vendedores: venda.funcionarios?.nome ? [{ nome: venda.funcionarios.nome }] : [],
      cliente: venda.clientes
        ? {
            nome: venda.clientes.nome,
            documento: venda.clientes.documento,
            whatsapp: venda.clientes.whatsapp,
          }
        : null,
      data: venda.created_at,
      observacao: venda.observacao ?? null,
      total: venda.total,
      subtotal: venda.subtotal,
      desconto: venda.desconto,
    }),
    [venda],
  );

  return (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b" style={{ borderBottomWidth: "0.5px" }}>
        <div className="text-xs text-muted-foreground">Venda</div>
        <div className="text-lg font-semibold" style={{ color: DARK }}>
          #{venda.id.slice(0, 8)}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <section>
          <SectionTitle>Informações gerais</SectionTitle>
          <KV label="Cliente" value={venda.clientes?.nome ?? "Cliente final"} />
          <KV label="Vendedora" value={venda.funcionarios?.nome ?? "—"} />
          <KV
            label="Horário"
            value={`${dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · ${dt.toLocaleDateString("pt-BR")}`}
          />
          <KV label="Forma de pagamento" value={pagamentoLabel(pag?.forma_pagamento)} />
          <div
            className="flex items-center justify-between py-2 text-sm"
            style={{
              borderBottomWidth: "0.5px",
              borderBottomStyle: "solid",
              borderColor: "hsl(var(--border))",
            }}
          >
            <span className="text-muted-foreground">Status</span>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center rounded-full text-[11px] font-medium px-2 py-1",
                  statusBadgeClass(venda.status),
                )}
              >
                {statusLabel(venda.status)}
              </span>
              <NfceBadge vendaId={venda.id} />
            </div>
          </div>
        </section>

        <section>
          <SectionTitle>Peças vendidas</SectionTitle>
          <div className="space-y-2">
            {venda.itens_venda?.map((i, idx) => (
              <div
                key={idx}
                className="bg-muted rounded-md p-3 flex gap-3 items-center"
                style={{
                  borderWidth: "0.5px",
                  borderStyle: "solid",
                  borderColor: "hsl(var(--border))",
                }}
              >
                <div
                  className="w-9 h-9 rounded-md flex items-center justify-center shrink-0"
                  style={{ background: LIGHT, color: BRAND }}
                >
                  <IconHanger size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{i.produtos?.nome ?? "Item"}</div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {[i.produto_variantes?.cor, i.produto_variantes?.tamanho, `Qtd ${i.quantidade}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <div className="text-sm font-medium shrink-0">{fmtBRL(i.total)}</div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <SectionTitle>Resumo financeiro</SectionTitle>
          <div className="flex justify-between py-2 text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{fmtBRL(venda.subtotal)}</span>
          </div>
          {venda.desconto > 0 && (
            <div className="flex justify-between py-2 text-sm text-red-500">
              <span>Desconto</span>
              <span>-{fmtBRL(venda.desconto)}</span>
            </div>
          )}
          <div
            className="flex justify-between py-2 text-base font-medium"
            style={{
              borderTopWidth: "0.5px",
              borderTopStyle: "solid",
              borderColor: "hsl(var(--border))",
            }}
          >
            <span>Total pago</span>
            <span>{fmtBRL(venda.total)}</span>
          </div>
        </section>
      </div>

      <div className="p-5 space-y-2 border-t" style={{ borderTopWidth: "0.5px" }}>
        <Button
          className="w-full gap-2"
          style={{ background: BRAND, color: "#fff" }}
          onClick={() => setReceiptOpen(true)}
        >
          <IconReceipt size={16} /> Ver comprovante
        </Button>
        <Button
          variant="outline"
          className="w-full gap-2 bg-green-500 hover:bg-green-600 text-white border-none"
          onClick={() => setReceiptOpen(true)}
        >
          <IconBrandWhatsapp size={16} /> Enviar por WhatsApp
        </Button>
        <Button
          variant="outline"
          className="w-full gap-2"
          style={{ borderWidth: "0.5px" }}
          onClick={() => setReceiptOpen(true)}
        >
          <IconPrinter size={16} /> Imprimir comprovante
        </Button>
        <ReceiptDialog open={receiptOpen} onOpenChange={setReceiptOpen} venda={receiptVenda} />
        {cancelada ? (
          <p className="text-xs text-muted-foreground text-center">Esta venda foi cancelada</p>
        ) : (
          <Button
            onClick={onCancelClick}
            className="w-full gap-2 bg-red-50 text-red-600 hover:bg-red-100"
            style={{ borderWidth: "0.5px", borderStyle: "solid", borderColor: "rgb(254 202 202)" }}
          >
            <IconBan size={16} /> Cancelar esta venda
          </Button>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] uppercase tracking-wide text-muted-foreground mb-2">{children}</h3>
  );
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="flex items-center justify-between py-2 text-sm"
      style={{
        borderBottomWidth: "0.5px",
        borderBottomStyle: "solid",
        borderColor: "hsl(var(--border))",
      }}
    >
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right truncate ml-3">{value}</span>
    </div>
  );
}
