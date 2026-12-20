/**
 * VENDY360-DOC — Admin — Consumo de IA
 * Arquivo: src/routes/app/admin.consumo-ia.tsx
 *
 * Visão administrativa do consumo de tokens IA por tenant.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { PageHeader, V2Card } from "@/components/layout/v2";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Activity,
  AlertTriangle,
  Ban,
  Coins,
  MessageSquare,
  Pause,
  Play,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/app/admin/consumo-ia")({
  component: ConsumoIaPage,
});

type Cota = {
  id: string;
  loja_id: string;
  mes_ref: string;
  cota_mensagens: number;
  cota_custo_brl: number;
  consumido_mensagens: number;
  consumido_tokens_in: number;
  consumido_tokens_out: number;
  consumido_custo_brl: number;
  status: string;
  bloqueada_em: string | null;
  motivo_bloqueio: string | null;
  lojas?: { nome: string } | null;
};

function statusBadge(status: string) {
  switch (status) {
    case "bloqueada":
      return (
        <Badge variant="destructive" className="gap-1">
          <Ban className="w-3 h-3" />
          Bloqueada
        </Badge>
      );
    case "pausada_manual":
      return (
        <Badge variant="outline" className="gap-1 border-orange-500 text-orange-600">
          <Pause className="w-3 h-3" />
          Pausada
        </Badge>
      );
    case "aviso_95":
      return (
        <Badge className="gap-1 bg-red-100 text-red-700 hover:bg-red-100">
          <AlertTriangle className="w-3 h-3" />
          95%
        </Badge>
      );
    case "aviso_80":
      return (
        <Badge className="gap-1 bg-amber-100 text-amber-700 hover:bg-amber-100">
          <AlertTriangle className="w-3 h-3" />
          80%
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary" className="gap-1">
          <Activity className="w-3 h-3" />
          Ativa
        </Badge>
      );
  }
}

function ConsumoIaPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();

  const { data: cotas = [], isLoading } = useQuery({
    queryKey: ["cotas-ia", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("loja_cotas_ia")
        .select("*, lojas(nome)")
        .eq("tenant_id", tenantId)
        .order("consumido_custo_brl", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Cota[];
    },
    enabled: !!tenantId,
    refetchInterval: 30_000,
  });

  const updateMut = useMutation({
    mutationFn: async (p: { id: string; patch: Record<string, any> }) => {
      const { error } = await (supabase as any)
        .from("loja_cotas_ia")
        .update(p.patch)
        .eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cotas-ia", tenantId] });
      toast.success("Cota atualizada");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const totalMsgs = cotas.reduce((acc, c) => acc + c.consumido_mensagens, 0);
  const totalCota = cotas.reduce((acc, c) => acc + c.cota_mensagens, 0);
  const totalCusto = cotas.reduce((acc, c) => acc + Number(c.consumido_custo_brl), 0);
  const totalTokens = cotas.reduce(
    (acc, c) => acc + c.consumido_tokens_in + c.consumido_tokens_out,
    0,
  );
  const pctPlano = totalCota > 0 ? Math.min(100, Math.round((totalMsgs / totalCota) * 100)) : 0;
  const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const { tenant } = useTenant();
  const luCfg = ((tenant?.settings as any)?.lu ?? {}) as {
    aviso_80?: boolean;
    pausar_no_limite?: boolean;
  };
  const aviso80 = luCfg.aviso_80 !== false;
  const pausarNoLimite = luCfg.pausar_no_limite !== false;
  const salvarCfg = async (a: boolean, p: boolean) => {
    if (!tenantId) return;
    const { error } = await supabase.rpc("set_lu_config" as any, {
      _tenant: tenantId,
      _aviso80: a,
      _pausar: p,
    });
    if (error) return toast.error("Não foi possível salvar: " + error.message);
    qc.invalidateQueries({ queryKey: ["tenant"] });
    toast.success("Preferência salva.");
  };

  const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const { data: serie = [] } = useQuery({
    queryKey: ["consumo-ia-dia", tenantId, inicioMes.toISOString().slice(0, 7)],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("loja_consumo_ia_dia" as any)
        .select("dia, mensagens")
        .eq("tenant_id", tenantId!)
        .gte("dia", inicioMes.toISOString().slice(0, 10));
      const porDia = new Map<number, number>();
      ((data ?? []) as any[]).forEach((r) => {
        const d = Number(String(r.dia).slice(8, 10));
        porDia.set(d, (porDia.get(d) ?? 0) + r.mensagens);
      });
      const hoje = new Date().getDate();
      return Array.from({ length: hoje }, (_, i) => porDia.get(i + 1) ?? 0);
    },
  });

  const exportar = () => {
    const linhas = [
      ["Loja", "Mensagens", "Limite de mensagens", "Custo (R$)", "Limite (R$)", "Situação"],
      ...cotas.map((c) => [
        c.lojas?.nome ?? "",
        c.consumido_mensagens,
        c.cota_mensagens,
        Number(c.consumido_custo_brl).toFixed(2),
        Number(c.cota_custo_brl).toFixed(2),
        c.status,
      ]),
    ];
    const csv = linhas
      .map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `consumo-da-lu-${new Date().toISOString().slice(0, 7)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const max = Math.max(1, ...serie);
  const W = 460;
  const H = 120;
  const pts = serie.map((v, i) => [
    serie.length <= 1 ? W / 2 : (i / (serie.length - 1)) * W,
    H - (v / max) * (H - 10) - 4,
  ]);
  const linha = pts
    .map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(" ");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Consumo da Lu"
        sub="Quanto a Lu usou e quanto custou. Sem susto no fim do mês."
        actions={
          <Button variant="outline" onClick={exportar} className="h-10 rounded-lg font-semibold">
            Exportar
          </Button>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <V2Card title="Uso neste mês">
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-[#E4E7EC] bg-[#E4E7EC]">
            {(
              [
                [
                  "Mensagens",
                  totalMsgs.toLocaleString("pt-BR"),
                  `de ${totalCota.toLocaleString("pt-BR")}`,
                ],
                ["Tokens", totalTokens.toLocaleString("pt-BR"), "entrada + saída"],
                [
                  "Custo estimado",
                  brl(totalCusto),
                  pctPlano >= 100 ? "no limite" : "dentro do plano",
                ],
              ] as [string, string, string][]
            ).map(([l, v, sub]) => (
              <div key={l} className="min-w-0 bg-white px-3.5 py-3">
                <div className="text-[13px] text-[#475467]">{l}</div>
                <div className="truncate text-lg font-semibold text-[#101828]">{v}</div>
                <div className="text-xs text-[#667085]">{sub}</div>
              </div>
            ))}
          </div>
          <div className="mt-4">
            {serie.some((v) => v > 0) ? (
              <>
                <svg
                  viewBox={`0 0 ${W} ${H + 18}`}
                  className="w-full"
                  role="img"
                  aria-label="Mensagens por dia"
                >
                  <path d={`${linha} L${W},${H} L0,${H} Z`} fill="#EEF3FF" />
                  <path d={linha} fill="none" stroke="#1A56DB" strokeWidth="2" />
                  {[1, Math.ceil(serie.length / 2), serie.length].map((d) => (
                    <text
                      key={d}
                      x={serie.length <= 1 ? W / 2 : ((d - 1) / (serie.length - 1)) * W}
                      y={H + 14}
                      fontSize="10"
                      fill="#667085"
                      textAnchor="middle"
                    >
                      {d}
                    </text>
                  ))}
                </svg>
                <p className="mt-1 text-xs text-[#667085]">Mensagens por dia, neste mês.</p>
              </>
            ) : (
              <p className="py-6 text-center text-sm text-[#667085]">
                A Lu ainda não foi usada neste mês. O gráfico aparece com o primeiro uso.
              </p>
            )}
          </div>
        </V2Card>

        <V2Card title="Limites">
          <div className="mb-1 flex justify-between text-[13px]">
            <span className="text-[#475467]">Plano de mensagens</span>
            <span className="font-semibold text-[#101828]">{pctPlano}%</span>
          </div>
          <div className="mb-4 h-2 overflow-hidden rounded-full bg-[#EAECF0]">
            <div className="h-full rounded-full bg-[#1A56DB]" style={{ width: `${pctPlano}%` }} />
          </div>
          {(
            [
              [
                "Avisar quando passar de 80%",
                "",
                aviso80,
                (v: boolean) => salvarCfg(v, pausarNoLimite),
              ],
              [
                "Pausar a Lu no limite",
                "Se desligado, continua e cobra o excedente",
                pausarNoLimite,
                (v: boolean) => salvarCfg(aviso80, v),
              ],
            ] as [string, string, boolean, (v: boolean) => void][]
          ).map(([l, sub, val, set]) => (
            <div
              key={l}
              className="flex items-center justify-between gap-3 border-t border-[#EAECF0] py-3"
            >
              <div>
                <div className="text-sm font-medium text-[#101828]">{l}</div>
                {sub && <div className="text-xs text-[#667085]">{sub}</div>}
              </div>
              <Switch checked={val} onCheckedChange={set} aria-label={l} />
            </div>
          ))}
        </V2Card>
      </div>

      <V2Card title="Consumo por loja">
        <div>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : cotas.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma loja consumiu IA este mês.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Loja</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Mensagens</TableHead>
                  <TableHead>Custo (R$)</TableHead>
                  <TableHead>Limite (R$)</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cotas.map((c) => {
                  const pctMsgs =
                    c.cota_mensagens > 0 ? (c.consumido_mensagens / c.cota_mensagens) * 100 : 0;
                  const pctCusto =
                    c.cota_custo_brl > 0
                      ? (Number(c.consumido_custo_brl) / Number(c.cota_custo_brl)) * 100
                      : 0;
                  const pct = Math.max(pctMsgs, pctCusto);
                  return (
                    <TableRow key={c.id}>
                      <TableCell className="font-bold">{c.lojas?.nome ?? "—"}</TableCell>
                      <TableCell>{statusBadge(c.status)}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {c.consumido_mensagens.toLocaleString("pt-BR")} /{" "}
                          {c.cota_mensagens.toLocaleString("pt-BR")}
                        </div>
                        <Progress value={Math.min(pct, 100)} className="h-1 mt-1" />
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        R$ {Number(c.consumido_custo_brl).toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <CotaEditor
                          cota={c}
                          onSave={(patch) => updateMut.mutate({ id: c.id, patch })}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        {c.status === "pausada_manual" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateMut.mutate({
                                id: c.id,
                                patch: {
                                  status: "ativa",
                                  bloqueada_em: null,
                                  motivo_bloqueio: null,
                                },
                              })
                            }
                          >
                            <Play className="w-3 h-3 mr-1" /> Reativar
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateMut.mutate({
                                id: c.id,
                                patch: {
                                  status: "pausada_manual",
                                  bloqueada_em: new Date().toISOString(),
                                  motivo_bloqueio: "Pausada manualmente pelo admin",
                                },
                              })
                            }
                          >
                            <Pause className="w-3 h-3 mr-1" /> Pausar
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </V2Card>
    </div>
  );
}

function CotaEditor({ cota, onSave }: { cota: Cota; onSave: (patch: Partial<Cota>) => void }) {
  const [valor, setValor] = useState(String(cota.cota_custo_brl));
  const [msgs, setMsgs] = useState(String(cota.cota_mensagens));

  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-1 items-center">
        <span className="text-xs text-muted-foreground">R$</span>
        <Input
          type="number"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onBlur={() => {
            const n = Number(valor);
            if (n !== Number(cota.cota_custo_brl) && n >= 0) {
              onSave({ cota_custo_brl: n });
            }
          }}
          className="h-7 w-20 text-xs"
        />
      </div>
      <div className="flex gap-1 items-center">
        <span className="text-xs text-muted-foreground">msgs</span>
        <Input
          type="number"
          value={msgs}
          onChange={(e) => setMsgs(e.target.value)}
          onBlur={() => {
            const n = Number(msgs);
            if (n !== cota.cota_mensagens && n >= 0) {
              onSave({ cota_mensagens: n });
            }
          }}
          className="h-7 w-20 text-xs"
        />
      </div>
    </div>
  );
}
