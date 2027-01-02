/**
 * VENDY360 — Notas Fiscais (NFC-e)
 * Página com abas: Notas emitidas (listagem + drawer de histórico) e
 * Pendentes de emissão (vendas finalizadas sem nota autorizada/processando).
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { reportError } from "@/lib/report-error";
import { useTenant } from "@/hooks/use-tenant";
import { Card } from "@/components/ui/card";
import { StatStrip, V2Card, Pill } from "@/components/layout/v2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FiltroValorCampos } from "@/components/ui/filtro-valor";
import { dentroDaFaixa, faixaDeValor } from "@/lib/filtro-valor";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  IconFileInvoice,
  IconFileText,
  IconFileX,
  IconDownload,
  IconRefresh,
  IconSearch,
  IconX,
  IconCheck,
  IconClock,
  IconLoader2,
  IconSend,
  IconAlertTriangle,
  IconCircleCheck,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { downloadXml, withExportFeedback } from "@/lib/export-helpers";

function XmlButton({
  url,
  chave,
  size = "sm",
}: {
  url: string;
  chave?: string | null;
  size?: "sm";
}) {
  const [loading, setLoading] = useState(false);
  const filename = `nfce-${(chave || "sem-chave").slice(0, 44)}.xml`;
  return (
    <Button
      variant="outline"
      size={size}
      disabled={loading}
      onClick={(e) => {
        e.stopPropagation();
        withExportFeedback("Download do XML", () => downloadXml(url, filename), setLoading);
      }}
      className="rounded-[8px] font-semibold gap-1 border-black/[0.08]"
    >
      {loading ? (
        <IconLoader2 className="w-3.5 h-3.5 animate-spin" stroke={1.75} />
      ) : (
        <IconDownload className="w-3.5 h-3.5" stroke={1.75} />
      )}{" "}
      XML
    </Button>
  );
}

export const Route = createFileRoute("/app/fiscal/notas")({ component: NotasFiscaisPage });

// ============================================================================
// Utilitários
// ============================================================================

function brl(cents: number | null | undefined) {
  const v = Number(cents || 0) / 100;
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function tipoLabel(tipo: string | null | undefined) {
  switch (tipo) {
    case "nfce":
      return "NFC-e";
    case "nfe":
      return "NF-e";
    case "nfe_devolucao":
      return "NF-e devolução";
    case "nfe_complementar":
      return "NF-e complementar";
    default:
      return tipo || "—";
  }
}

const STATUS_STYLES: Record<string, { label: string; cls: string; icon: any }> = {
  autorizada: {
    label: "Autorizada",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: IconCheck,
  },
  processando: {
    label: "Processando",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
    icon: IconClock,
  },
  rejeitada: {
    label: "Rejeitada",
    cls: "bg-red-50 text-red-700 border-red-200",
    icon: IconX,
  },
  cancelada: {
    label: "Cancelada",
    cls: "bg-slate-100 text-slate-600 border-slate-200",
    icon: IconX,
  },
  denegada: {
    label: "Denegada",
    cls: "bg-slate-100 text-slate-600 border-slate-200",
    icon: IconX,
  },
};

// Card base do design system Vendy360
const CARD_CLS = "rounded-xl border border-[#E4E7EC] shadow-none bg-white";

// ============================================================================
// Componente principal
// ============================================================================

function NotasFiscaisPage() {
  const { tenantId } = useTenant();
  const [activeTab, setActiveTab] = useState<"emitidas" | "pendentes">("emitidas");

  // Contador de pendentes (para exibir no pill da aba)
  const { data: pendentesCount = 0 } = useQuery({
    queryKey: ["notas_pendentes_count", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const [vendasRes, notasRes] = await Promise.all([
        supabase
          .from("vendas")
          .select("id")
          .eq("tenant_id", tenantId as string)
          .eq("status", "finalizada")
          .limit(500),
        supabase
          .from("notas_fiscais")
          .select("venda_id")
          .eq("tenant_id", tenantId as string)
          .in("status", ["autorizada", "processando"]),
      ]);
      const comNota = new Set((notasRes.data || []).map((n: any) => n.venda_id).filter(Boolean));
      return (vendasRes.data || []).filter((v: any) => !comNota.has(v.id)).length;
    },
  });

  const { data: proximos = [] } = useQuery({
    queryKey: ["fiscal-proximos-vencimentos", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("impostos_vencimentos")
        .select("id,nome_imposto,data_vencimento,valor,status")
        .eq("tenant_id", tenantId as string)
        .is("pago_em", null)
        .order("data_vencimento", { ascending: true })
        .limit(4);
      if (error) throw error;
      return data ?? [];
    },
  });

  const tabs = [
    { id: "emitidas" as const, label: "Notas emitidas" },
    { id: "pendentes" as const, label: "Pendentes de emissão", count: pendentesCount },
  ];

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="min-w-0">
          <h1>Fiscal</h1>
        </div>
        <Link
          to="/app/configuracoes/fiscal"
          className={cn(
            "inline-flex items-center gap-2 h-10 px-4 rounded-[10px] border border-black/[0.08] bg-white",
            "text-sm font-semibold text-foreground hover:bg-slate-50 transition-colors",
          )}
        >
          <IconFileInvoice className="w-4 h-4" stroke={1.75} />
          Configurar emissão
        </Link>
      </div>

      {/* Abas */}
      <div className="border-b border-black/[0.08]">
        <div className="flex items-center gap-6">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            const hasCount = typeof t.count === "number";
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={cn(
                  "relative flex items-center gap-2 py-3 text-sm font-semibold transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
                {hasCount && (
                  <span
                    className={cn(
                      "inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-semibold",
                      (t.count as number) > 0
                        ? "bg-red-50 text-red-600"
                        : "bg-slate-100 text-muted-foreground",
                    )}
                  >
                    {t.count}
                  </span>
                )}
                {active && <span className="absolute left-0 right-0 -bottom-px h-0.5 bg-primary" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo das abas + calendário fiscal */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          {activeTab === "emitidas" && (
            <NotasEmitidasTab tenantId={tenantId as string | undefined} />
          )}
          {activeTab === "pendentes" && <PendentesTab tenantId={tenantId as string | undefined} />}
        </div>
        <V2Card
          title="Calendário fiscal"
          right={
            <Link to="/app/fiscal/calendario" className="text-[#1A44B4]">
              Ver tudo
            </Link>
          }
        >
          {proximos.length === 0 ? (
            <p className="py-4 text-center text-sm text-[#667085]">
              Nenhum imposto a vencer cadastrado.
            </p>
          ) : (
            proximos.map((v: any) => {
              const dias = Math.round(
                (new Date(v.data_vencimento + "T00:00:00").getTime() -
                  new Date().setHours(0, 0, 0, 0)) /
                  86_400_000,
              );
              return (
                <div
                  key={v.id}
                  className="flex items-center gap-3 border-b border-[#EAECF0] py-2.5 text-sm last:border-0"
                >
                  <span className="w-12 font-semibold">
                    {new Date(v.data_vencimento + "T00:00:00").toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                    })}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {v.nome_imposto}
                    {v.valor
                      ? ` · ${Number(v.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`
                      : ""}
                  </span>
                  <Pill tone={dias < 0 ? "red" : dias <= 3 ? "amber" : "gray"}>
                    {dias < 0
                      ? "Vencido"
                      : dias === 0
                        ? "Hoje"
                        : dias === 1
                          ? "Vence em 1 dia"
                          : `Em ${dias} dias`}
                  </Pill>
                </div>
              );
            })
          )}
          <Link
            to="/app/portal-contador"
            className="mt-3 inline-flex h-10 items-center rounded-lg border border-[#D0D5DD] bg-white px-4 text-sm font-medium text-[#344054] hover:bg-[#F9FAFB]"
          >
            Mandar acesso ao contador
          </Link>
        </V2Card>
      </div>
    </div>
  );
}

// ============================================================================
// Aba: Notas emitidas
// ============================================================================

function NotasEmitidasTab({ tenantId }: { tenantId: string | undefined }) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [periodo, setPeriodo] = useState<string>("30");
  const [busca, setBusca] = useState("");
  const [valorMin, setValorMin] = useState("");
  const [valorMax, setValorMax] = useState("");
  const [reemitindo, setReemitindo] = useState<string | null>(null);
  const [notaSelecionada, setNotaSelecionada] = useState<any | null>(null);

  const { data: notas, isLoading } = useQuery({
    queryKey: ["notas_fiscais", tenantId, statusFilter, periodo],
    enabled: !!tenantId,
    queryFn: async () => {
      let q = supabase
        .from("notas_fiscais")
        .select(
          "id, tipo, status, numero, serie, chave_acesso, valor_total, data_emissao, data_cancelamento, xml_url, danfe_url, motivo_rejeicao, venda_id, created_at, focus_nfe_ref",
        )
        .eq("tenant_id", tenantId as string)
        .order("created_at", { ascending: false })
        .limit(500);

      if (statusFilter !== "todos") q = q.eq("status", statusFilter);
      if (periodo !== "todos") {
        const days = parseInt(periodo, 10);
        const since = new Date();
        since.setDate(since.getDate() - days);
        q = q.gte("created_at", since.toISOString());
      }
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
  });

  const filtered = useMemo(() => {
    if (!notas) return [];
    const term = busca.trim().toLowerCase();
    const faixa = faixaDeValor(valorMin, valorMax);
    return notas.filter(
      (n: any) =>
        dentroDaFaixa(n.valor_total, faixa) &&
        (!term ||
          (n.numero || "").toLowerCase().includes(term) ||
          (n.chave_acesso || "").toLowerCase().includes(term)),
    );
  }, [notas, busca, valorMin, valorMax]);

  const stats = useMemo(() => {
    const list = notas || [];
    return {
      total: list.length,
      autorizadas: list.filter((n: any) => n.status === "autorizada").length,
      rejeitadas: list.filter((n: any) => n.status === "rejeitada").length,
      valor: list
        .filter((n: any) => n.status === "autorizada")
        .reduce((s: number, n: any) => s + Number(n.valor_total || 0), 0),
    };
  }, [notas]);

  const reemitirMutation = useMutation({
    mutationFn: async (venda_id: string) => {
      const { data, error } = await supabase.functions.invoke("emitir-nfce", {
        body: { venda_id },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      const status = data?.status || "processando";
      toast.success(
        status === "autorizada"
          ? "Nota reemitida com sucesso."
          : "Reemissão enviada. Aguarde processamento.",
      );
      queryClient.invalidateQueries({ queryKey: ["notas_fiscais"] });
      queryClient.invalidateQueries({ queryKey: ["notas_pendentes_count"] });
    },
    onError: (err: any) => toast.error(err?.message || "Falha ao reemitir a nota"),
    onSettled: () => setReemitindo(null),
  });

  const handleReemitir = (e: React.MouseEvent, nota: any) => {
    e.stopPropagation();
    if (!nota.venda_id) return;
    setReemitindo(nota.id);
    reemitirMutation.mutate(nota.venda_id);
  };

  return (
    <div className="space-y-6">
      <StatStrip
        items={[
          ["Total no período", stats.total.toString()],
          ["Autorizadas", stats.autorizadas.toString()],
          ["Rejeitadas", stats.rejeitadas.toString()],
          ["Valor autorizado", brl(stats.valor)],
        ]}
      />

      {/* Filtros */}
      <Card className={cn(CARD_CLS, "p-4")}>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <IconSearch
              className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2"
              stroke={1.75}
            />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por número ou chave de acesso..."
              className="h-11 pl-10 bg-slate-50 border-none font-semibold rounded-[10px] text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-11 bg-slate-50 border-none font-semibold rounded-[10px] text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                <SelectItem value="autorizada">Autorizada</SelectItem>
                <SelectItem value="processando">Processando</SelectItem>
                <SelectItem value="rejeitada">Rejeitada</SelectItem>
                <SelectItem value="cancelada">Cancelada</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select value={periodo} onValueChange={setPeriodo}>
              <SelectTrigger className="h-11 bg-slate-50 border-none font-semibold rounded-[10px] text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Últimos 7 dias</SelectItem>
                <SelectItem value="30">Últimos 30 dias</SelectItem>
                <SelectItem value="90">Últimos 90 dias</SelectItem>
                <SelectItem value="365">Último ano</SelectItem>
                <SelectItem value="todos">Tudo</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-1 flex">
            <Button
              variant="outline"
              className="w-full h-11 rounded-[10px] font-semibold border-black/[0.08]"
              onClick={() => queryClient.invalidateQueries({ queryKey: ["notas_fiscais"] })}
            >
              <IconRefresh className="w-4 h-4" stroke={1.75} />
            </Button>
          </div>
          <div className="md:col-span-12 flex items-center gap-3 flex-wrap">
            <span className="text-xs font-semibold text-muted-foreground">Valor da nota</span>
            <FiltroValorCampos
              min={valorMin}
              max={valorMax}
              onMin={setValorMin}
              onMax={setValorMax}
              className="h-11 bg-slate-50 border-none font-semibold rounded-[10px] text-sm"
            />
          </div>
        </div>
      </Card>

      {/* Tabela */}
      <Card className={cn(CARD_CLS, "overflow-hidden")}>
        {isLoading ? (
          <div className="p-16 flex items-center justify-center text-muted-foreground">
            <IconLoader2 className="w-6 h-6 animate-spin" stroke={1.75} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center">
            <IconFileX className="w-12 h-12 text-muted-foreground/60 mx-auto mb-4" stroke={1.5} />
            <h3 className="text-base font-semibold text-foreground mb-1">
              Nenhuma nota encontrada
            </h3>
            <p className="text-sm font-semibold text-muted-foreground">
              {(notas?.length ?? 0) === 0
                ? "Você ainda não emitiu notas fiscais neste período."
                : "Ajuste os filtros para visualizar outras notas."}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/60">
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase">
                  Número / Série
                </TableHead>
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase">
                  Tipo
                </TableHead>
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase">
                  Valor
                </TableHead>
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase">
                  Emissão
                </TableHead>
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase">
                  Chave de Acesso
                </TableHead>
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase text-right">
                  Ações
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((n: any) => {
                const s = STATUS_STYLES[n.status] || STATUS_STYLES.cancelada;
                const StatusIcon = s.icon;
                const dt = n.data_emissao || n.created_at;
                return (
                  <TableRow
                    key={n.id}
                    onClick={() => setNotaSelecionada(n)}
                    className="hover:bg-slate-50/60 cursor-pointer"
                  >
                    <TableCell>
                      <div className="font-semibold text-foreground text-sm">{n.numero || "—"}</div>
                      <div className="text-xs font-semibold text-muted-foreground">
                        Série {n.serie || "—"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="font-semibold bg-primary/10 text-primary border-primary/20"
                      >
                        {tipoLabel(n.tipo)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("font-semibold border gap-1", s.cls)}>
                        <StatusIcon className="w-3 h-3" stroke={2} />
                        {s.label}
                      </Badge>
                      {n.status === "rejeitada" && n.motivo_rejeicao && (
                        <div
                          className="text-xs text-red-500 mt-1 max-w-xs truncate font-semibold"
                          title={n.motivo_rejeicao}
                        >
                          {n.motivo_rejeicao}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground text-sm">
                      {brl(n.valor_total)}
                    </TableCell>
                    <TableCell className="font-semibold text-muted-foreground text-sm">
                      {dt ? new Date(dt).toLocaleString("pt-BR") : "—"}
                    </TableCell>
                    <TableCell>
                      <div
                        className="font-mono text-xs text-muted-foreground max-w-[220px] truncate"
                        title={n.chave_acesso || ""}
                      >
                        {n.chave_acesso || "—"}
                      </div>
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-2">
                        {n.xml_url ? (
                          <XmlButton url={n.xml_url} chave={n.chave_acesso} />
                        ) : n.status === "autorizada" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled
                            title="XML ainda não disponível"
                            className="rounded-[8px] font-semibold gap-1 border-black/[0.08] opacity-50"
                          >
                            <IconDownload className="w-3.5 h-3.5" stroke={1.75} /> XML
                          </Button>
                        ) : null}
                        {n.danfe_url ? (
                          <a
                            href={n.danfe_url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button
                              variant="outline"
                              size="sm"
                              className="rounded-[8px] font-semibold gap-1 border-black/[0.08]"
                            >
                              <IconFileText className="w-3.5 h-3.5" stroke={1.75} /> DANFE
                            </Button>
                          </a>
                        ) : n.status === "autorizada" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled
                            title="DANFE ainda não disponível"
                            className="rounded-[8px] font-semibold gap-1 border-black/[0.08] opacity-50"
                          >
                            <IconFileText className="w-3.5 h-3.5" stroke={1.75} /> DANFE
                          </Button>
                        ) : null}
                        {n.status === "rejeitada" && (
                          <Button
                            size="sm"
                            disabled={reemitindo === n.id || !n.venda_id}
                            onClick={(e) => handleReemitir(e, n)}
                            className="rounded-[8px] font-semibold gap-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                          >
                            {reemitindo === n.id ? (
                              <IconLoader2 className="w-3.5 h-3.5 animate-spin" stroke={1.75} />
                            ) : (
                              <IconRefresh className="w-3.5 h-3.5" stroke={1.75} />
                            )}
                            Reemitir
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Drawer de histórico */}
      <NotaDrawer
        nota={notaSelecionada}
        open={!!notaSelecionada}
        onOpenChange={(o) => !o && setNotaSelecionada(null)}
      />
    </div>
  );
}

// ============================================================================
// Drawer da nota
// ============================================================================

function NotaDrawer({
  nota,
  open,
  onOpenChange,
}: {
  nota: any | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [enviando, setEnviando] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [justificativa, setJustificativa] = useState("");
  const [cancelando, setCancelando] = useState(false);

  if (!nota) return null;

  const s = STATUS_STYLES[nota.status] || STATUS_STYLES.cancelada;
  const StatusIcon = s.icon;

  const horasDesdeEmissao = nota.data_emissao
    ? (Date.now() - new Date(nota.data_emissao).getTime()) / 36e5
    : Infinity;
  const podeCancelar = nota.status === "autorizada" && horasDesdeEmissao < 24;

  const handleEnviarManual = async () => {
    if (!nota.venda_id) {
      toast.error("Nota sem venda vinculada — não é possível reenviar.");
      return;
    }
    setEnviando(true);
    try {
      const { data, error } = await supabase.functions.invoke("emitir-nfce", {
        body: { venda_id: nota.venda_id },
      });
      if (error) throw error;
      const status = data?.status || "processando";
      toast.success(
        status === "autorizada"
          ? "Nota emitida com sucesso."
          : "Emissão enviada. Aguarde processamento.",
      );
      queryClient.invalidateQueries({ queryKey: ["notas_fiscais"] });
      queryClient.invalidateQueries({ queryKey: ["notas_pendentes_count"] });
    } catch (err: any) {
      void reportError("fiscal.nfce.enviar", err, { nota_id: nota.id });
      toast.error(err?.message || "Falha ao enviar a nota");
    } finally {
      setEnviando(false);
    }
  };

  const handleCancelar = async () => {
    if (justificativa.trim().length < 15) {
      toast.error("Justificativa deve ter no mínimo 15 caracteres.");
      return;
    }
    setCancelando(true);
    try {
      const { data, error } = await supabase.functions.invoke("cancelar-nfce", {
        body: { nota_id: nota.id, justificativa: justificativa.trim() },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success("Nota cancelada com sucesso.");
      queryClient.invalidateQueries({ queryKey: ["notas_fiscais"] });
      queryClient.invalidateQueries({ queryKey: ["notas_pendentes_count"] });
      setCancelDialogOpen(false);
      setJustificativa("");
      onOpenChange(false);
    } catch (err: any) {
      void reportError("fiscal.nfce.cancelar", err, { nota_id: nota.id });
      toast.error(err?.message || "Falha ao cancelar a nota");
    } finally {
      setCancelando(false);
    }
  };

  // Timeline derivada
  const eventos: Array<{ label: string; date: string | null; cls: string; detail?: string }> = [];
  eventos.push({ label: "Emitida", date: nota.created_at, cls: "bg-primary" });
  if (nota.status === "autorizada" && nota.data_emissao) {
    eventos.push({
      label: "Autorizada pela SEFAZ",
      date: nota.data_emissao,
      cls: "bg-emerald-500",
    });
  }
  if (nota.status === "rejeitada") {
    eventos.push({
      label: "Rejeitada pela SEFAZ",
      date: nota.data_emissao || nota.created_at,
      cls: "bg-red-500",
      detail: nota.motivo_rejeicao || undefined,
    });
  }
  if (nota.status === "processando") {
    eventos.push({
      label: "Aguardando retorno da SEFAZ",
      date: nota.data_emissao || nota.created_at,
      cls: "bg-amber-500",
    });
  }
  if (nota.data_cancelamento) {
    eventos.push({
      label: "Cancelamento homologado",
      date: nota.data_cancelamento,
      cls: "bg-red-500",
    });
  }
  eventos.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-lg font-semibold text-foreground">
              Nota {nota.numero || "—"} · {tipoLabel(nota.tipo)}
            </SheetTitle>
            <SheetDescription className="text-xs font-semibold text-muted-foreground">
              Histórico fiscal
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-6">
            {/* Dados */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Status</div>
                <Badge variant="outline" className={cn("font-semibold border gap-1 mt-1", s.cls)}>
                  <StatusIcon className="w-3 h-3" stroke={2} />
                  {s.label}
                </Badge>
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Valor</div>
                <div className="text-sm font-semibold text-foreground mt-1">
                  {brl(nota.valor_total)}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Emissão</div>
                <div className="text-sm font-semibold text-foreground mt-1">
                  {nota.data_emissao ? new Date(nota.data_emissao).toLocaleString("pt-BR") : "—"}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Número / Série</div>
                <div className="text-sm font-semibold text-foreground mt-1">
                  {nota.numero || "—"} / {nota.serie || "—"}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-xs font-semibold text-muted-foreground">Chave</div>
                <div className="font-mono text-xs text-foreground mt-1 break-all">
                  {nota.chave_acesso || "—"}
                </div>
              </div>
            </div>

            {/* Ações */}
            <div className="flex flex-wrap gap-2">
              {nota.xml_url ? (
                <XmlButton url={nota.xml_url} chave={nota.chave_acesso} />
              ) : nota.status === "autorizada" ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled
                  title="XML ainda não disponível"
                  className="rounded-[8px] font-semibold gap-1 border-black/[0.08] opacity-50"
                >
                  <IconDownload className="w-4 h-4" stroke={1.75} /> Baixar XML
                </Button>
              ) : null}
              {nota.danfe_url ? (
                <a href={nota.danfe_url} target="_blank" rel="noreferrer">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-[8px] font-semibold gap-1 border-black/[0.08]"
                  >
                    <IconFileText className="w-4 h-4" stroke={1.75} /> Ver DANFE
                  </Button>
                </a>
              ) : nota.status === "autorizada" ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled
                  title="DANFE ainda não disponível"
                  className="rounded-[8px] font-semibold gap-1 border-black/[0.08] opacity-50"
                >
                  <IconFileText className="w-4 h-4" stroke={1.75} /> Ver DANFE
                </Button>
              ) : null}
              {nota.status === "rejeitada" && (
                <Button
                  size="sm"
                  onClick={handleEnviarManual}
                  disabled={enviando || !nota.venda_id}
                  className="rounded-[8px] font-semibold gap-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {enviando ? (
                    <IconLoader2 className="w-4 h-4 animate-spin" stroke={1.75} />
                  ) : (
                    <IconSend className="w-4 h-4" stroke={1.75} />
                  )}
                  Enviar manualmente
                </Button>
              )}
              {podeCancelar && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCancelDialogOpen(true)}
                  className="rounded-[8px] font-semibold gap-1 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <IconX className="w-4 h-4" stroke={1.75} /> Cancelar nota
                </Button>
              )}
            </div>

            {nota.status === "autorizada" && !podeCancelar && (
              <p className="text-xs text-muted-foreground font-semibold">
                Autorizada há mais de 24h. Para regularizar, use Trocas e Devoluções para emitir uma
                nota de devolução.
              </p>
            )}

            {/* Timeline */}
            <div>
              <div className="text-xs font-semibold text-muted-foreground uppercase mb-3">
                Histórico
              </div>
              <ol className="relative border-l border-black/[0.08] pl-4 space-y-4">
                {eventos.map((ev, i) => (
                  <li key={i} className="relative">
                    <span
                      className={cn(
                        "absolute -left-[22px] top-1 w-3 h-3 rounded-full ring-2 ring-white",
                        ev.cls,
                      )}
                    />
                    <div className="text-sm font-semibold text-foreground">{ev.label}</div>
                    <div className="text-xs text-muted-foreground font-semibold">
                      {ev.date ? new Date(ev.date).toLocaleString("pt-BR") : "—"}
                    </div>
                    {ev.detail && (
                      <div className="text-xs text-red-500 mt-1 font-semibold">{ev.detail}</div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Diálogo de cancelamento */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="rounded-[14px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Cancelar nota fiscal</DialogTitle>
            <DialogDescription className="text-sm font-semibold text-muted-foreground">
              Informe o motivo do cancelamento (mínimo 15 caracteres). Essa ação é enviada à SEFAZ.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={justificativa}
            onChange={(e) => setJustificativa(e.target.value)}
            placeholder="Ex.: Erro no valor lançado — venda refeita corretamente"
            rows={4}
            className="rounded-[10px] text-sm"
          />
          <div className="text-xs text-muted-foreground font-semibold">
            {justificativa.trim().length}/15 caracteres mínimos
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelDialogOpen(false)}
              disabled={cancelando}
              className="rounded-[8px] font-semibold border-black/[0.08]"
            >
              Voltar
            </Button>
            <Button
              onClick={handleCancelar}
              disabled={cancelando || justificativa.trim().length < 15}
              className="rounded-[8px] font-semibold gap-1 bg-red-600 hover:bg-red-700 text-white"
            >
              {cancelando ? (
                <IconLoader2 className="w-4 h-4 animate-spin" stroke={1.75} />
              ) : (
                <IconX className="w-4 h-4" stroke={1.75} />
              )}
              Confirmar cancelamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ============================================================================
// Aba: Pendentes de emissão
// ============================================================================

function PendentesTab({ tenantId }: { tenantId: string | undefined }) {
  const queryClient = useQueryClient();
  const [emitindoId, setEmitindoId] = useState<string | null>(null);
  const [bulkEmitindo, setBulkEmitindo] = useState<{ i: number; total: number } | null>(null);

  // Config fiscal
  const { data: cfg, isLoading: cfgLoading } = useQuery({
    queryKey: ["configuracoes_fiscais_ativo", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("configuracoes_fiscais")
        .select("ativo")
        .eq("tenant_id", tenantId as string)
        .maybeSingle();
      return data;
    },
  });

  const fiscalAtivo = !!cfg?.ativo;

  // Vendas pendentes
  const { data: pendentes, isLoading } = useQuery({
    queryKey: ["vendas_pendentes_nfce", tenantId],
    enabled: !!tenantId && fiscalAtivo,
    queryFn: async () => {
      const [vendasRes, notasRes] = await Promise.all([
        supabase
          .from("vendas")
          .select("id, cliente_id, total, created_at")
          .eq("tenant_id", tenantId as string)
          .eq("status", "finalizada")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("notas_fiscais")
          .select("venda_id")
          .eq("tenant_id", tenantId as string)
          .in("status", ["autorizada", "processando"]),
      ]);

      if (vendasRes.error) throw vendasRes.error;
      const comNota = new Set((notasRes.data || []).map((n: any) => n.venda_id).filter(Boolean));
      const pend = (vendasRes.data || []).filter((v: any) => !comNota.has(v.id));

      // Buscar clientes
      const clienteIds = [...new Set(pend.map((v: any) => v.cliente_id).filter(Boolean))];
      let clientesMap: Record<string, string> = {};
      if (clienteIds.length > 0) {
        const { data: cli } = await supabase
          .from("clientes")
          .select("id, nome")
          .in("id", clienteIds as string[]);
        clientesMap = Object.fromEntries((cli || []).map((c: any) => [c.id, c.nome]));
      }
      return pend.map((v: any) => ({
        ...v,
        cliente_nome: v.cliente_id ? clientesMap[v.cliente_id] || "—" : "Consumidor final",
      }));
    },
  });

  const emitirVenda = async (venda_id: string) => {
    const { data, error } = await supabase.functions.invoke("emitir-nfce", { body: { venda_id } });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data;
  };

  const handleEmitirLinha = async (venda_id: string) => {
    setEmitindoId(venda_id);
    try {
      const data = await emitirVenda(venda_id);
      const status = data?.status || "processando";
      toast.success(
        status === "autorizada"
          ? "Nota emitida com sucesso."
          : "Emissão enviada. Aguarde processamento.",
      );
      queryClient.invalidateQueries({ queryKey: ["notas_fiscais"] });
      queryClient.invalidateQueries({ queryKey: ["vendas_pendentes_nfce"] });
      queryClient.invalidateQueries({ queryKey: ["notas_pendentes_count"] });
    } catch (err: any) {
      void reportError("fiscal.nfce.emitir_venda", err, { venda_id });
      toast.error(err?.message || "Falha ao emitir a nota");
    } finally {
      setEmitindoId(null);
    }
  };

  const handleEmitirTodas = async () => {
    if (!pendentes || pendentes.length === 0) return;
    const total = pendentes.length;
    let ok = 0;
    let fail = 0;
    setBulkEmitindo({ i: 0, total });
    for (let i = 0; i < total; i++) {
      setBulkEmitindo({ i: i + 1, total });
      try {
        await emitirVenda(pendentes[i].id);
        ok++;
      } catch {
        fail++;
      }
    }
    setBulkEmitindo(null);
    if (fail === 0) toast.success(`${ok} nota(s) emitida(s) com sucesso.`);
    else toast.error(`${ok} emitida(s), ${fail} com falha.`);
    queryClient.invalidateQueries({ queryKey: ["notas_fiscais"] });
    queryClient.invalidateQueries({ queryKey: ["vendas_pendentes_nfce"] });
    queryClient.invalidateQueries({ queryKey: ["notas_pendentes_count"] });
  };

  if (cfgLoading) {
    return (
      <Card className={cn(CARD_CLS, "p-16 flex items-center justify-center text-muted-foreground")}>
        <IconLoader2 className="w-6 h-6 animate-spin" stroke={1.75} />
      </Card>
    );
  }

  if (!fiscalAtivo) {
    return (
      <Card className={cn(CARD_CLS, "p-16 text-center")}>
        <IconFileInvoice className="w-12 h-12 text-muted-foreground/60 mx-auto mb-4" stroke={1.5} />
        <h3 className="text-base font-semibold text-foreground mb-1">Módulo fiscal desativado</h3>
        <p className="text-sm font-semibold text-muted-foreground mb-4">
          O módulo fiscal está desativado. Ative a emissão em Configurações para acompanhar
          pendências.
        </p>
        <Link
          to="/app/configuracoes/fiscal"
          className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90"
        >
          <IconFileInvoice className="w-4 h-4" stroke={1.75} />
          Ir para configurações fiscais
        </Link>
      </Card>
    );
  }

  const count = pendentes?.length ?? 0;

  return (
    <div className="space-y-4">
      {count > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-[14px] bg-amber-50 border border-amber-200 text-amber-800">
          <IconAlertTriangle className="w-5 h-5 shrink-0 mt-0.5" stroke={1.75} />
          <div className="text-sm font-semibold">
            {count} venda(s) sem nota fiscal autorizada. Emita manualmente para regularizar.
          </div>
        </div>
      )}

      {count > 0 && (
        <div className="flex justify-end">
          <Button
            onClick={handleEmitirTodas}
            disabled={!!bulkEmitindo}
            className="rounded-[8px] font-semibold gap-1 bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            {bulkEmitindo ? (
              <>
                <IconLoader2 className="w-4 h-4 animate-spin" stroke={1.75} /> Emitindo...{" "}
                {bulkEmitindo.i}/{bulkEmitindo.total}
              </>
            ) : (
              <>
                <IconSend className="w-4 h-4" stroke={1.75} /> Emitir todas
              </>
            )}
          </Button>
        </div>
      )}

      <Card className={cn(CARD_CLS, "overflow-hidden")}>
        {isLoading ? (
          <div className="p-16 flex items-center justify-center text-muted-foreground">
            <IconLoader2 className="w-6 h-6 animate-spin" stroke={1.75} />
          </div>
        ) : count === 0 ? (
          <div className="p-16 text-center">
            <IconCircleCheck className="w-12 h-12 text-emerald-500 mx-auto mb-4" stroke={1.5} />
            <h3 className="text-base font-semibold text-foreground mb-1">
              Nenhuma pendência fiscal
            </h3>
            <p className="text-sm font-semibold text-muted-foreground">
              Todas as vendas finalizadas possuem nota fiscal.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/60">
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase">
                  Venda
                </TableHead>
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase">
                  Cliente
                </TableHead>
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase">
                  Valor
                </TableHead>
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase">
                  Data
                </TableHead>
                <TableHead className="font-semibold text-muted-foreground text-xs uppercase text-right">
                  Ações
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendentes!.map((v: any) => {
                const shortId = `#${String(v.id).slice(-4).toUpperCase()}`;
                return (
                  <TableRow key={v.id} className="hover:bg-slate-50/60">
                    <TableCell>
                      <div className="font-semibold text-foreground text-sm">{shortId}</div>
                      <div className="text-xs font-semibold text-muted-foreground">
                        {new Date(v.created_at).toLocaleDateString("pt-BR")}
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold text-foreground text-sm">
                      {v.cliente_nome}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground text-sm">
                      {brl(v.total)}
                    </TableCell>
                    <TableCell className="font-semibold text-muted-foreground text-sm">
                      {new Date(v.created_at).toLocaleString("pt-BR")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        onClick={() => handleEmitirLinha(v.id)}
                        disabled={emitindoId === v.id || !!bulkEmitindo}
                        className="rounded-[8px] font-semibold gap-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        {emitindoId === v.id ? (
                          <IconLoader2 className="w-3.5 h-3.5 animate-spin" stroke={1.75} />
                        ) : (
                          <IconSend className="w-3.5 h-3.5" stroke={1.75} />
                        )}
                        Emitir nota
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
