/**
 * VENDY360 — Painel "Hoje"
 * O que precisa de atenção hoje: vendas, meta, clientes para chamar, contas, estoque e WhatsApp.
 */
import { usePrimeirosPassos } from "@/hooks/use-primeiros-passos";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type * as React from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { formatBRL } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/app/hoje")({ component: HojePage });

type Cli = {
  id: string;
  nome: string;
  whatsapp: string | null;
  data?: string;
  dias_sem_comprar?: number;
  total_compras?: number;
};
type Painel = {
  vendas_hoje: { qtd: number; faturamento: number; ticket: number; ontem: number };
  meta: {
    mes: number;
    realizado_mes: number;
    dia: number;
    pct_dia: number | null;
    dias_restantes: number;
  };
  clientes: { previsao_recompra: Cli[]; aniversarios: Cli[]; inativos_valiosos: Cli[] };
  contas: Record<"receber_hoje" | "receber_amanha" | "pagar", { qtd: number; valor: number }>;
  estoque: { ruptura: number; capital_parado: number };
  reservas: { ativas: number; expirando_24h: number };
  lista_espera: number;
  whatsapp: { conectado: boolean; fila_pendente: number; erros_7d: number };
  erros_app_24h: number;
};

function waLink(tel: string | null, nome: string) {
  const d = (tel ?? "").replace(/\D/g, "");
  if (!d) return null;
  const n = d.startsWith("55") ? d : `55${d}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(`Oi ${nome.split(" ")[0]}! `)}`;
}

type Tarefa = { c: Cli; tag: string; cls: string; texto: string };

const TAG_CLS = {
  recompra: "bg-blue-50 text-blue-700",
  aniversario: "bg-amber-50 text-amber-800",
  sumido: "bg-rose-50 text-rose-700",
};

function ParaFazer({ itens }: { itens: Tarefa[] }) {
  return (
    <Card>
      <CardHeader className="pb-2 flex-row items-baseline justify-between space-y-0">
        <CardTitle className="text-base font-semibold">Para fazer hoje</CardTitle>
        <span className="text-sm text-muted-foreground">
          {itens.length === 0
            ? "Nada pendente"
            : `${itens.length} ${itens.length === 1 ? "item" : "itens"}`}
        </span>
      </CardHeader>
      <CardContent className="p-0">
        {itens.length === 0 && (
          <p className="px-5 py-4 text-sm text-muted-foreground">
            Tudo em dia. Quando houver clientes para chamar, aniversários ou recompras previstas,
            eles aparecem aqui.
          </p>
        )}
        {itens.map((t) => {
          const link = waLink(t.c.whatsapp, t.c.nome);
          return (
            <div
              key={`${t.tag}-${t.c.id}`}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 border-t text-sm"
            >
              <span
                className={`w-28 shrink-0 text-center text-xs font-semibold px-2 py-0.5 rounded-full ${t.cls}`}
              >
                {t.tag}
              </span>
              <div className="min-w-0 flex-1 basis-60">
                <span className="font-medium">{t.c.nome}</span>
                <span className="text-muted-foreground"> · {t.texto}</span>
              </div>
              {link && (
                <a
                  className="text-sm font-semibold text-primary hover:underline shrink-0"
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                >
                  Chamar no WhatsApp
                </a>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function Indicador({
  label,
  value,
  hint,
  to,
}: {
  label: string;
  value: string;
  hint?: string;
  to?: string;
}) {
  const body = (
    <div
      className={`bg-card px-5 py-4 h-full flex flex-col gap-1 ${to ? "hover:bg-muted/40 transition-colors" : ""}`}
    >
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
  return to ? (
    <Link to={to as never} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

function Faixa({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section
      aria-label={label}
      className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border border rounded-xl overflow-hidden"
    >
      {children}
    </section>
  );
}

function HojePage() {
  const passosQ = usePrimeirosPassos();
  const { tenantId, tenant } = useTenant();
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["painel-hoje", tenantId],
    enabled: !!tenantId,
    refetchInterval: 120_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("painel_hoje", { _tenant: tenantId! });
      if (error) throw error;
      return data as unknown as Painel;
    },
  });
  const rel =
    (
      tenant as {
        settings?: {
          relatorio_whatsapp?: { diario?: string | boolean; semanal?: string | boolean };
        };
      } | null
    )?.settings?.relatorio_whatsapp ?? {};
  const diario = String(rel.diario) === "true";
  const semanal = String(rel.semanal) === "true";

  async function setRel(d: boolean, s: boolean) {
    const { error } = await supabase.rpc("set_relatorio_whatsapp", {
      _tenant: tenantId!,
      _diario: d,
      _semanal: s,
    });
    if (error) return toast.error("Não foi possível salvar");
    toast.success("Relatórios atualizados");
    qc.invalidateQueries({ queryKey: ["tenant"] });
    qc.invalidateQueries({ queryKey: ["tenants"] });
  }

  if (isLoading) return <div className="p-6 text-sm text-muted-foreground">Carregando…</div>;
  if (error || !data)
    return <div className="p-6 text-sm text-destructive">Não foi possível carregar o painel.</div>;
  const p = data;
  const vs =
    p.vendas_hoje.ontem > 0
      ? Math.round(((p.vendas_hoje.faturamento - p.vendas_hoje.ontem) / p.vendas_hoje.ontem) * 100)
      : null;

  const hoje = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const tarefas: Tarefa[] = [
    ...p.clientes.previsao_recompra.map((c) => ({
      c,
      tag: "Recompra",
      cls: TAG_CLS.recompra,
      texto: `previsto para ${c.data ? new Date(c.data).toLocaleDateString("pt-BR") : "-"}`,
    })),
    ...p.clientes.aniversarios.map((c) => ({
      c,
      tag: "Aniversário",
      cls: TAG_CLS.aniversario,
      texto: /^\d{4}-\d{2}-\d{2}/.test(c.data ?? "")
        ? `faz aniversário em ${new Date(`${c.data!.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`
        : (c.data ?? "faz aniversário nos próximos dias"),
    })),
    ...p.clientes.inativos_valiosos.map((c) => ({
      c,
      tag: "Cliente sumida",
      cls: TAG_CLS.sumido,
      texto:
        c.dias_sem_comprar != null
          ? `${c.dias_sem_comprar} dias sem comprar`
          : "sem compras recentes",
    })),
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[13px] text-muted-foreground capitalize">{hoje}</div>
          <h1>Hoje</h1>
          <p className="text-sm text-muted-foreground">O que merece sua atenção agora.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link
            to={"/app/caixa" as never}
            className="h-10 px-4 inline-flex items-center rounded-lg border bg-background text-sm font-semibold hover:bg-muted/50"
          >
            Abrir caixa
          </Link>
          <Link
            to={"/app/pdv" as never}
            className="h-10 px-4 inline-flex items-center rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90"
          >
            Nova venda
          </Link>
        </div>
      </header>

      {passosQ.data && passosQ.data.some((x) => !x.feito) && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[10px] border border-[#D1E0FF] bg-[#EEF3FF] px-3.5 py-2.5 text-sm text-[#1A44B4]">
          <span>
            Vamos deixar a loja pronta: {passosQ.data.filter((x) => x.feito).length} de{" "}
            {passosQ.data.length} passos concluídos.
          </span>
          <Link to={"/app/primeiros-passos" as never} className="font-semibold underline">
            Continuar
          </Link>
        </div>
      )}

      {!p.whatsapp.conectado && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3.5 py-2.5 rounded-[10px] border border-amber-200 bg-amber-50 text-sm text-amber-900">
          <span>
            WhatsApp não conectado. Mensagens automáticas e relatórios ficam parados até a conexão.
          </span>
          <Link to={"/app/configuracoes" as never} className="font-semibold underline">
            Conectar agora
          </Link>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Operação</h2>
        <Faixa label="Indicadores do dia">
          <Indicador
            label="Vendido hoje"
            value={formatBRL(p.vendas_hoje.faturamento)}
            hint={
              vs === null
                ? `${p.vendas_hoje.qtd} vendas`
                : `${p.vendas_hoje.qtd} vendas • ${vs >= 0 ? "+" : ""}${vs}% vs ontem`
            }
          />
          <Indicador label="Ticket médio hoje" value={formatBRL(p.vendas_hoje.ticket)} />
          <Indicador
            label="A receber hoje"
            value={formatBRL(p.contas.receber_hoje.valor)}
            hint={`${p.contas.receber_hoje.qtd} parcelas • amanhã ${formatBRL(p.contas.receber_amanha.valor)}`}
            to="/app/financeiro"
          />
          <Indicador
            label="A pagar (até amanhã)"
            value={formatBRL(p.contas.pagar.valor)}
            hint={`${p.contas.pagar.qtd} contas`}
            to="/app/financeiro"
          />
        </Faixa>

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-base font-semibold">Meta do dia</h3>
                {p.meta.dia > 0 && (
                  <span className="font-semibold tabular-nums">
                    {Math.round(p.meta.pct_dia ?? 0)}%
                  </span>
                )}
              </div>
              {p.meta.dia > 0 ? (
                <>
                  <Progress value={Math.min(p.meta.pct_dia ?? 0, 100)} />
                  <div className="flex justify-between flex-wrap gap-2 text-[13px] text-muted-foreground">
                    <span>
                      {formatBRL(p.vendas_hoje.faturamento)} de {formatBRL(p.meta.dia)}
                    </span>
                    <span>{p.meta.dias_restantes} dias restantes no mês</span>
                  </div>
                </>
              ) : (
                <div className="space-y-1 text-sm">
                  <p className="text-muted-foreground">
                    Defina a meta mensal da loja para acompanhar o dia aqui.
                  </p>
                  <Link
                    to={"/app/metas" as never}
                    className="font-semibold text-primary hover:underline"
                  >
                    Configurar metas
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-3">
              <h3 className="text-base font-semibold">Estoque e reservas</h3>
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                {[
                  {
                    l: "Peças em ruptura",
                    v: String(p.estoque.ruptura),
                    h: "precisam de reposição",
                    to: "/app/estoque-inteligente",
                  },
                  {
                    l: "Dinheiro parado em estoque",
                    v: formatBRL(p.estoque.capital_parado),
                    h: "sem venda há 90 dias",
                    to: "/app/inteligencia",
                  },
                  {
                    l: "Reservas ativas",
                    v: String(p.reservas.ativas),
                    h: `${p.reservas.expirando_24h} expiram em 24h`,
                    to: "/app/reservas",
                  },
                  {
                    l: "Lista de espera",
                    v: String(p.lista_espera),
                    h: "clientes aguardando",
                    to: "/app/lista-espera",
                  },
                ].map((e) => (
                  <Link
                    key={e.l}
                    to={e.to as never}
                    className="flex flex-col gap-0.5 hover:opacity-80"
                  >
                    <span className="text-[13px] text-muted-foreground">{e.l}</span>
                    <span className="text-xl font-semibold tabular-nums">{e.v}</span>
                    {e.h && <span className="text-xs text-muted-foreground">{e.h}</span>}
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <ParaFazer itens={tarefas} />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Automação e acompanhamento</h2>
        <Card>
          <CardContent className="p-5 space-y-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <div>
                <span className="font-semibold">Relatório no seu WhatsApp</span>
                <span className="text-muted-foreground">
                  {" "}
                  · enviado quando o WhatsApp estiver conectado
                </span>
              </div>
              <div className="flex gap-6 flex-wrap">
                <label className="flex items-center gap-2">
                  Resumo diário, no fim do dia
                  <Switch checked={diario} onCheckedChange={(v) => setRel(v, semanal)} />
                </label>
                <label className="flex items-center gap-2">
                  Resumo semanal, às segundas
                  <Switch checked={semanal} onCheckedChange={(v) => setRel(diario, v)} />
                </label>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Badge variant="outline">Fila: {p.whatsapp.fila_pendente}</Badge>
              <Badge variant="outline">Erros 7d: {p.whatsapp.erros_7d}</Badge>
              <Badge variant="outline">Erros no app 24h: {p.erros_app_24h}</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
