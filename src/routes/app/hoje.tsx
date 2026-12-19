/**
 * VENDY360 — Painel "Hoje"
 * O que precisa de atenção hoje: vendas, meta, clientes para chamar, contas, estoque e WhatsApp.
 */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { formatBRL } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/app/hoje")({ component: HojePage });

type Cli = { id: string; nome: string; whatsapp: string | null; data?: string; dias_sem_comprar?: number; total_compras?: number };
type Painel = {
  vendas_hoje: { qtd: number; faturamento: number; ticket: number; ontem: number };
  meta: { mes: number; realizado_mes: number; dia: number; pct_dia: number | null; dias_restantes: number };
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

function Lista({ titulo, itens, extra }: { titulo: string; itens: Cli[]; extra: (c: Cli) => string }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">{titulo}</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        {itens.length === 0 && <p className="text-sm text-muted-foreground">Nada por aqui hoje.</p>}
        {itens.map((c) => {
          const link = waLink(c.whatsapp, c.nome);
          return (
            <div key={c.id} className="flex items-center justify-between gap-2 text-sm">
              <div className="min-w-0">
                <div className="truncate font-medium">{c.nome}</div>
                <div className="text-xs text-muted-foreground">{extra(c)}</div>
              </div>
              {link && <a className="text-xs text-primary underline shrink-0" href={link} target="_blank" rel="noreferrer">Chamar</a>}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function Kpi({ label, value, hint, to }: { label: string; value: string; hint?: string; to?: string }) {
  const body = (
    <Card className={to ? "hover:bg-muted/40 transition-colors" : undefined}>
      <CardContent className="p-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-2xl font-semibold">{value}</div>
        {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
      </CardContent>
    </Card>
  );
  return to ? <Link to={to as never}>{body}</Link> : body;
}

function HojePage() {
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
  const rel = ((tenant as { settings?: { relatorio_whatsapp?: { diario?: string | boolean; semanal?: string | boolean } } } | null)?.settings?.relatorio_whatsapp) ?? {};
  const diario = String(rel.diario) === "true";
  const semanal = String(rel.semanal) === "true";

  async function setRel(d: boolean, s: boolean) {
    const { error } = await supabase.rpc("set_relatorio_whatsapp", { _tenant: tenantId!, _diario: d, _semanal: s });
    if (error) return toast.error("Não foi possível salvar");
    toast.success("Relatórios atualizados");
    qc.invalidateQueries({ queryKey: ["tenant"] });
    qc.invalidateQueries({ queryKey: ["tenants"] });
  }

  if (isLoading) return <div className="p-6 text-sm text-muted-foreground">Carregando…</div>;
  if (error || !data) return <div className="p-6 text-sm text-destructive">Não foi possível carregar o painel.</div>;
  const p = data;
  const vs = p.vendas_hoje.ontem > 0 ? Math.round(((p.vendas_hoje.faturamento - p.vendas_hoje.ontem) / p.vendas_hoje.ontem) * 100) : null;

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold">Hoje</h1>
        <p className="text-sm text-muted-foreground">O que merece sua atenção agora.</p>
      </div>

      {!p.whatsapp.conectado && (
        <Card className="border-amber-500/50"><CardContent className="p-4 text-sm">
          O WhatsApp ainda não está conectado: mensagens automáticas e relatórios ficam parados até você conectar em Configurações.
        </CardContent></Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi label="Vendido hoje" value={formatBRL(p.vendas_hoje.faturamento)} hint={vs === null ? `${p.vendas_hoje.qtd} vendas` : `${p.vendas_hoje.qtd} vendas • ${vs >= 0 ? "+" : ""}${vs}% vs ontem`} />
        <Kpi label="Ticket médio hoje" value={formatBRL(p.vendas_hoje.ticket)} />
        <Kpi label="A receber hoje" value={formatBRL(p.contas.receber_hoje.valor)} hint={`${p.contas.receber_hoje.qtd} parcelas • amanhã ${formatBRL(p.contas.receber_amanha.valor)}`} to="/app/financeiro" />
        <Kpi label="A pagar (até amanhã)" value={formatBRL(p.contas.pagar.valor)} hint={`${p.contas.pagar.qtd} contas`} to="/app/financeiro" />
      </div>

      <Card>
        <CardContent className="p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Meta do dia</span>
            <span>{p.meta.dia > 0 ? `${formatBRL(p.vendas_hoje.faturamento)} de ${formatBRL(p.meta.dia)}` : "Defina uma meta mensal da loja para acompanhar"}</span>
          </div>
          {p.meta.dia > 0 ? <Progress value={Math.min(p.meta.pct_dia ?? 0, 100)} /> : <Link to={"/app/metas" as never} className="text-xs text-primary underline">Configurar metas</Link>}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi label="Peças em ruptura" value={String(p.estoque.ruptura)} to="/app/estoque-inteligente" />
        <Kpi label="Dinheiro parado em estoque" value={formatBRL(p.estoque.capital_parado)} hint="sem venda há 90 dias" to="/app/inteligencia" />
        <Kpi label="Reservas ativas" value={String(p.reservas.ativas)} hint={`${p.reservas.expirando_24h} expiram em 24h`} to="/app/reservas" />
        <Kpi label="Lista de espera" value={String(p.lista_espera)} to="/app/lista-espera" />
      </div>

      <div className="grid md:grid-cols-3 gap-3">
        <Lista titulo="Vão comprar em breve" itens={p.clientes.previsao_recompra} extra={(c) => `previsto para ${c.data ? new Date(c.data).toLocaleDateString("pt-BR") : "-"}`} />
        <Lista titulo="Aniversários (3 dias)" itens={p.clientes.aniversarios} extra={(c) => c.data ?? ""} />
        <Lista titulo="Clientes valiosos sumidos" itens={p.clientes.inativos_valiosos} extra={(c) => `${c.dias_sem_comprar} dias sem comprar`} />
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Relatório no seu WhatsApp</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <label className="flex items-center justify-between gap-3">Resumo diário (todo fim de dia)
            <Switch checked={diario} onCheckedChange={(v) => setRel(v, semanal)} />
          </label>
          <label className="flex items-center justify-between gap-3">Resumo semanal (segunda-feira)
            <Switch checked={semanal} onCheckedChange={(v) => setRel(diario, v)} />
          </label>
          <div className="flex gap-2 flex-wrap">
            <Badge variant="outline">Fila: {p.whatsapp.fila_pendente}</Badge>
            <Badge variant="outline">Erros 7d: {p.whatsapp.erros_7d}</Badge>
            <Badge variant="outline">Erros no app 24h: {p.erros_app_24h}</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
