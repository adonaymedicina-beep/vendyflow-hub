/**
 * VENDY360-DOC — Histórico de Envios
 * Lista paginada de admin_broadcast_log com KPIs e ações.
 */
import { Fragment, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, Repeat2 } from "lucide-react";

const PAGE = 25;

const CANAL_CLR: Record<string, string> = {
  whatsapp: "bg-green-100 text-green-700",
  email: "bg-gray-100 text-gray-700",
  ambos: "bg-purple-100 text-purple-700",
};
const STATUS_CLR: Record<string, string> = {
  concluido: "bg-green-100 text-green-700",
  enviando: "bg-blue-100 text-blue-700",
  agendado: "bg-amber-100 text-amber-700",
  pendente: "bg-gray-100 text-gray-700",
  erro: "bg-red-100 text-red-700",
};

function segmentResumo(seg: any) {
  if (!seg) return "—";
  const parts: string[] = [];
  if (seg.ativos) parts.push("ativos");
  if (seg.trials) parts.push("trials");
  if (seg.plano_starter) parts.push("Starter");
  if (seg.plano_profissional) parts.push("Profissional");
  if (seg.plano_empresarial) parts.push("Empresarial");
  if (seg.trial_expirando_3d) parts.push("trial→3d");
  if (seg.inadimplentes) parts.push("inadimplentes");
  if (seg.tag) parts.push(`tag:${seg.tag}`);
  return parts.length ? parts.join(" · ") : "todos";
}

export function HistoricoEnvios() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-broadcast-log", page],
    queryFn: async () => {
      const from = page * PAGE;
      const { data, count } = await supabase
        .from("admin_broadcast_log")
        .select("*", { count: "exact" })
        .order("criado_em", { ascending: false })
        .range(from, from + PAGE - 1);
      return { rows: data ?? [], count: count ?? 0 };
    },
  });

  const { data: kpi } = useQuery({
    queryKey: ["admin-broadcast-kpi"],
    queryFn: async () => {
      const start = new Date(); start.setDate(1); start.setHours(0, 0, 0, 0);
      const { data } = await supabase.from("admin_broadcast_log")
        .select("enviados,total_destinatarios").gte("criado_em", start.toISOString());
      const total = (data ?? []).length;
      const sumDest = (data ?? []).reduce((s, r) => s + (r.total_destinatarios || 0), 0);
      const sumOk = (data ?? []).reduce((s, r) => s + (r.enviados || 0), 0);
      const taxa = sumDest > 0 ? Math.round((sumOk / sumDest) * 100) : 0;
      return { total, taxa };
    },
  });

  const rows = data?.rows ?? [];
  const totalPages = Math.ceil((data?.count ?? 0) / PAGE);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card className="p-4">
          <div className="text-2xl font-semibold">{kpi?.total ?? "—"}</div>
          <div className="text-xs text-muted-foreground">broadcasts este mês</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-semibold">{kpi ? `${kpi.taxa}%` : "—"}</div>
          <div className="text-xs text-muted-foreground">taxa média de sucesso</div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs uppercase">
              <tr>
                <th className="text-left p-3">Data</th>
                <th className="text-left p-3">Canal</th>
                <th className="text-left p-3">Segmento</th>
                <th className="text-right p-3">Dest.</th>
                <th className="text-right p-3">Enviados</th>
                <th className="text-right p-3">Falhas</th>
                <th className="text-left p-3">Status</th>
                <th className="text-right p-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">Carregando…</td></tr>}
              {!isLoading && rows.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">Nenhum envio</td></tr>}
              {rows.map((r: any) => (
                <Fragment key={r.id}>
                  <tr key={r.id} className="border-t">
                    <td className="p-3 whitespace-nowrap">{new Date(r.criado_em).toLocaleString("pt-BR")}</td>
                    <td className="p-3"><Badge variant="outline" className={CANAL_CLR[r.canal] ?? ""}>{r.canal}</Badge></td>
                    <td className="p-3 text-xs">{segmentResumo(r.segmento)}</td>
                    <td className="p-3 text-right">{r.total_destinatarios}</td>
                    <td className="p-3 text-right text-green-600">{r.enviados}</td>
                    <td className="p-3 text-right text-red-600">{r.falhas}</td>
                    <td className="p-3"><Badge variant="outline" className={STATUS_CLR[r.status] ?? ""}>{r.status}</Badge></td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setExpanded(expanded === r.id ? null : r.id)}>
                          {expanded === r.id ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => navigate({ to: "/admin/broadcast", search: { from: r.id } })}>
                          <Repeat2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {expanded === r.id && (
                    <tr className="bg-muted/30">
                      <td colSpan={8} className="p-4">
                        <div className="grid md:grid-cols-2 gap-4 text-xs">
                          <div>
                            <div className="font-medium mb-1">Mensagem</div>
                            <div className="rounded bg-background p-2 whitespace-pre-wrap">{r.mensagem}</div>
                            {r.assunto_email && <div className="mt-2"><b>Assunto:</b> {r.assunto_email}</div>}
                          </div>
                          <div>
                            <div className="font-medium mb-1">Segmento (JSON)</div>
                            <pre className="rounded bg-background p-2 overflow-auto text-[11px]">{JSON.stringify(r.segmento, null, 2)}</pre>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {totalPages > 1 && (
        <div className="flex justify-between items-center text-sm">
          <span className="text-muted-foreground">Página {page + 1} de {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Anterior</Button>
            <Button size="sm" variant="outline" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>Próxima</Button>
          </div>
        </div>
      )}
    </div>
  );
}
