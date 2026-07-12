/**
 * VENDY360-DOC — Admin — Consumo de IA
 * Arquivo: src/routes/app/admin.consumo-ia.tsx
 *
 * Visão administrativa do consumo de tokens IA por tenant.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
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
  const totalCusto = cotas.reduce((acc, c) => acc + Number(c.consumido_custo_brl), 0);
  const totalLojasBloqueadas = cotas.filter(
    (c) => c.status === "bloqueada" || c.status === "pausada_manual",
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight">Consumo de IA</h1>
        <p className="text-sm text-muted-foreground font-medium">
          Monitore o gasto da Lu-Bot por loja e configure limites para não ter prejuízo.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-primary" /> Mensagens (mês)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">{totalMsgs.toLocaleString("pt-BR")}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Coins className="w-4 h-4 text-primary" /> Custo Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">
              R${" "}
              {totalCusto.toLocaleString("pt-BR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Ban className="w-4 h-4 text-destructive" /> Lojas Bloqueadas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">{totalLojasBloqueadas}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" /> Consumo por Loja
          </CardTitle>
        </CardHeader>
        <CardContent>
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
        </CardContent>
      </Card>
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
