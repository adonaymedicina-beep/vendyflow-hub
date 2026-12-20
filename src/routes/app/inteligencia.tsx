/**
 * VENDY360 — Inteligência de negócio (indicadores, clientes, estoque, caixa)
 */
import { PageHeader } from "@/components/layout/v2";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { formatBRL } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/app/inteligencia")({ component: InteligenciaPage });

/* eslint-disable @typescript-eslint/no-explicit-any */
const iso = (d: Date) => d.toISOString().slice(0, 10);

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-xl font-semibold">{value}</div>
        {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
      </CardContent>
    </Card>
  );
}
function Tabela({
  titulo,
  cols,
  rows,
}: {
  titulo: string;
  cols: string[];
  rows: (string | number)[][];
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{titulo}</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sem dados suficientes ainda.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                {cols.map((c) => (
                  <th key={c} className="py-1 pr-3 font-normal">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t">
                  {r.map((c, j) => (
                    <td key={j} className="py-1.5 pr-3">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}
const pct = (v: number | null | undefined) => (v == null ? "—" : `${v}%`);

function InteligenciaPage() {
  const { tenantId } = useTenant();
  const [dias, setDias] = useState("30");
  const [de, ate] = useMemo(() => {
    const a = new Date();
    const d = new Date();
    d.setDate(d.getDate() - Number(dias));
    return [iso(d), iso(a)];
  }, [dias]);

  const q = (key: string, fn: string, args: Record<string, unknown>) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useQuery({
      queryKey: [key, tenantId, de, ate],
      enabled: !!tenantId,
      queryFn: async () => {
        const { data, error } = await (supabase.rpc as any)(fn, args);
        if (error) throw error;
        return data as any;
      },
    });
  const ind = q("bi-ind", "bi_indicadores", { _tenant: tenantId, _de: de, _ate: ate });
  const cli = q("bi-cli", "bi_clientes", { _tenant: tenantId });
  const est = q("bi-est", "bi_estoque", { _tenant: tenantId });
  const cx = q("bi-cx", "bi_fluxo_caixa", { _tenant: tenantId });
  const hoje = new Date();
  const inicioMes = iso(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
  const mes = useQuery({
    queryKey: ["bi-mes", tenantId, inicioMes, iso(hoje)],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("bi_indicadores", {
        _tenant: tenantId,
        _de: inicioMes,
        _ate: iso(hoje),
      });
      if (error) throw error;
      return data as any;
    },
  });
  const diasNoMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
  const diasPassados = hoje.getDate();
  const receitaMes = Number(mes.data?.receita ?? 0);
  const porDia = diasPassados > 0 ? receitaMes / diasPassados : 0;
  const projecao = Math.round(porDia * diasNoMes);
  const i = ind.data;
  const c = cli.data;
  const e = est.data;
  const f = cx.data;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Análises de vendas"
        sub="Indicadores que mostram onde está o dinheiro e onde ele está escapando."
        actions={
          <Select value={dias} onValueChange={setDias}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <Tabs defaultValue="indicadores">
        <TabsList className="h-11 flex-wrap justify-start rounded-none border-b border-[#E4E7EC] bg-transparent p-0">
          <TabsTrigger
            value="indicadores"
            className="rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            Indicadores
          </TabsTrigger>
          <TabsTrigger
            value="clientes"
            className="rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            Clientes
          </TabsTrigger>
          <TabsTrigger
            value="estoque"
            className="rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            Estoque e dinheiro parado
          </TabsTrigger>
          <TabsTrigger
            value="caixa"
            className="rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            Caixa 30 dias
          </TabsTrigger>
          <TabsTrigger
            value="previsao"
            className="rounded-none border-b-2 border-transparent px-4 font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            Previsão
          </TabsTrigger>
        </TabsList>

        <TabsContent value="indicadores" className="space-y-3">
          {i && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Kpi label="Faturamento" value={formatBRL(i.receita)} hint={`${i.vendas} vendas`} />
                <Kpi
                  label="Ticket médio"
                  value={formatBRL(i.ticket_medio)}
                  hint={`${i.itens_por_venda} itens por venda`}
                />
                <Kpi
                  label="Margem bruta"
                  value={pct(i.margem_bruta_pct)}
                  hint={`líquida (após taxas): ${pct(i.margem_liquida_pct)}`}
                />
                <Kpi label="Taxas de maquininha" value={formatBRL(i.taxas_maquininha)} />
                <Kpi
                  label="Recompra em 60 dias"
                  value={pct(i.recompra_60d?.pct)}
                  hint={`${i.recompra_60d?.voltaram ?? 0} de ${i.recompra_60d?.coorte ?? 0} clientes`}
                />
                <Kpi label="Lucro médio por cliente (LTV)" value={formatBRL(i.ltv_medio_margem)} />
                <Kpi
                  label="Giro do estoque (90d)"
                  value={i.giro_90d ?? "—"}
                  hint={i.cobertura_dias ? `cobertura de ${i.cobertura_dias} dias` : undefined}
                />
                <Kpi
                  label="Inadimplência do crediário"
                  value={pct(i.crediario?.inadimplencia_pct)}
                  hint={`carteira ${formatBRL(i.crediario?.carteira)}`}
                />
                <Kpi
                  label="Cupons usados"
                  value={String(i.cupons?.usos ?? 0)}
                  hint={`desconto ${formatBRL(i.cupons?.desconto)}`}
                />
                <Kpi
                  label="Conversão Lu Bot (7d)"
                  value={
                    i.conversao_whatsapp?.conversas
                      ? `${Math.round((i.conversao_whatsapp.compraram_7d * 100) / i.conversao_whatsapp.conversas)}%`
                      : "—"
                  }
                  hint={`${i.conversao_whatsapp?.conversas ?? 0} conversas`}
                />
                <Kpi label="NPS médio" value={String(i.nps_medio || "—")} />
                <Kpi label="CSAT médio" value={String(i.csat_medio || "—")} />
              </div>
              <Tabela
                titulo="Margem por categoria"
                cols={["Categoria", "Receita", "Custo", "Margem"]}
                rows={(i.margem_por_categoria ?? []).map((x: any) => [
                  x.categoria,
                  formatBRL(x.receita),
                  formatBRL(x.custo),
                  pct(x.margem_pct),
                ])}
              />
              <Tabela
                titulo="Retorno de cada régua automática"
                cols={["Régua", "Envios", "Compraram em 7 dias", "Receita"]}
                rows={(i.receita_por_regua ?? []).map((x: any) => [
                  x.gatilho,
                  x.envios,
                  x.compraram_7d,
                  formatBRL(x.receita),
                ])}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="clientes" className="space-y-3">
          {c && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Kpi
                  label="Base de clientes"
                  value={String(c.base_total)}
                  hint={`${c.com_compra} já compraram`}
                />
                <Kpi label="Ativos (90 dias)" value={String(c.ativos_90d)} />
                <Kpi label="Novos (30 dias)" value={String(c.novos_30d)} />
                <Kpi label="Sem WhatsApp" value={String(c.whatsapp_sem_cadastro)} />
              </div>
              <Tabela
                titulo="Por segmento"
                cols={["Segmento", "Clientes", "Receita", "Ticket"]}
                rows={(c.por_segmento ?? []).map((x: any) => [
                  x.segmento,
                  x.clientes,
                  formatBRL(x.receita),
                  formatBRL(x.ticket),
                ])}
              />
              <Tabela
                titulo="Clientes em risco de sumir"
                cols={["Cliente", "Dias sem comprar", "Total comprado"]}
                rows={(c.em_risco ?? []).map((x: any) => [
                  x.nome,
                  x.dias_sem_comprar,
                  formatBRL(x.total_compras),
                ])}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="estoque" className="space-y-3">
          {e && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <Kpi label="Dinheiro em estoque (custo)" value={formatBRL(e.capital_estoque)} />
                <Kpi
                  label="Histórico de vendas"
                  value={`${e.dias_historico} dias`}
                  hint={
                    e.dias_historico < 30
                      ? "previsões ficam melhores com mais histórico"
                      : undefined
                  }
                />
              </div>
              <Tabela
                titulo="Parado há 90 dias ou mais"
                cols={["Produto", "Unidades", "Custo parado", "Dias sem vender"]}
                rows={(e.parado ?? []).map((x: any) => [
                  x.nome,
                  x.unidades,
                  formatBRL(x.valor_custo),
                  x.dias_sem_venda,
                ])}
              />
              <Tabela
                titulo="Vai acabar em até 3 semanas"
                cols={["Produto", "Variação", "Estoque", "Dias de cobertura"]}
                rows={(e.cobertura ?? []).map((x: any) => [
                  x.produto,
                  [x.tamanho, x.cor].filter(Boolean).join(" / "),
                  x.estoque,
                  x.dias_cobertura,
                ])}
              />
              <Tabela
                titulo="Previsão de demanda — próximas 4 semanas"
                cols={["Produto", "Média semanal", "Previsão", "Estoque", "Sugestão de compra"]}
                rows={(e.previsao_demanda ?? []).map((x: any) => [
                  x.nome,
                  x.media_semanal,
                  x.previsao_4_semanas,
                  x.estoque,
                  x.sugestao_compra,
                ])}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="previsao" className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Kpi
              label="Vendido no mês até hoje"
              value={formatBRL(receitaMes)}
              hint={`${diasPassados} de ${diasNoMes} dias`}
            />
            <Kpi label="Média por dia no mês" value={formatBRL(Math.round(porDia))} />
            <Kpi
              label="Projeção para fechar o mês"
              value={formatBRL(projecao)}
              hint="mantendo o ritmo atual"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            A projeção é uma conta simples (média por dia × dias do mês). Não considera feriados,
            promoções nem sazonalidade.
          </p>
        </TabsContent>

        <TabsContent value="caixa" className="space-y-3">
          {f && (
            <>
              <Kpi
                label="Média de vendas por dia (30d)"
                value={formatBRL(f.media_vendas_dia_30d)}
              />
              <Tabela
                titulo="Entradas e saídas previstas (crediário e contas lançadas)"
                cols={["Dia", "Entradas", "Saídas", "Saldo acumulado"]}
                rows={(f.dias ?? [])
                  .filter((d: any) => d.entradas > 0 || d.saidas > 0)
                  .map((d: any) => [
                    new Date(d.dia).toLocaleDateString("pt-BR"),
                    formatBRL(d.entradas),
                    formatBRL(d.saidas),
                    formatBRL(d.saldo_acumulado),
                  ])}
              />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
