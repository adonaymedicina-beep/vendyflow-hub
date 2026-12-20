/**
 * VENDY360 — Análises (Vendas, Clientes, Estoque, Previsão) no desenho das pranchas.
 * Dados: RPCs bi_* + consultas diretas somente-leitura (vendas, itens, clientes).
 */
import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { formatBRL as brl } from "@/lib/format";

const formatBRL = (c: number | null | undefined) => brl(c ?? 0).replace(/,00$/, "");
import { PageHeader, StatStrip, V2Card, Pill, GridTable } from "@/components/layout/v2";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/* eslint-disable @typescript-eslint/no-explicit-any */
const iso = (d: Date) => d.toISOString().slice(0, 10);
const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function useRpc(key: string, fn: string, args: Record<string, unknown>, enabled = true) {
  const { tenantId } = useTenant();
  return useQuery({
    queryKey: [key, tenantId, JSON.stringify(args)],
    enabled: !!tenantId && enabled,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)(fn, { _tenant: tenantId, ...args });
      if (error) throw error;
      return data as any;
    },
  });
}

/** Vendas não canceladas desde `desde` (paginado, no máximo 10 mil linhas). */
function useVendas(desde: string) {
  const { tenantId } = useTenant();
  return useQuery({
    queryKey: ["an-vendas", tenantId, desde],
    enabled: !!tenantId,
    queryFn: async () => {
      const out: { created_at: string; total: number; cliente_id: string | null }[] = [];
      for (let p = 0; p < 10; p++) {
        const { data, error } = await supabase
          .from("vendas")
          .select("created_at,total,cliente_id")
          .eq("tenant_id", tenantId!)
          .neq("status", "cancelada")
          .gte("created_at", desde)
          .order("created_at", { ascending: true })
          .range(p * 1000, p * 1000 + 999);
        if (error) throw error;
        out.push(...((data ?? []) as any[]));
        if (!data || data.length < 1000) break;
      }
      return out;
    },
  });
}

function mesesAtras(n: number) {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  d.setDate(1);
  return iso(d);
}

export function AnaliseShell({
  title,
  sub,
  children,
  periodo,
}: {
  title: string;
  sub: string;
  children: ReactNode;
  periodo?: { value: string; onChange: (v: string) => void };
}) {
  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        sub={sub}
        actions={
          periodo && (
            <Select value={periodo.value} onValueChange={periodo.onChange}>
              <SelectTrigger className="h-10 w-44 rounded-lg border-[#D0D5DD] bg-white font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Últimos 7 dias</SelectItem>
                <SelectItem value="30">Últimos 30 dias</SelectItem>
                <SelectItem value="90">Últimos 90 dias</SelectItem>
              </SelectContent>
            </Select>
          )
        }
      />
      {children}
    </div>
  );
}

function Vazio({ children }: { children: ReactNode }) {
  return <p className="py-4 text-sm text-[#667085]">{children}</p>;
}

function Barras({
  itens,
  destaque,
  alt = 120,
}: {
  itens: { rotulo: string; valor: number }[];
  destaque?: number;
  alt?: number;
}) {
  const max = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <div className="flex items-end gap-3" style={{ height: alt + 22 }}>
      {itens.map((it, idx) => (
        <div key={it.rotulo} className="flex flex-1 flex-col items-center justify-end gap-1.5">
          <div
            className="w-full rounded-t"
            style={{
              height: Math.max(4, (it.valor / max) * alt),
              background: idx === destaque ? "#1A56DB" : "#B2CCFF",
            }}
            title={String(it.valor)}
          />
          <span className="text-[11px] text-[#667085]">{it.rotulo}</span>
        </div>
      ))}
    </div>
  );
}

function BarraH({
  rotulo,
  valor,
  texto,
  cor,
}: {
  rotulo: string;
  valor: number;
  texto: string;
  cor: string;
}) {
  return (
    <div className="grid grid-cols-[90px_1fr_52px] items-center gap-3 py-1.5 text-sm">
      <span className="truncate text-[#101828]">{rotulo}</span>
      <div className="h-2 rounded-full bg-[#EAECF0]">
        <div
          className="h-2 rounded-full"
          style={{ width: `${Math.max(2, Math.min(100, valor))}%`, background: cor }}
        />
      </div>
      <b className="text-right tabular-nums text-[#101828]">{texto}</b>
    </div>
  );
}

/* ───────────── VENDAS ───────────── */
export function VendasView() {
  const [dias, setDias] = useState("30");
  const [de, ate] = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - Number(dias));
    return [iso(d), iso(new Date())];
  }, [dias]);
  const ind = useRpc("bi-ind", "bi_indicadores", { _de: de, _ate: ate });
  const cli = useRpc("bi-cli", "bi_clientes", {});
  const est = useRpc("bi-est", "bi_estoque", {});
  const desde = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 56);
    return iso(d);
  }, []);
  const vendas = useVendas(desde);

  const i = ind.data;
  const porDia = useMemo(() => {
    const soma = Array(7).fill(0);
    for (const v of vendas.data ?? [])
      soma[new Date(v.created_at).getDay()] += Number(v.total) || 0;
    const ordem = [1, 2, 3, 4, 5, 6, 0];
    return ordem.map((d) => ({ rotulo: DIAS[d], valor: Math.round(soma[d] / 8 / 100) }));
  }, [vendas.data]);
  const melhorDia = porDia.reduce((b, x, k) => (x.valor > (porDia[b]?.valor ?? 0) ? k : b), 0);
  const parados = ((est.data?.parado ?? []) as any[]).reduce(
    (s, x) => s + Number(x.unidades || 0),
    0,
  );
  const cats = ((i?.margem_por_categoria ?? []) as any[]).slice(0, 6);
  const reguas = (i?.receita_por_regua ?? []) as any[];
  const acabar = ((est.data?.cobertura ?? []) as any[]).slice(0, 4);

  return (
    <AnaliseShell
      title="Análises"
      sub="O que está funcionando e onde está o dinheiro parado."
      periodo={{ value: dias, onChange: setDias }}
    >
      <StatStrip
        items={[
          ["Faturamento", formatBRL(i?.receita ?? 0), `${i?.vendas ?? 0} vendas`],
          [
            "Ticket médio",
            formatBRL(i?.ticket_medio ?? 0),
            `${i?.itens_por_venda ?? 0} itens por venda`,
          ],
          ["Clientes novas", String(cli.data?.novos_30d ?? 0), "nos últimos 30 dias"],
          [
            "Dinheiro parado",
            formatBRL(est.data?.capital_estoque ?? 0),
            `${parados} peças sem girar`,
          ],
        ]}
      />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <V2Card title="Margem por categoria" right="depois do custo e das taxas">
          {cats.length === 0 ? (
            <Vazio>Sem vendas no período para calcular margem.</Vazio>
          ) : (
            cats.map((c: any) => (
              <BarraH
                key={c.categoria}
                rotulo={c.categoria}
                valor={Number(c.margem_pct ?? 0)}
                texto={`${Math.round(c.margem_pct ?? 0)}%`}
                cor={
                  Number(c.margem_pct) >= 45
                    ? "#12B76A"
                    : Number(c.margem_pct) >= 35
                      ? "#1A56DB"
                      : "#F79009"
                }
              />
            ))
          )}
        </V2Card>
        <V2Card title="Vendas por dia da semana" right="média de 8 semanas">
          {(vendas.data ?? []).length === 0 ? (
            <Vazio>Ainda não há vendas nas últimas 8 semanas.</Vazio>
          ) : (
            <Barras itens={porDia} destaque={melhorDia} />
          )}
        </V2Card>
        <V2Card title="Retorno das mensagens automáticas" right="últimos 30 dias">
          <GridTable
            cols={[
              ["Mensagem", "1.4fr"],
              ["Envios", "1fr"],
              ["Vendas geradas", "1.2fr"],
            ]}
            empty="Nenhuma mensagem automática enviada no período."
            rows={reguas.map((r: any, k: number) => ({
              key: String(k),
              cells: [
                <span>
                  {String(r.gatilho ?? "")
                    .replace(/_/g, " ")
                    .replace(/^./, (c) => c.toUpperCase())}
                </span>,
                <span>{r.envios} enviadas</span>,
                <b>{formatBRL(r.receita)}</b>,
              ],
            }))}
          />
        </V2Card>
        <V2Card title="Peças que vão acabar" right="em até 3 semanas">
          {acabar.length === 0 ? (
            <Vazio>Nenhuma peça com risco de acabar nas próximas 3 semanas.</Vazio>
          ) : (
            acabar.map((x: any, k: number) => (
              <div
                key={k}
                className="flex items-center justify-between gap-2 border-b border-[#EAECF0] py-2.5 text-sm last:border-0"
              >
                <span className="truncate text-[#101828]">
                  {x.produto}
                  {[x.tamanho, x.cor].filter(Boolean).length > 0 &&
                    ` · ${[x.tamanho, x.cor].filter(Boolean).join(" / ")}`}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-[#475467]">{x.dias_cobertura} dias</span>
                  <Pill
                    tone={
                      x.dias_cobertura <= 14 ? "red" : x.dias_cobertura <= 18 ? "amber" : "blue"
                    }
                  >
                    {x.dias_cobertura <= 14
                      ? "Repor já"
                      : x.dias_cobertura <= 18
                        ? "Repor"
                        : "Acompanhar"}
                  </Pill>
                </span>
              </div>
            ))
          )}
        </V2Card>
      </div>
      {i && (
        <V2Card title="Mais indicadores" right="no período">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-4">
            {(
              [
                ["Margem bruta", i.margem_bruta_pct == null ? "—" : `${i.margem_bruta_pct}%`],
                ["Margem líquida", i.margem_liquida_pct == null ? "—" : `${i.margem_liquida_pct}%`],
                ["Taxas de maquininha", formatBRL(i.taxas_maquininha)],
                [
                  "Recompra em 60 dias",
                  i.recompra_60d?.pct == null ? "—" : `${i.recompra_60d.pct}%`,
                ],
                ["Lucro médio por cliente", formatBRL(i.ltv_medio_margem)],
                ["Giro do estoque (90d)", String(i.giro_90d ?? "—")],
                [
                  "Inadimplência do crediário",
                  i.crediario?.inadimplencia_pct == null
                    ? "—"
                    : `${i.crediario.inadimplencia_pct}%`,
                ],
                ["Cupons usados", String(i.cupons?.usos ?? 0)],
                ["NPS médio", String(i.nps_medio || "—")],
                ["CSAT médio", String(i.csat_medio || "—")],
              ] as [string, string][]
            ).map(([l, v]) => (
              <div key={l}>
                <div className="text-xs text-[#667085]">{l}</div>
                <div className="text-[15px] font-semibold text-[#101828]">{v}</div>
              </div>
            ))}
          </div>
        </V2Card>
      )}
    </AnaliseShell>
  );
}

/* ───────────── CLIENTES ───────────── */
export function ClientesView() {
  const { tenantId } = useTenant();
  const desde = useMemo(() => mesesAtras(12), []);
  const vendas = useVendas(desde);
  const cli = useRpc("bi-cli", "bi_clientes", {});

  const { porCliente, jornada, novas, recorrentes, voltaram } = useMemo(() => {
    const mapa = new Map<string, { n: number; total: number; primeira: string }>();
    for (const v of vendas.data ?? []) {
      if (!v.cliente_id) continue;
      const m = mapa.get(v.cliente_id) ?? { n: 0, total: 0, primeira: v.created_at };
      m.n += 1;
      m.total += Number(v.total) || 0;
      mapa.set(v.cliente_id, m);
    }
    const arr = [...mapa.entries()].map(([id, m]) => ({ id, ...m }));
    const base = arr.length;
    const j = [1, 2, 3, 4, 5].map((k) => ({
      rotulo: `${k}ª`,
      valor: base ? Math.round((arr.filter((a) => a.n >= k).length * 100) / base) : 0,
    }));
    const compraramUma = arr.filter((a) => a.n >= 1).length;
    const v2 = arr.filter((a) => a.n >= 2).length;
    const rec = arr.filter((a) => a.n >= 2).length;
    return {
      porCliente: arr.sort((a, b) => b.total - a.total).slice(0, 5),
      jornada: j,
      novas: base ? Math.round(((base - rec) * 100) / base) : 0,
      recorrentes: base ? Math.round((rec * 100) / base) : 0,
      voltaram: compraramUma ? Math.round((v2 * 100) / compraramUma) : 0,
    };
  }, [vendas.data]);

  const ids = porCliente.map((p) => p.id);
  const nomes = useQuery({
    queryKey: ["an-nomes", tenantId, ids.join(",")],
    enabled: !!tenantId && ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("id,nome")
        .eq("tenant_id", tenantId!)
        .in("id", ids);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((c: any) => [c.id, c.nome as string]));
    },
  });
  const c = cli.data;
  const temDados = (vendas.data ?? []).some((v) => v.cliente_id);

  return (
    <AnaliseShell
      title="Análises de clientes"
      sub="Quem volta, quem some e quem mais vale para a loja."
    >
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <V2Card title="Quem compra de novo" right="% que chega em cada compra">
            {!temDados ? (
              <Vazio>Ainda não há vendas com cliente identificado.</Vazio>
            ) : (
              <>
                <Barras itens={jornada} destaque={1} />
                <p className="mt-3 text-[13px] text-[#667085]">
                  Das clientes que compraram uma vez, {voltaram}% voltaram.
                </p>
              </>
            )}
          </V2Card>
          <V2Card title="Novas × recorrentes">
            <BarraH
              rotulo="Recorrentes"
              valor={recorrentes}
              texto={`${recorrentes}%`}
              cor="#1A56DB"
            />
            <BarraH rotulo="Novas" valor={novas} texto={`${novas}%`} cor="#B2CCFF" />
          </V2Card>
        </div>
        <V2Card title="Melhores clientes" right="12 meses">
          <GridTable
            cols={[
              ["Cliente", "1.3fr"],
              ["Gasto", "1fr"],
              ["Compras", "0.8fr"],
            ]}
            empty="Ainda não há compras com cliente identificado."
            rows={porCliente.map((p) => ({
              key: p.id,
              cells: [
                <span className="font-medium text-[#101828]">
                  {nomes.data?.[p.id] ?? "Cliente"}
                </span>,
                <span>{formatBRL(p.total)}</span>,
                <span>{p.n}</span>,
              ],
            }))}
          />
        </V2Card>
      </div>
      {c && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <V2Card title="Por segmento">
            <GridTable
              cols={[
                ["Segmento", "1.2fr"],
                ["Clientes", "1fr"],
                ["Receita", "1fr"],
                ["Ticket", "1fr"],
              ]}
              empty="Sem dados suficientes ainda."
              rows={((c.por_segmento ?? []) as any[]).map((x, k) => ({
                key: String(k),
                cells: [
                  <span className="font-medium">{x.segmento}</span>,
                  <span>{x.clientes}</span>,
                  <span>{formatBRL(x.receita)}</span>,
                  <span>{formatBRL(x.ticket)}</span>,
                ],
              }))}
            />
          </V2Card>
          <V2Card title="Clientes em risco de sumir">
            <GridTable
              cols={[
                ["Cliente", "1.2fr"],
                ["Sem comprar", "1fr"],
                ["Total comprado", "1.1fr"],
              ]}
              empty="Nenhuma cliente em risco agora."
              rows={((c.em_risco ?? []) as any[]).map((x, k) => ({
                key: String(k),
                cells: [
                  <span className="font-medium">{x.nome}</span>,
                  <span>{x.dias_sem_comprar} dias</span>,
                  <span>{formatBRL(x.total_compras)}</span>,
                ],
              }))}
            />
          </V2Card>
        </div>
      )}
    </AnaliseShell>
  );
}

/* ───────────── ESTOQUE ───────────── */
export function EstoqueView() {
  const { tenantId } = useTenant();
  const est = useRpc("bi-est", "bi_estoque", {});
  const e = est.data;
  const giro = useQuery({
    queryKey: ["an-giro", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const d = new Date();
      d.setDate(d.getDate() - 90);
      const [prods, cats, vars, itens] = await Promise.all([
        supabase.from("produtos").select("id,categoria_id").eq("tenant_id", tenantId!).limit(5000),
        supabase.from("categorias").select("id,nome").eq("tenant_id", tenantId!),
        supabase
          .from("produto_variantes")
          .select("produto_id,estoque")
          .eq("tenant_id", tenantId!)
          .eq("ativo", true)
          .limit(10000),
        supabase
          .from("itens_venda")
          .select("produto_id,quantidade")
          .eq("tenant_id", tenantId!)
          .gte("created_at", d.toISOString())
          .limit(10000),
      ]);
      const catDe = new Map(
        (prods.data ?? []).map((p: any) => [p.id, p.categoria_id as string | null]),
      );
      const nome = new Map((cats.data ?? []).map((c: any) => [c.id, c.nome as string]));
      const acc = new Map<string, { vend: number; est: number }>();
      const put = (pid: string, k: "vend" | "est", n: number) => {
        const nm = nome.get(catDe.get(pid) ?? "") ?? "Geral";
        const a = acc.get(nm) ?? { vend: 0, est: 0 };
        a[k] += n;
        acc.set(nm, a);
      };
      for (const v of vars.data ?? [])
        put((v as any).produto_id, "est", Number((v as any).estoque) || 0);
      for (const i of itens.data ?? [])
        put((i as any).produto_id, "vend", Number((i as any).quantidade) || 0);
      return [...acc.entries()]
        .map(([cat, a]) => ({ cat, giro: a.est + a.vend > 0 ? a.vend / Math.max(1, a.est) : 0 }))
        .filter((x) => x.giro > 0)
        .sort((a, b) => b.giro - a.giro)
        .slice(0, 6);
    },
  });
  const paradoTotal = ((e?.parado ?? []) as any[]).reduce(
    (s, x) => s + Number(x.valor_custo || 0),
    0,
  );
  const maxGiro = Math.max(1, ...(giro.data ?? []).map((g) => g.giro));

  return (
    <AnaliseShell
      title="Análises de estoque"
      sub="Onde o dinheiro está parado e o que gira rápido."
    >
      <div className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
        <V2Card
          title="Peças paradas"
          right={paradoTotal > 0 ? `${formatBRL(paradoTotal)} parados` : undefined}
        >
          <GridTable
            cols={[
              ["Produto", "1.3fr"],
              ["Parada há", "1fr"],
              ["Dinheiro parado", "1.2fr"],
              ["Sugestão", "1fr"],
            ]}
            empty="Nenhuma peça parada há 90 dias ou mais."
            rows={((e?.parado ?? []) as any[]).slice(0, 8).map((x, k) => ({
              key: String(k),
              cells: [
                <span className="font-medium text-[#101828]">{x.nome}</span>,
                <span>{x.dias_sem_venda} dias</span>,
                <span>{formatBRL(x.valor_custo)}</span>,
                <Pill tone={x.dias_sem_venda >= 180 ? "amber" : "blue"}>
                  {x.dias_sem_venda >= 180 ? "Promoção" : "Vitrine"}
                </Pill>,
              ],
            }))}
          />
        </V2Card>
        <V2Card title="Giro por categoria" right="últimos 90 dias">
          {(giro.data ?? []).length === 0 ? (
            <Vazio>Sem vendas suficientes para calcular o giro.</Vazio>
          ) : (
            (giro.data ?? []).map((g, k) => (
              <BarraH
                key={g.cat}
                rotulo={g.cat}
                valor={(g.giro / maxGiro) * 100}
                texto={`${g.giro.toFixed(1).replace(".", ",")}x`}
                cor={
                  k >= (giro.data?.length ?? 0) - 1 && (giro.data?.length ?? 0) > 2
                    ? "#F79009"
                    : "#1A56DB"
                }
              />
            ))
          )}
        </V2Card>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <V2Card title="Vai acabar em até 3 semanas">
          <GridTable
            cols={[
              ["Produto", "1.3fr"],
              ["Estoque", "0.8fr"],
              ["Cobertura", "1fr"],
            ]}
            empty="Nenhuma peça com risco de acabar."
            rows={((e?.cobertura ?? []) as any[]).slice(0, 8).map((x, k) => ({
              key: String(k),
              cells: [
                <span className="font-medium">
                  {x.produto}
                  {[x.tamanho, x.cor].filter(Boolean).length > 0 &&
                    ` · ${[x.tamanho, x.cor].filter(Boolean).join(" / ")}`}
                </span>,
                <span>{x.estoque}</span>,
                <span>{x.dias_cobertura} dias</span>,
              ],
            }))}
          />
        </V2Card>
        <V2Card title="Previsão de demanda" right="próximas 4 semanas">
          <GridTable
            cols={[
              ["Produto", "1.2fr"],
              ["Previsão", "1fr"],
              ["Estoque", "0.9fr"],
              ["Comprar", "1fr"],
            ]}
            empty="Sem histórico suficiente para prever."
            rows={((e?.previsao_demanda ?? []) as any[]).slice(0, 8).map((x, k) => ({
              key: String(k),
              cells: [
                <span className="font-medium">{x.nome}</span>,
                <span>{x.previsao_4_semanas}</span>,
                <span>{x.estoque}</span>,
                <b>{x.sugestao_compra}</b>,
              ],
            }))}
          />
        </V2Card>
      </div>
    </AnaliseShell>
  );
}

/* ───────────── PREVISÃO ───────────── */
export function PrevisaoView() {
  const desde = useMemo(() => mesesAtras(6), []);
  const vendas = useVendas(desde);
  const fluxo = useRpc("bi-cx", "bi_fluxo_caixa", {});
  const hoje = new Date();

  const { serie, proxima, proximoNome } = useMemo(() => {
    const meses: { chave: string; rot: string; v: number; prev: boolean }[] = [];
    for (let k = 5; k >= 0; k--) {
      const d = new Date(hoje.getFullYear(), hoje.getMonth() - k, 1);
      meses.push({
        chave: `${d.getFullYear()}-${d.getMonth()}`,
        rot: MESES[d.getMonth()],
        v: 0,
        prev: false,
      });
    }
    for (const v of vendas.data ?? []) {
      const d = new Date(v.created_at);
      const m = meses.find((x) => x.chave === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) m.v += Number(v.total) || 0;
    }
    // mês corrente: projeta pelo ritmo do mês até hoje
    const atual = meses[meses.length - 1];
    const diasMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
    atual.v = Math.round((atual.v / Math.max(1, hoje.getDate())) * diasMes);
    // tendência linear simples (mínimos quadrados) para os 2 próximos meses
    const ys = meses.map((m) => m.v);
    const n = ys.length;
    const xm = (n - 1) / 2;
    const ym = ys.reduce((a, b) => a + b, 0) / n;
    const num = ys.reduce((s, y, x) => s + (x - xm) * (y - ym), 0);
    const den = ys.reduce((s, _y, x) => s + (x - xm) ** 2, 0) || 1;
    const b = num / den;
    const prox: typeof meses = [];
    for (let k = 1; k <= 2; k++) {
      const d = new Date(hoje.getFullYear(), hoje.getMonth() + k, 1);
      prox.push({
        chave: `p${k}`,
        rot: MESES[d.getMonth()],
        v: Math.max(0, Math.round(ym + b * (n - 1 + k - xm))),
        prev: true,
      });
    }
    return { serie: [...meses, ...prox], proxima: prox[0].v, proximoNome: prox[0].rot };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendas.data]);

  const W = 560;
  const H = 130;
  const max = Math.max(1, ...serie.map((s) => s.v));
  const pt = (k: number, v: number) =>
    `${(k / (serie.length - 1)) * (W - 20) + 10},${H - 10 - (v / max) * (H - 30)}`;
  const linha = serie.map((s, k) => pt(k, s.v)).join(" ");
  const ultimo = pt(serie.length - 1, serie[serie.length - 1].v).split(",");
  const semDados = (vendas.data ?? []).length === 0;
  const f = fluxo.data;

  return (
    <AnaliseShell
      title="Previsão"
      sub="O que esperar dos próximos meses, para comprar e contratar com calma."
    >
      <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <V2Card title="Vendas previstas" right="em R$ mil · 2 últimos meses previstos">
          {semDados ? (
            <Vazio>Ainda não há vendas suficientes para projetar.</Vazio>
          ) : (
            <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full">
              <polygon
                points={`10,${H - 10} ${linha} ${W - 10},${H - 10}`}
                fill="#EEF3FF"
                opacity="0.9"
              />
              <polyline points={linha} fill="none" stroke="#1A56DB" strokeWidth="2" />
              <circle cx={ultimo[0]} cy={ultimo[1]} r="3.5" fill="#1A56DB" />
              {serie.map((s, k) => (
                <text
                  key={s.chave}
                  x={(k / (serie.length - 1)) * (W - 20) + 10}
                  y={H + 10}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#667085"
                >
                  {s.rot}
                </text>
              ))}
            </svg>
          )}
        </V2Card>
        <V2Card title="O que a previsão considera">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#475467]">
            <li>O ritmo de vendas dos últimos 6 meses</li>
            <li>A projeção do mês atual pelo ritmo até hoje</li>
            <li>Tendência de alta ou queda no período</li>
          </ul>
          {!semDados && (
            <div className="mt-3 rounded-lg bg-[#FFF6E5] px-3 py-2.5 text-[13px] text-[#93370D]">
              Em {proximoNome} a previsão é <b>{formatBRL(proxima)}</b>. É uma conta simples e não
              considera feriados, promoções nem sazonalidade.
            </div>
          )}
        </V2Card>
      </div>
      {f && (
        <V2Card title="Entradas e saídas previstas" right="crediário e contas lançadas">
          <GridTable
            cols={[
              ["Dia", "1fr"],
              ["Entradas", "1fr"],
              ["Saídas", "1fr"],
              ["Saldo acumulado", "1fr"],
            ]}
            empty="Nenhuma entrada ou saída prevista nos próximos dias."
            rows={((f.dias ?? []) as any[])
              .filter((d) => d.entradas > 0 || d.saidas > 0)
              .map((d, k) => ({
                key: String(k),
                cells: [
                  <span>{new Date(d.dia).toLocaleDateString("pt-BR")}</span>,
                  <span>{formatBRL(d.entradas)}</span>,
                  <span>{formatBRL(d.saidas)}</span>,
                  <b>{formatBRL(d.saldo_acumulado)}</b>,
                ],
              }))}
          />
        </V2Card>
      )}
    </AnaliseShell>
  );
}
