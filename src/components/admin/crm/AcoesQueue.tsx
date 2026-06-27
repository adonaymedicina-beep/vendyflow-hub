/**
 * VENDY360-DOC — Fila de Follow-ups /admin/crm/acoes
 * Lista admin_followups com filtros, KPIs (pendentes hoje / atrasadas)
 * e ações de marcar como feito ou reagendar.
 */
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { CheckCircle2, Calendar, AlertTriangle } from "lucide-react";
import { FollowupModal } from "./FollowupModal";

const TIPO_BADGE: Record<string, { label: string; cls: string }> = {
  ligacao: { label: "Ligação", cls: "bg-blue-100 text-blue-700 border-blue-200" },
  whatsapp: { label: "WhatsApp", cls: "bg-green-100 text-green-700 border-green-200" },
  email: { label: "E-mail", cls: "bg-gray-100 text-gray-700 border-gray-200" },
  reuniao: { label: "Reunião", cls: "bg-purple-100 text-purple-700 border-purple-200" },
};

type Row = {
  id: string; tenant_id: string; tipo: string; descricao: string | null;
  agendado_para: string; feito_em: string | null; admin_user_id: string;
  tenants?: { store_name: string | null } | null;
};

export function AcoesQueue() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"todos" | "pendentes" | "feitos">("pendentes");
  const [tipoFilter, setTipoFilter] = useState<string>("todos");
  const [reagendar, setReagendar] = useState<Row | null>(null);

  const { data: rows = [], isLoading } = useQuery<Row[]>({
    queryKey: ["admin-followups", filter, tipoFilter],
    queryFn: async () => {
      let q = supabase.from("admin_followups")
        .select("id,tenant_id,tipo,descricao,agendado_para,feito_em,admin_user_id, tenants:tenant_id(store_name)")
        .order("agendado_para", { ascending: true });
      if (filter === "pendentes") q = q.is("feito_em", null);
      if (filter === "feitos") q = q.not("feito_em", "is", null);
      if (tipoFilter !== "todos") q = q.eq("tipo", tipoFilter);
      const { data, error } = await q;
      if (error) throw error;
      return (data as any) ?? [];
    },
  });

  const { data: kpi } = useQuery({
    queryKey: ["admin-followups-kpi"],
    queryFn: async () => {
      const now = new Date();
      const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const endDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString();
      const [pendHoje, atrasadas] = await Promise.all([
        supabase.from("admin_followups").select("id", { count: "exact", head: true })
          .is("feito_em", null).gte("agendado_para", startDay).lt("agendado_para", endDay),
        supabase.from("admin_followups").select("id", { count: "exact", head: true })
          .is("feito_em", null).lt("agendado_para", now.toISOString()),
      ]);
      return { pendHoje: pendHoje.count ?? 0, atrasadas: atrasadas.count ?? 0 };
    },
  });

  const markDone = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("admin_followups").update({ feito_em: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Marcado como feito");
      qc.invalidateQueries({ queryKey: ["admin-followups"] });
      qc.invalidateQueries({ queryKey: ["admin-followups-kpi"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Erro"),
  });

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card className="p-4 flex items-center gap-3">
          <Calendar className="h-8 w-8 text-blue-600" />
          <div>
            <div className="text-2xl font-semibold">{kpi?.pendHoje ?? "—"}</div>
            <div className="text-xs text-muted-foreground">Ações pendentes hoje</div>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <AlertTriangle className="h-8 w-8 text-red-600" />
          <div>
            <div className="text-2xl font-semibold">{kpi?.atrasadas ?? "—"}</div>
            <div className="text-xs text-muted-foreground">Atrasadas</div>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as any)}>
          <TabsList>
            <TabsTrigger value="todos">Todos</TabsTrigger>
            <TabsTrigger value="pendentes">Pendentes</TabsTrigger>
            <TabsTrigger value="feitos">Realizados</TabsTrigger>
          </TabsList>
        </Tabs>
        <Select value={tipoFilter} onValueChange={setTipoFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os tipos</SelectItem>
            {Object.entries(TIPO_BADGE).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs uppercase">
              <tr>
                <th className="text-left p-3">Loja</th>
                <th className="text-left p-3">Tipo</th>
                <th className="text-left p-3">Agendado para</th>
                <th className="text-left p-3">Descrição</th>
                <th className="text-left p-3">Admin</th>
                <th className="text-right p-3">Ação</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Carregando…</td></tr>}
              {!isLoading && rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Nenhum follow-up</td></tr>}
              {rows.map((r) => {
                const done = !!r.feito_em;
                const late = !done && new Date(r.agendado_para) < new Date();
                const t = TIPO_BADGE[r.tipo] ?? { label: r.tipo, cls: "" };
                return (
                  <tr key={r.id} className={`border-t ${done ? "opacity-50 line-through" : ""}`}>
                    <td className="p-3 font-medium">{r.tenants?.store_name ?? "—"}</td>
                    <td className="p-3"><Badge variant="outline" className={t.cls}>{t.label}</Badge></td>
                    <td className={`p-3 ${late ? "text-red-600 font-medium" : ""}`}>{fmtDate(r.agendado_para)}</td>
                    <td className="p-3 max-w-xs truncate">{r.descricao ?? "—"}</td>
                    <td className="p-3 text-xs text-muted-foreground">{r.admin_user_id.slice(0, 8)}…</td>
                    <td className="p-3 text-right">
                      {!done && (
                        <div className="flex gap-1 justify-end">
                          <Button size="sm" variant="outline" onClick={() => markDone.mutate(r.id)}>
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />Feito
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setReagendar(r)}>Reagendar</Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {reagendar && (
        <FollowupModal
          tenantId={reagendar.tenant_id}
          tenantName={reagendar.tenants?.store_name ?? ""}
          followupId={reagendar.id}
          initial={{ tipo: reagendar.tipo, agendado_para: reagendar.agendado_para, descricao: reagendar.descricao ?? "" }}
          open
          onOpenChange={(o) => !o && setReagendar(null)}
        />
      )}
    </div>
  );
}
