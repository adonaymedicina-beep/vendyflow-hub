/**
 * VENDY360 — Metas de venda
 * src/routes/app/metas/index.tsx
 *
 * Página dedicada exclusivamente a metas de venda, com visão mensal
 * desdobrada em semanas e dias. Sem custos, sem mocks. Filtrado por
 * tenant_id via useTenant().
 */

import { createFileRoute } from "@tanstack/react-router";
import { StatStrip, V2Card, GridTable, Pill } from "@/components/layout/v2";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useMetasDesempenho } from "@/hooks/use-metas-desempenho";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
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
  IconTarget,
  IconCash,
  IconPercentage,
  IconTrendingUp,
  IconChevronLeft,
  IconChevronRight,
  IconPlus,
  IconBuildingStore,
  IconUser,
  IconEdit,
  IconTrash,
} from "@tabler/icons-react";
import { MetaSugestaoSection } from "@/components/app/metas/MetaSugestaoSection";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { toast } from "sonner";

export const Route = createFileRoute("/app/metas/")({ component: MetasPage });

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const fmtBRL = (v: number) =>
  (v || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

const fmtData = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;

const toYMD = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function MetasPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [mesRef, setMesRef] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [lojaSel, setLojaSel] = useState<string | null>(null);
  const [dlgOpen, setDlgOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [delId, setDelId] = useState<string | null>(null);

  const { data: lojas } = useQuery({
    queryKey: ["metas-lojas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from("lojas").select("id, nome").eq("tenant_id", tenantId!);
      return data ?? [];
    },
  });

  const { data: vendedoras } = useQuery({
    queryKey: ["metas-vendedoras", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("tenant_members")
        .select("user_id, nome, role, ativo")
        .eq("tenant_id", tenantId!)
        .neq("ativo", false);
      return data ?? [];
    },
  });

  const desemp = useMetasDesempenho(mesRef, lojaSel);
  const d = desemp.data;

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["metas-desempenho"] });
    qc.invalidateQueries({ queryKey: ["metas-lista"] });
  };

  const delMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("metas" as any)
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Meta removida");
      setDelId(null);
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao remover"),
  });

  const irMes = (delta: number) => {
    setMesRef((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));
  };

  const showLojaSelector = (lojas?.length ?? 0) > 1;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="min-w-0">
          <h1>Metas e bônus</h1>
          <p className="text-sm text-[#475467]">
            Meta da loja, ranking e comissões em um só lugar, sem briga.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {showLojaSelector && (
            <Select
              value={lojaSel ?? "__all"}
              onValueChange={(v) => setLojaSel(v === "__all" ? null : v)}
            >
              <SelectTrigger className="h-9 text-xs w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">Todas as lojas</SelectItem>
                {(lojas ?? []).map((l: any) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="flex items-center gap-1 border border-[#E5E7EB] rounded-[10px] px-1 h-9">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => irMes(-1)}>
              <IconChevronLeft size={16} stroke={1.5} />
            </Button>
            <span className="text-xs font-semibold text-[#0D1117] px-2 min-w-[110px] text-center">
              {MESES[mesRef.getMonth()]} {mesRef.getFullYear()}
            </span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => irMes(1)}>
              <IconChevronRight size={16} stroke={1.5} />
            </Button>
          </div>
          <Button
            onClick={() => {
              setEditing(null);
              setDlgOpen(true);
            }}
            className="h-9 text-xs font-semibold text-white"
            style={{ background: "#1A56DB" }}
          >
            <IconPlus size={16} stroke={1.5} className="mr-1" />
            Nova meta
          </Button>
        </div>
      </div>

      {/* Sugestão de meta */}
      <MetaSugestaoSection
        mesRef={mesRef}
        lojaId={lojaSel}
        somaMetasIndividuais={(d?.metas ?? [])
          .filter((m: any) => m.vendedora_id && m.tipo_periodo === "mes")
          .reduce((s: number, m: any) => s + Number(m.valor_meta || 0), 0)}
      />

      {/* Empty state se não há meta geral */}
      {desemp.isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-[12px] bg-[#F3F4F6] animate-pulse" />
          ))}
        </div>
      ) : !d?.metaGeral ? (
        <Card className="border border-[#E4E7EC] rounded-xl shadow-none">
          <CardContent className="py-12 flex flex-col items-center text-center gap-3">
            <div
              className="h-12 w-12 rounded-[10px] flex items-center justify-center"
              style={{ background: "#EEF3FF" }}
            >
              <IconTarget size={22} stroke={1.5} style={{ color: "#1A56DB" }} />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#0D1117]">
                Nenhuma meta cadastrada para {MESES[mesRef.getMonth()]}
              </div>
              <div className="text-xs text-[#6B7280] mt-1">
                Cadastre a meta geral da loja para começar a acompanhar o desempenho.
              </div>
            </div>
            <Button
              onClick={() => {
                setEditing(null);
                setDlgOpen(true);
              }}
              className="h-9 text-xs font-semibold text-white"
              style={{ background: "#1A56DB" }}
            >
              <IconPlus size={16} stroke={1.5} className="mr-1" />
              Nova meta
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Números do mês */}
          <StatStrip
            items={[
              ["Meta do mês", fmtBRL(d.valorMetaMes)],
              ["Realizado", fmtBRL(d.realizadoTotal)],
              ["Atingido", `${d.percentual.toFixed(1)}%`],
              ["Ritmo necessário por dia", fmtBRL(d.ritmoNecessario)],
            ]}
          />

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
            <div className="space-y-4">
              {/* Progresso geral */}
              <Card className="border border-[#E4E7EC] rounded-xl shadow-none">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="text-sm font-semibold text-[#0D1117]">
                      Meta geral da loja — {MESES[mesRef.getMonth()]}
                    </div>
                    <div className="text-xs text-[#6B7280]">
                      {fmtBRL(d.realizadoTotal)} de {fmtBRL(d.valorMetaMes)} · faltam{" "}
                      {fmtBRL(d.faltante)}
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full" style={{ background: "#EEF3FF" }}>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.min(100, d.percentual)}%`, background: "#1A56DB" }}
                    />
                  </div>
                  <div className="text-xs text-[#6B7280]">
                    Projeção de fechamento: {fmtBRL(d.projecao)} ({d.percentualProjecao.toFixed(1)}%
                    da meta) · {d.diasRestantes} dias restantes
                  </div>
                </CardContent>
              </Card>

              <BrindesMeta tenantId={tenantId!} />
            </div>
            <RankingEBonus tenantId={tenantId!} />
          </div>

          {/* Semanas */}
          <div className="space-y-2">
            <div className="text-sm font-semibold text-[#0D1117]">Metas por semana</div>
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}
            >
              {d.semanas.map((s) => {
                const isAtual = s.status === "atual";
                const isFutura = s.status === "futura";
                const acima = s.percentual >= 100;
                const badge = isFutura
                  ? { txt: "Futura", color: "#6B7280", bg: "#F3F4F6" }
                  : isAtual
                    ? { txt: "Atual", color: "#1A44B4", bg: "#EEF3FF" }
                    : acima
                      ? { txt: "Concluída", color: "#085041", bg: "#E1F5EE" }
                      : { txt: "Concluída", color: "#1A44B4", bg: "#EEF3FF" };
                const barColor = isFutura ? "#E5E7EB" : acima ? "#1D9E75" : "#1A56DB";
                return (
                  <div
                    key={s.numero}
                    className="rounded-[12px] p-3 bg-white"
                    style={{
                      border: isAtual ? "2px solid #1A56DB" : "0.5px solid #E5E7EB",
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#0D1117]">
                        Semana {String(s.numero).padStart(2, "0")}
                      </span>
                      <span
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                        style={{ color: badge.color, background: badge.bg }}
                      >
                        {badge.txt}
                      </span>
                    </div>
                    <div className="text-xs text-[#6B7280] mt-1">
                      {fmtData(s.data_inicio)} — {fmtData(s.data_fim)}
                    </div>
                    <div className="text-xs text-[#6B7280] mt-2">Meta {fmtBRL(s.meta_semana)}</div>
                    <div className="text-sm font-semibold text-[#0D1117]">
                      {fmtBRL(s.realizado_semana)}
                    </div>
                    <div
                      className="h-1.5 w-full rounded-full mt-2"
                      style={{ background: "#F3F4F6" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, s.percentual)}%`,
                          background: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Meta do dia vs realizado */}
          <Card className="border border-[#E4E7EC] rounded-xl shadow-none">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                <div className="text-sm font-semibold text-[#0D1117]">Meta do dia vs realizado</div>
                <div className="flex items-center gap-3 text-xs text-[#6B7280]">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="inline-block w-3 h-3 rounded-sm"
                      style={{ background: "#1A56DB" }}
                    />
                    Realizado
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block w-4 h-0.5" style={{ background: "#EF9F27" }} />
                    Meta do dia
                  </span>
                </div>
              </div>
              <div style={{ width: "100%", height: 180 }}>
                <ResponsiveContainer>
                  <ComposedChart data={d.serieDiaria}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                    <XAxis
                      dataKey="rotulo"
                      tick={{ fontSize: 12, fill: "#6B7280" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: "#6B7280" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => fmtBRL(v)}
                      width={70}
                    />
                    <Tooltip
                      formatter={(v: any) => fmtBRL(Number(v))}
                      labelFormatter={(l) => `Dia ${l}`}
                      contentStyle={{ fontSize: 12, border: "1px solid #E5E7EB", borderRadius: 8 }}
                    />
                    <Bar dataKey="realizado" fill="#1A56DB" radius={[4, 4, 0, 0]} />
                    <Line
                      type="monotone"
                      dataKey="meta_dia"
                      stroke="#EF9F27"
                      strokeWidth={2}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Ranking */}
          <Card className="border border-[#E4E7EC] rounded-xl shadow-none">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm font-semibold text-[#0D1117]">Ranking de vendedoras</div>
                <div className="text-xs text-[#6B7280]">
                  {MESES[mesRef.getMonth()]} {mesRef.getFullYear()}
                </div>
              </div>
              {d.ranking.length === 0 ? (
                <div className="text-xs text-[#6B7280] py-4">Sem vendas no período.</div>
              ) : (
                <div>
                  {d.ranking.map((r, i) => {
                    const pct = r.percentual;
                    const badge =
                      pct >= 90
                        ? { color: "#085041", bg: "#E1F5EE" }
                        : pct >= 70
                          ? { color: "#1A44B4", bg: "#EEF3FF" }
                          : { color: "#854F0B", bg: "#FAEEDA" };
                    return (
                      <div
                        key={r.vendedora_id}
                        className="flex items-center gap-3 py-3"
                        style={{ borderBottom: "0.5px solid #E5E7EB" }}
                      >
                        <div
                          className="h-6 w-6 rounded-full flex items-center justify-center text-xs font-semibold"
                          style={{
                            background: i === 0 ? "#EEF3FF" : "#F3F4F6",
                            color: i === 0 ? "#1A44B4" : "#6B7280",
                          }}
                        >
                          {i + 1}
                        </div>
                        <div
                          className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold"
                          style={{ background: "#F3F4F6", color: "#0D1117" }}
                        >
                          {r.iniciais}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-[#0D1117] truncate">
                            {r.nome}
                          </div>
                          <div className="text-xs text-[#6B7280]">
                            {fmtBRL(r.realizado)} /{" "}
                            {r.valor_meta > 0 ? fmtBRL(r.valor_meta) : "Sem meta"}
                          </div>
                          <div
                            className="h-1 w-full rounded-full mt-1.5"
                            style={{ background: "#F3F4F6" }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${Math.min(100, pct)}%`, background: "#1A56DB" }}
                            />
                          </div>
                        </div>
                        <span
                          className="text-xs font-semibold px-2 py-1 rounded"
                          style={{ color: badge.color, background: badge.bg }}
                        >
                          {r.valor_meta > 0 ? `${pct.toFixed(0)}%` : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Metas cadastradas */}
          <Card className="border border-[#E4E7EC] rounded-xl shadow-none">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm font-semibold text-[#0D1117]">Metas cadastradas</div>
                <div className="text-xs text-[#6B7280]">
                  {d.metas.length} {d.metas.length === 1 ? "meta ativa" : "metas ativas"}
                </div>
              </div>
              {d.metas.length === 0 ? (
                <div className="text-xs text-[#6B7280] py-4">Nenhuma meta cadastrada.</div>
              ) : (
                <div>
                  {d.metas.map((m) => {
                    const isIndiv = !!m.vendedora_id;
                    const nomeVend = vendedoras?.find(
                      (v: any) => v.user_id === m.vendedora_id,
                    )?.nome;
                    const nomeLoja = lojas?.find((l: any) => l.id === m.loja_id)?.nome;
                    const tipoLabel =
                      m.tipo_periodo === "mes"
                        ? "Mensal"
                        : m.tipo_periodo === "semana"
                          ? "Semanal"
                          : "Diária";
                    return (
                      <div
                        key={m.id}
                        className="flex items-center gap-3 py-3"
                        style={{ borderBottom: "0.5px solid #E5E7EB" }}
                      >
                        <div
                          className="h-8 w-8 rounded-[8px] flex items-center justify-center"
                          style={{ background: "#EEF3FF" }}
                        >
                          {isIndiv ? (
                            <IconUser size={16} stroke={1.5} style={{ color: "#1A56DB" }} />
                          ) : (
                            <IconBuildingStore
                              size={16}
                              stroke={1.5}
                              style={{ color: "#1A56DB" }}
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-[#0D1117] truncate">
                            {isIndiv
                              ? (nomeVend ?? "Vendedora")
                              : (nomeLoja ?? "Meta geral da loja")}
                          </div>
                          <div className="text-xs text-[#6B7280]">
                            {tipoLabel} · {fmtData(new Date(m.data_inicio + "T00:00:00"))} a{" "}
                            {fmtData(new Date(m.data_fim + "T00:00:00"))}
                            {isIndiv ? " · Meta individual" : " · Todas as vendedoras"}
                          </div>
                        </div>
                        <div className="text-sm font-semibold text-[#0D1117]">
                          {fmtBRL(Number(m.valor_meta))}
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditing(m);
                              setDlgOpen(true);
                            }}
                          >
                            <IconEdit size={16} stroke={1.5} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setDelId(m.id)}
                          >
                            <IconTrash size={16} stroke={1.5} />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <MetaFormDialog
        open={dlgOpen}
        onOpenChange={setDlgOpen}
        editing={editing}
        lojas={lojas ?? []}
        vendedoras={vendedoras ?? []}
        tenantId={tenantId!}
        showLojaSelector={showLojaSelector}
        onSaved={() => {
          setDlgOpen(false);
          invalidate();
        }}
        mesRef={mesRef}
      />

      <AlertDialog open={!!delId} onOpenChange={(o) => !o && setDelId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-sm font-semibold">
              Remover esta meta?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              A meta será removida definitivamente. Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="text-xs text-white"
              style={{ background: "#1A56DB" }}
              onClick={() => delId && delMut.mutate(delId)}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function KpiCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-[12px] p-4 bg-white" style={{ border: "0.5px solid #E5E7EB" }}>
      <div className="flex items-center gap-2 mb-2">
        <div
          className="h-8 w-8 rounded-[8px] flex items-center justify-center"
          style={{ background: "#EEF3FF", color: "#1A56DB" }}
        >
          {icon}
        </div>
        <span className="text-xs text-[#6B7280]">{label}</span>
      </div>
      <div className="text-lg font-semibold text-[#0D1117]">{value}</div>
    </div>
  );
}

function MetaFormDialog({
  open,
  onOpenChange,
  editing,
  lojas,
  vendedoras,
  tenantId,
  showLojaSelector,
  onSaved,
  mesRef,
}: any) {
  const qc = useQueryClient();
  const primeiroDia = new Date(mesRef.getFullYear(), mesRef.getMonth(), 1);
  const ultimoDia = new Date(mesRef.getFullYear(), mesRef.getMonth() + 1, 0);

  const [tipoMeta, setTipoMeta] = useState<"geral" | "individual">(
    editing?.vendedora_id ? "individual" : "geral",
  );
  const [vendedoraId, setVendedoraId] = useState<string>(editing?.vendedora_id ?? "");
  const [lojaId, setLojaId] = useState<string>(editing?.loja_id ?? "");
  const [tipoPeriodo, setTipoPeriodo] = useState<"dia" | "semana" | "mes">(
    editing?.tipo_periodo ?? "mes",
  );
  const [valorMeta, setValorMeta] = useState<string>(editing ? String(editing.valor_meta) : "");
  const [dataInicio, setDataInicio] = useState<string>(editing?.data_inicio ?? toYMD(primeiroDia));
  const [dataFim, setDataFim] = useState<string>(editing?.data_fim ?? toYMD(ultimoDia));

  const saveMut = useMutation({
    mutationFn: async () => {
      const valor = parseFloat(valorMeta.replace(",", "."));
      if (!(valor > 0)) throw new Error("Informe um valor de meta válido.");
      if (!dataInicio || !dataFim || dataFim < dataInicio) throw new Error("Datas inválidas.");
      if (tipoMeta === "individual" && !vendedoraId) throw new Error("Selecione a vendedora.");

      const payload: any = {
        tenant_id: tenantId,
        loja_id: showLojaSelector ? lojaId || null : null,
        vendedora_id: tipoMeta === "individual" ? vendedoraId : null,
        tipo_periodo: tipoPeriodo,
        valor_meta: valor,
        data_inicio: dataInicio,
        data_fim: dataFim,
        ativo: true,
      };
      if (editing) {
        const { error } = await supabase
          .from("metas" as any)
          .update(payload)
          .eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("metas" as any).insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Meta atualizada" : "Meta criada");
      qc.invalidateQueries({ queryKey: ["metas-desempenho"] });
      onSaved();
    },
    onError: (e: any) => {
      const msg = e?.message ?? "Erro ao salvar";
      if (msg.includes("sobreposto")) {
        toast.error("Já existe uma meta ativa para este escopo com datas sobrepostas.");
      } else {
        toast.error(msg);
      }
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-sm font-semibold">
            {editing ? "Editar meta" : "Nova meta"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Tipo de meta</Label>
            <Select value={tipoMeta} onValueChange={(v: any) => setTipoMeta(v)}>
              <SelectTrigger className="h-9 text-xs mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="geral">Geral da loja</SelectItem>
                <SelectItem value="individual">Individual por vendedora</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {tipoMeta === "individual" && (
            <div>
              <Label className="text-xs">Vendedora</Label>
              <Select value={vendedoraId} onValueChange={setVendedoraId}>
                <SelectTrigger className="h-9 text-xs mt-1">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {vendedoras.map((v: any) => (
                    <SelectItem key={v.user_id} value={v.user_id}>
                      {v.nome || "Vendedora"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {showLojaSelector && (
            <div>
              <Label className="text-xs">Loja</Label>
              <Select
                value={lojaId || "__all"}
                onValueChange={(v) => setLojaId(v === "__all" ? "" : v)}
              >
                <SelectTrigger className="h-9 text-xs mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all">Todas as lojas (consolidado)</SelectItem>
                  {lojas.map((l: any) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label className="text-xs">Período</Label>
            <Select value={tipoPeriodo} onValueChange={(v: any) => setTipoPeriodo(v)}>
              <SelectTrigger className="h-9 text-xs mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mes">Mensal</SelectItem>
                <SelectItem value="semana">Semanal</SelectItem>
                <SelectItem value="dia">Diária</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Valor da meta (R$)</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              className="h-9 text-xs mt-1"
              value={valorMeta}
              onChange={(e) => setValorMeta(e.target.value)}
              placeholder="0,00"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Data início</Label>
              <Input
                type="date"
                className="h-9 text-xs mt-1"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
              />
            </div>
            <div>
              <Label className="text-xs">Data fim</Label>
              <Input
                type="date"
                className="h-9 text-xs mt-1"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="text-xs h-9" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            className="text-xs h-9 text-white font-semibold"
            style={{ background: "#1A56DB" }}
            disabled={saveMut.isPending}
            onClick={() => saveMut.mutate()}
          >
            {saveMut.isPending ? "Salvando..." : editing ? "Salvar" : "Criar meta"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RankingEBonus({ tenantId }: { tenantId: string }) {
  const hoje = new Date();
  const de = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString().slice(0, 10);
  const ate = hoje.toISOString().slice(0, 10);
  const rank = useQuery({
    queryKey: ["metas-ranking", tenantId, de, ate],
    queryFn: async () => {
      const { data } = await supabase.rpc("ranking_vendedoras", {
        _tenant: tenantId,
        _de: de,
        _ate: ate,
      });
      return ((data ?? []) as any[]).slice(0, 8);
    },
  });
  const regras = useQuery({
    queryKey: ["metas-bonus-regras", tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from("bonus_regras")
        .select("id,nome,bonus_centavos,ativo")
        .eq("tenant_id", tenantId)
        .eq("ativo", true);
      return data ?? [];
    },
  });
  const brl = (c: number) =>
    (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.2fr_1fr]">
      <V2Card title="Ranking do mês">
        <GridTable
          cols={[
            ["#", "40px"],
            ["Vendedora", "1fr"],
            ["Vendas", "120px"],
            ["Meta", "90px"],
          ]}
          empty="Ainda sem vendas no mês."
          rows={(rank.data ?? []).map((r: any, i: number) => ({
            key: r.vendedor_id,
            cells: [
              String(i + 1),
              r.nome,
              brl(Number(r.faturamento ?? 0)),
              r.pct_meta == null ? (
                "—"
              ) : (
                <Pill key="p" tone={r.pct_meta >= 100 ? "green" : "amber"}>
                  {Math.round(r.pct_meta)}%
                </Pill>
              ),
            ],
          }))}
        />
      </V2Card>
      <V2Card
        title="Bônus"
        right={
          <Link
            to="/app/ranking"
            className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-sm font-medium text-[#344054]"
          >
            Mudar regras
          </Link>
        }
      >
        {(regras.data ?? []).length === 0 ? (
          <p className="text-sm text-[#667085]">Nenhuma regra de bônus ativa ainda.</p>
        ) : (
          <div>
            {(regras.data ?? []).map((r: any) => (
              <div
                key={r.id}
                className="flex items-center justify-between border-b border-[#EAECF0] py-2.5 text-sm last:border-0"
              >
                <span>{r.nome}</span>
                <span className="font-semibold">{brl(r.bonus_centavos)}</span>
              </div>
            ))}
          </div>
        )}
      </V2Card>
    </div>
  );
}

/** Brindes entregues quando a cliente passa de um valor de compra no mês. */
function BrindesMeta({ tenantId }: { tenantId: string }) {
  const qc = useQueryClient();
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const { data: brindes = [] } = useQuery({
    queryKey: ["metas-brindes", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("metas_brindes" as any)
        .select("id, descricao, valor_minimo, ativo")
        .eq("tenant_id", tenantId)
        .order("valor_minimo");
      return (data as any[]) ?? [];
    },
  });
  const adicionar = async () => {
    const cents = Math.round((parseFloat(valor.replace(/\./g, "").replace(",", ".")) || 0) * 100);
    if (!descricao.trim() || cents <= 0) return toast.error("Informe o brinde e o valor mínimo.");
    const { error } = await supabase
      .from("metas_brindes" as any)
      .insert({ tenant_id: tenantId, descricao: descricao.trim(), valor_minimo: cents } as any);
    if (error) return toast.error(error.message);
    setDescricao("");
    setValor("");
    qc.invalidateQueries({ queryKey: ["metas-brindes", tenantId] });
  };
  const remover = async (id: string) => {
    await supabase
      .from("metas_brindes" as any)
      .delete()
      .eq("id", id);
    qc.invalidateQueries({ queryKey: ["metas-brindes", tenantId] });
  };
  const brl = (c: number) =>
    (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return (
    <V2Card title="Brinde por meta">
      <div className="space-y-3 text-sm">
        {(brindes as any[]).length === 0 && (
          <p className="text-[#667085]">
            Nenhum brinde cadastrado. Ex.: ecobag para compras acima de R$ 300.
          </p>
        )}
        {(brindes as any[]).map((b) => (
          <div
            key={b.id}
            className="flex items-center justify-between gap-2 border-b border-[#EAECF0] pb-2"
          >
            <span>
              <b>{b.descricao}</b> · a partir de {brl(b.valor_minimo)}
            </span>
            <button
              type="button"
              className="text-[#B42318] hover:underline"
              onClick={() => remover(b.id)}
            >
              Remover
            </button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2 pt-1">
          <Input
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Brinde"
            className="h-9 w-48"
          />
          <Input
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder="Valor mínimo (R$)"
            className="h-9 w-44"
          />
          <Button size="sm" onClick={adicionar} className="bg-[#1A56DB] hover:bg-[#1A44B4]">
            Adicionar
          </Button>
        </div>
      </div>
    </V2Card>
  );
}
