/**
 * VENDY360-DOC — Programa de Fidelidade
 * Arquivo: src/routes/app/fidelidade.tsx
 *
 * Configuração de pontos/cashback, extrato e engajamento.
 * Fonte de verdade: `fidelidade_movimentos` (usada pelo PDV).
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, V2Card, Pill } from "@/components/layout/v2";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import {
  Star,
  TrendingUp,
  History,
  Settings,
  Award,
  Calendar,
  RefreshCcw,
  AlertCircle,
} from "lucide-react";
import { format, subMonths, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { PlanGate } from "@/components/PlanGate";

export const Route = createFileRoute("/app/fidelidade")({
  component: () => (
    <PlanGate feature="fidelidade" featureName="Fidelidade & Recompensas">
      <FidelidadePage />
    </PlanGate>
  ),
});

type ConfigFid = {
  id?: string;
  tenant_id?: string | null;
  modo_fidelidade: "pontos" | "cashback";
  pontos_por_real: number;
  cashback_percentual: number;
  validade_dias: number;
  estorno_automatico: boolean;
};

type MovimentoRow = {
  id: string;
  cliente_id: string;
  venda_id: string | null;
  pontos: number;
  descricao: string | null;
  created_at: string;
  clientes?: { nome: string | null } | null;
};

const DEFAULT_CONFIG: ConfigFid = {
  modo_fidelidade: "pontos",
  pontos_por_real: 1,
  cashback_percentual: 5,
  validade_dias: 365,
  estorno_automatico: true,
};

function FidelidadePage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();

  // Buffer local para inputs sem lag
  const [draft, setDraft] = useState<Partial<ConfigFid>>({});

  // 1) Config
  const configQuery = useQuery({
    queryKey: ["fid-config", tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<ConfigFid> => {
      const { data, error } = await supabase
        .from("configuracoes_fidelidade")
        .select("*")
        .eq("tenant_id", tenantId!)
        .order("updated_at", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!data) return { ...DEFAULT_CONFIG, tenant_id: tenantId };
      return {
        id: data.id,
        tenant_id: data.tenant_id,
        modo_fidelidade: (data.modo_fidelidade as "pontos" | "cashback") ?? "pontos",
        pontos_por_real: Number(data.pontos_por_real ?? 1),
        cashback_percentual: Number(data.cashback_percentual ?? 5),
        validade_dias: Number(data.validade_dias ?? 365),
        estorno_automatico: (data as any).estorno_automatico ?? true,
      };
    },
  });
  const config: ConfigFid = configQuery.data ?? DEFAULT_CONFIG;
  const view: ConfigFid = { ...config, ...draft } as ConfigFid;

  // 2) Níveis
  const niveisQuery = useQuery({
    queryKey: ["fid-niveis", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("niveis_fidelidade")
        .select("*")
        .eq("tenant_id", tenantId!)
        .order("valor_minimo_acumulado", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  // 3) Extrato (fonte de verdade: fidelidade_movimentos)
  const extratoQuery = useQuery({
    queryKey: ["fid-mov", tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<MovimentoRow[]> => {
      const { data, error } = await supabase
        .from("fidelidade_movimentos")
        .select("id, cliente_id, venda_id, pontos, descricao, created_at, clientes(nome)")
        .eq("tenant_id", tenantId!)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as MovimentoRow[];
    },
  });

  // 4) Engajamento — últimos 6 meses
  const engQuery = useQuery({
    queryKey: ["fid-engajamento", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const inicio = startOfMonth(subMonths(new Date(), 5)).toISOString();
      const { data, error } = await supabase
        .from("fidelidade_movimentos")
        .select("cliente_id, pontos, created_at")
        .eq("tenant_id", tenantId!)
        .gte("created_at", inicio);
      if (error) throw error;
      return data ?? [];
    },
  });

  // Cartões do resumo "Recompensas": cupons e indicações
  const cuponsQuery = useQuery({
    queryKey: ["rec-cupons", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cupons")
        .select("id,codigo,discount_type,discount_value,status,min_purchase")
        .eq("tenant_id", tenantId!)
        .order("created_at", { ascending: false })
        .limit(4);
      if (error) throw error;
      return data ?? [];
    },
  });
  const indicQuery = useQuery({
    queryKey: ["rec-indic", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("referrals")
        .select("id,status")
        .eq("referrer_tenant_id", tenantId!);
      if (error) throw error;
      return data ?? [];
    },
  });
  const [aba, setAba] = useState("overview");

  const chartData = useMemo(() => {
    const buckets = Array.from({ length: 6 }, (_, i) => {
      const d = startOfMonth(subMonths(new Date(), 5 - i));
      return {
        key: `${d.getFullYear()}-${d.getMonth()}`,
        mes: format(d, "MMM/yy", { locale: ptBR }),
        creditos: 0,
        debitos: 0,
        saldo: 0,
        clientesAtivos: new Set<string>(),
      };
    });
    const map = new Map(buckets.map((b) => [b.key, b]));
    for (const r of engQuery.data ?? []) {
      const d = new Date(r.created_at);
      const k = `${d.getFullYear()}-${d.getMonth()}`;
      const b = map.get(k);
      if (!b) continue;
      const p = Number(r.pontos ?? 0);
      if (p >= 0) b.creditos += p;
      else b.debitos += -p;
      b.saldo += p;
      if (r.cliente_id) b.clientesAtivos.add(r.cliente_id);
    }
    return buckets.map((b) => ({
      mes: b.mes,
      creditos: b.creditos,
      debitos: b.debitos,
      saldo: b.saldo,
      clientesAtivos: b.clientesAtivos.size,
    }));
  }, [engQuery.data]);

  // Persistência de configuração
  async function saveConfig(patch: Partial<ConfigFid>) {
    if (!tenantId) return;
    const merged = { ...config, ...draft, ...patch };
    const payload: Record<string, unknown> = {
      tenant_id: tenantId,
      modo_fidelidade: merged.modo_fidelidade,
      pontos_por_real: merged.pontos_por_real,
      cashback_percentual: merged.cashback_percentual,
      validade_dias: merged.validade_dias,
      estorno_automatico: merged.estorno_automatico,
      updated_at: new Date().toISOString(),
    };
    if (config.id) payload.id = config.id;

    const { error } = await supabase
      .from("configuracoes_fidelidade")
      .upsert(payload, { onConflict: "id" });

    if (error) {
      console.error("[fidelidade] saveConfig", error);
      toast.error("Erro ao salvar configuração");
      return;
    }
    toast.success("Configuração salva");
    setDraft({});
    qc.invalidateQueries({ queryKey: ["fid-config", tenantId] });
  }

  const modo = view.modo_fidelidade;
  const unidade = modo === "pontos" ? "pts" : "R$";

  const loadingAll = configQuery.isLoading || niveisQuery.isLoading;
  const anyError = configQuery.error || niveisQuery.error || extratoQuery.error || engQuery.error;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Recompensas"
        sub="Pontos, cupons, indicações e brinde: tudo que faz a cliente voltar."
        actions={
          <Button asChild className="h-10 rounded-lg text-white" style={{ background: "#1A56DB" }}>
            <Link to="/app/cupons" search={{ segmento_id: undefined }}>
              Novo cupom
            </Link>
          </Button>
        }
      />

      {anyError && (
        <div className="flex items-center gap-2 p-3 border rounded-lg bg-red-50 text-red-700 text-sm">
          <AlertCircle className="h-4 w-4" />
          Erro ao carregar dados de fidelidade. Verifique sua conexão e tente novamente.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <div className="space-y-4">
          <V2Card title="Pontos">
            <dl className="text-sm">
              {[
                [
                  "Ganha",
                  modo === "pontos"
                    ? `${view.pontos_por_real} ponto${Number(view.pontos_por_real) === 1 ? "" : "s"} a cada R$ 1,00`
                    : `${view.cashback_percentual}% de cashback`,
                ],
                ["Expiram em", `${Math.max(1, Math.round(Number(view.validade_dias) / 30))} meses`],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between py-2 border-b border-[#EAECF0] last:border-0"
                >
                  <dt className="text-[#667085]">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <Button
              variant="outline"
              className="h-10 rounded-lg mt-3"
              onClick={() => {
                setAba("config");
                document.getElementById("rec-detalhes")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Mudar regras
            </Button>
          </V2Card>

          <V2Card
            title="Cupons"
            right={
              <Link to="/app/cupons" search={{ segmento_id: undefined }} className="text-[#1A44B4]">
                Ver todos
              </Link>
            }
          >
            {(cuponsQuery.data ?? []).length === 0 ? (
              <p className="text-sm text-[#667085] py-4 text-center">Nenhum cupom criado ainda.</p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {(cuponsQuery.data ?? []).map((c: any) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2.5 px-3 py-2.5 border border-dashed border-[#98A2B3] rounded-lg text-sm"
                  >
                    <b>{c.codigo}</b>
                    <span className="text-[#475467] truncate">
                      {c.discount_type === "percentage"
                        ? `${Number(c.discount_value)}% de desconto`
                        : `R$ ${(Number(c.discount_value) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} de desconto`}
                    </span>
                    <Pill tone={c.status === "active" ? "green" : "gray"}>
                      {c.status === "active"
                        ? "Ativo"
                        : c.status === "paused"
                          ? "Pausado"
                          : "Acabou"}
                    </Pill>
                  </div>
                ))}
              </div>
            )}
          </V2Card>
        </div>

        <div className="space-y-4">
          <V2Card
            title="Indicações"
            right={
              <Link to="/app/indicacoes" className="text-[#1A44B4]">
                Abrir
              </Link>
            }
          >
            <dl className="text-sm">
              {[
                ["Indicações recebidas", String((indicQuery.data ?? []).length)],
                [
                  "Viraram clientes",
                  String(
                    (indicQuery.data ?? []).filter((r: any) =>
                      ["converted", "rewarded"].includes(r.status),
                    ).length,
                  ),
                ],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between py-2 border-b border-[#EAECF0] last:border-0"
                >
                  <dt className="text-[#667085]">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </V2Card>

          <V2Card title="Brinde por meta" right={<Pill tone="gray">Em breve</Pill>}>
            <p className="text-sm text-[#475467]">
              Em breve: compras acima de um valor ganham um brinde automaticamente, com o custo de
              cada brinde calculado para você.
            </p>
          </V2Card>
        </div>
      </div>

      <V2Card title="Pontos em detalhe">
        <div id="rec-detalhes" />
        <Tabs value={aba} onValueChange={setAba} className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="config">Configurações</TabsTrigger>
            <TabsTrigger value="history">Extrato Geral</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {loadingAll ? (
                <div className="col-span-full text-sm text-muted-foreground">
                  Carregando níveis…
                </div>
              ) : (niveisQuery.data ?? []).length === 0 ? (
                <div className="col-span-full text-sm text-muted-foreground">
                  Nenhum nível cadastrado. Cadastre níveis para segmentar seus clientes.
                </div>
              ) : (
                (niveisQuery.data ?? []).map((nivel: any) => (
                  <Card key={nivel.id} className="relative overflow-hidden">
                    <div
                      className="absolute top-0 left-0 w-full h-1"
                      style={{ backgroundColor: nivel.cor }}
                    />
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg flex items-center justify-between">
                        {nivel.nome}
                        <Star className="h-4 w-4" style={{ color: nivel.cor, fill: nivel.cor }} />
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">
                        R$ {Number(nivel.valor_minimo_acumulado ?? 0).toLocaleString("pt-BR")}
                      </p>
                      <p className="text-xs text-muted-foreground">Gasto mínimo para atingir</p>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-primary">
                    <TrendingUp className="h-5 w-5" />
                    Engajamento — últimos 6 meses
                  </CardTitle>
                  <CardDescription>
                    {modo === "pontos" ? "Pontos" : "Cashback (centavos)"} creditados/debitados por
                    mês
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  {engQuery.isLoading ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                      Carregando…
                    </div>
                  ) : chartData.every((d) => d.creditos === 0 && d.debitos === 0) ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                      Ainda não há movimentações de fidelidade no período.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                        <XAxis
                          dataKey="mes"
                          tick={{ fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{ borderRadius: 12, fontSize: 12 }}
                          formatter={(v: number, name: string) =>
                            name === "clientesAtivos"
                              ? [`${v} cliente(s)`, "Clientes ativos"]
                              : [`${v.toLocaleString("pt-BR")} ${unidade}`, name]
                          }
                        />
                        <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
                        <Bar
                          dataKey="creditos"
                          name="Créditos"
                          fill="#16a34a"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="debitos"
                          name="Débitos"
                          fill="#dc2626"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="clientesAtivos"
                          name="Clientes ativos"
                          fill="#1A56DB"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Atividade Recente
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {extratoQuery.isLoading ? (
                    <p className="text-sm text-muted-foreground">Carregando…</p>
                  ) : (extratoQuery.data ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhuma movimentação ainda.</p>
                  ) : (
                    <div className="space-y-4">
                      {(extratoQuery.data ?? []).slice(0, 5).map((item) => (
                        <div
                          key={item.id}
                          className="flex justify-between items-center border-b pb-2 last:border-0"
                        >
                          <div>
                            <p className="font-medium">{item.clientes?.nome ?? "Cliente"}</p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(item.created_at), "dd MMM HH:mm", { locale: ptBR })}
                            </p>
                          </div>
                          <div
                            className={`font-bold ${item.pontos >= 0 ? "text-green-600" : "text-red-600"}`}
                          >
                            {item.pontos >= 0 ? "+" : ""}
                            {item.pontos}
                            <span className="text-[10px] ml-1 uppercase">{unidade}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="config">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Regras de Pontuação
                </CardTitle>
                <CardDescription>
                  Defina como seus clientes ganham e perdem benefícios.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Modo de Fidelidade</Label>
                      <Select
                        value={view.modo_fidelidade}
                        onValueChange={(val) =>
                          saveConfig({ modo_fidelidade: val as "pontos" | "cashback" })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pontos">Pontos (Ex: R$ 1 = 1 Ponto)</SelectItem>
                          <SelectItem value="cashback">Cashback (Ex: 5% do valor)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {view.modo_fidelidade === "pontos" ? (
                      <div className="space-y-2">
                        <Label>Pontos por cada R$ 1,00 gasto</Label>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            value={view.pontos_por_real}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                pontos_por_real: parseFloat(e.target.value) || 0,
                              })
                            }
                          />
                          <Button variant="outline" size="icon" onClick={() => saveConfig({})}>
                            <RefreshCcw className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Label>Percentual de Cashback (%)</Label>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={view.cashback_percentual}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                cashback_percentual: parseFloat(e.target.value) || 0,
                              })
                            }
                          />
                          <Button variant="outline" size="icon" onClick={() => saveConfig({})}>
                            <RefreshCcw className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Validade (Dias)
                      </Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min="1"
                          value={view.validade_dias}
                          onChange={(e) =>
                            setDraft({ ...draft, validade_dias: parseInt(e.target.value) || 365 })
                          }
                        />
                        <Button variant="outline" size="icon" onClick={() => saveConfig({})}>
                          <RefreshCcw className="h-4 w-4" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Pontos expiram automaticamente após este período.
                      </p>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                      <div className="space-y-0.5">
                        <Label>Estorno Automático</Label>
                        <p className="text-xs text-muted-foreground">
                          Remover pontos/cashback quando a venda for cancelada.
                        </p>
                      </div>
                      <Switch
                        checked={view.estorno_automatico}
                        onCheckedChange={(v) => saveConfig({ estorno_automatico: v })}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Histórico Completo</CardTitle>
                <CardDescription>Movimentos de fidelidade gerados pelas vendas.</CardDescription>
              </CardHeader>
              <CardContent>
                {extratoQuery.isLoading ? (
                  <p className="text-sm text-muted-foreground">Carregando…</p>
                ) : (extratoQuery.data ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma movimentação ainda.</p>
                ) : (
                  <div className="relative overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase bg-muted">
                        <tr>
                          <th className="px-6 py-3">Data</th>
                          <th className="px-6 py-3">Cliente</th>
                          <th className="px-6 py-3">Tipo</th>
                          <th className="px-6 py-3">Valor</th>
                          <th className="px-6 py-3">Descrição</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(extratoQuery.data ?? []).map((item) => {
                          const credito = item.pontos >= 0;
                          return (
                            <tr key={item.id} className="border-b">
                              <td className="px-6 py-4">
                                {format(new Date(item.created_at), "dd/MM/yyyy HH:mm")}
                              </td>
                              <td className="px-6 py-4 font-medium">
                                {item.clientes?.nome ?? "—"}
                              </td>
                              <td className="px-6 py-4">
                                <span
                                  className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                                    credito
                                      ? "bg-green-100 text-green-700"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {credito ? "crédito" : "débito"}
                                </span>
                              </td>
                              <td className="px-6 py-4 font-bold">
                                {credito ? "+" : ""}
                                {item.pontos} {unidade}
                              </td>
                              <td className="px-6 py-4 text-muted-foreground">
                                {item.descricao ?? "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </V2Card>
    </div>
  );
}
