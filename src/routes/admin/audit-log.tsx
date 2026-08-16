/**
 * VENDY360-DOC — Platform Admin · Audit Log
 * Arquivo: src/routes/admin/audit-log.tsx
 *
 * Auditoria somente-leitura das ações administrativas (admin_audit_log),
 * com filtros por ação/tenant/período e drawer com o payload completo.
 */

import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ScrollText, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AdminPageHeader,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from "@/components/admin/AdminStates";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/audit-log")({
  component: AuditLogPage,
});

interface LogRow {
  id: string;
  tipo_acao: string;
  descricao: string;
  criado_em: string;
  ip_address: string | null;
  tenant_id: string | null;
  payload: unknown;
  tenant_name?: string;
}

function AuditLogPage() {
  const [rows, setRows] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [term, setTerm] = useState("");
  const [days, setDays] = useState("30");
  const [selected, setSelected] = useState<LogRow | null>(null);
  const debounced = useDebouncedValue(term, 250);

  const load = async () => {
    setLoading(true);
    setError(false);
    const since = new Date(Date.now() - Number(days) * 86400000).toISOString();
    const [logs, tenants] = await Promise.all([
      supabase
        .from("admin_audit_log")
        .select("id, tipo_acao, descricao, criado_em, ip_address, tenant_id, payload")
        .gte("criado_em", since)
        .order("criado_em", { ascending: false })
        .limit(300),
      supabase.from("tenants").select("id, store_name"),
    ]);

    if (logs.error) {
      console.error(logs.error);
      setError(true);
      setLoading(false);
      return;
    }

    const names = new Map((tenants.data ?? []).map((t) => [t.id, t.store_name]));
    setRows(
      (logs.data ?? []).map((l: any) => ({
        ...l,
        tenant_name: l.tenant_id ? (names.get(l.tenant_id) ?? "—") : "Plataforma",
      })),
    );
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const filtered = useMemo(() => {
    const t = debounced.trim().toLowerCase();
    if (!t) return rows;
    return rows.filter(
      (r) =>
        r.tipo_acao.toLowerCase().includes(t) ||
        (r.descricao ?? "").toLowerCase().includes(t) ||
        (r.tenant_name ?? "").toLowerCase().includes(t),
    );
  }, [rows, debounced]);

  return (
    <div>
      <AdminPageHeader
        title="Audit Log"
        description="Registro imutável das ações administrativas na plataforma."
      />

      <Card className="border-none shadow-sm bg-white rounded-[28px]">
        <CardContent className="p-6 space-y-6">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar por ação, descrição ou tenant..."
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="pl-9 h-11 bg-slate-50 border-none font-bold rounded-xl"
              />
            </div>
            <Select value={days} onValueChange={setDays}>
              <SelectTrigger className="h-11 w-full md:w-40 rounded-xl bg-slate-50 border-none font-bold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Últimos 7 dias</SelectItem>
                <SelectItem value="30">Últimos 30 dias</SelectItem>
                <SelectItem value="90">Últimos 90 dias</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <TableSkeleton rows={6} />
          ) : error ? (
            <ErrorState onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<ScrollText className="w-5 h-5" />}
              title="Nenhum evento no período"
              description="Ações administrativas como suspender tenant, alterar plano ou ativar feature flag aparecem aqui."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[760px]">
                <thead>
                  <tr className="text-[10px] font-black uppercase tracking-widest text-slate-300">
                    <th className="pb-3">Data</th>
                    <th className="pb-3">Ação</th>
                    <th className="pb-3">Descrição</th>
                    <th className="pb-3">Tenant</th>
                    <th className="pb-3">IP</th>
                    <th className="pb-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-4 text-xs font-bold text-slate-400 whitespace-nowrap">
                        {new Date(r.criado_em).toLocaleString("pt-BR")}
                      </td>
                      <td className="py-4">
                        <Badge className="bg-slate-100 text-slate-600 border-none font-black text-[10px] uppercase">
                          {r.tipo_acao}
                        </Badge>
                      </td>
                      <td className="py-4 text-sm font-bold text-slate-700 max-w-[280px] truncate">
                        {r.descricao}
                      </td>
                      <td className="py-4 text-xs font-bold text-slate-500">{r.tenant_name}</td>
                      <td className="py-4 text-xs font-bold text-slate-400">
                        {r.ip_address ?? "—"}
                      </td>
                      <td className="py-4 text-right">
                        <Button
                          variant="ghost"
                          className="h-8 text-[10px] font-black uppercase text-blue-600"
                          onClick={() => setSelected(r)}
                        >
                          Detalhes
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle className="font-black">{selected?.tipo_acao}</SheetTitle>
          </SheetHeader>
          {selected && (
            <div className="mt-6 space-y-4">
              <p className="text-sm font-bold text-slate-600">{selected.descricao}</p>
              <div className="text-xs font-bold text-slate-400 space-y-1">
                <p>Tenant: {selected.tenant_name}</p>
                <p>IP: {selected.ip_address ?? "—"}</p>
                <p>Data: {new Date(selected.criado_em).toLocaleString("pt-BR")}</p>
              </div>
              <pre className="bg-slate-900 text-slate-100 text-[11px] rounded-2xl p-4 overflow-auto max-h-72">
                {JSON.stringify(selected.payload ?? {}, null, 2)}
              </pre>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
