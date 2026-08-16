/**
 * VENDY360-DOC — Platform Admin · Usuários
 * Arquivo: src/routes/admin/usuarios.tsx
 *
 * Visão global de usuários da plataforma (tenant_members + platform_admins),
 * com busca debounced, filtros por papel/status e drawer de detalhes.
 */

import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Users, Search } from "lucide-react";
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
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/usuarios")({
  component: UsuariosPage,
});

interface MemberRow {
  id: string;
  nome: string | null;
  role: string;
  ativo: boolean;
  created_at: string;
  tenant_id: string;
  tenant_name: string;
  tenant_plan: string;
}

const PAGE_SIZE = 25;

function UsuariosPage() {
  const [rows, setRows] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [term, setTerm] = useState("");
  const [role, setRole] = useState("todos");
  const [status, setStatus] = useState("todos");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<MemberRow | null>(null);
  const debounced = useDebouncedValue(term, 250);

  const load = async () => {
    setLoading(true);
    setError(false);
    const { data, error: err } = await supabase
      .from("tenant_members")
      .select("id, nome, role, ativo, created_at, tenant_id, tenants(store_name, plan)")
      .order("created_at", { ascending: false })
      .limit(500);

    if (err) {
      console.error(err);
      setError(true);
      setLoading(false);
      return;
    }

    setRows(
      (data ?? []).map((m: any) => ({
        id: m.id,
        nome: m.nome,
        role: m.role,
        ativo: m.ativo,
        created_at: m.created_at,
        tenant_id: m.tenant_id,
        tenant_name: m.tenants?.store_name ?? "—",
        tenant_plan: m.tenants?.plan ?? "—",
      })),
    );
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const t = debounced.trim().toLowerCase();
    return rows.filter((r) => {
      if (role !== "todos" && r.role !== role) return false;
      if (status === "ativos" && !r.ativo) return false;
      if (status === "inativos" && r.ativo) return false;
      if (!t) return true;
      return (
        (r.nome ?? "").toLowerCase().includes(t) || r.tenant_name.toLowerCase().includes(t)
      );
    });
  }, [rows, debounced, role, status]);

  const pageRows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  return (
    <div>
      <AdminPageHeader
        title="Usuários"
        description="Todos os usuários vinculados a tenants da plataforma."
      />

      <Card className="border-none shadow-sm bg-white rounded-[28px]">
        <CardContent className="p-6 space-y-6">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar por nome ou loja..."
                value={term}
                onChange={(e) => {
                  setTerm(e.target.value);
                  setPage(0);
                }}
                className="pl-9 h-11 bg-slate-50 border-none font-bold rounded-xl"
              />
            </div>
            <Select
              value={role}
              onValueChange={(v) => {
                setRole(v);
                setPage(0);
              }}
            >
              <SelectTrigger className="h-11 w-full md:w-44 rounded-xl bg-slate-50 border-none font-bold">
                <SelectValue placeholder="Papel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os papéis</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="gerente">Gerente</SelectItem>
                <SelectItem value="vendedor">Vendedor</SelectItem>
                <SelectItem value="caixa">Caixa</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v);
                setPage(0);
              }}
            >
              <SelectTrigger className="h-11 w-full md:w-40 rounded-xl bg-slate-50 border-none font-bold">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="ativos">Ativos</SelectItem>
                <SelectItem value="inativos">Inativos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <TableSkeleton rows={6} />
          ) : error ? (
            <ErrorState onRetry={load} />
          ) : pageRows.length === 0 ? (
            <EmptyState
              icon={<Users className="w-5 h-5" />}
              title="Nenhum usuário encontrado"
              description="Ajuste a busca ou os filtros para ver outros usuários da plataforma."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[720px]">
                  <thead>
                    <tr className="text-[10px] font-black uppercase tracking-widest text-slate-300">
                      <th className="pb-3">Usuário</th>
                      <th className="pb-3">Tenant</th>
                      <th className="pb-3">Papel</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3">Criado em</th>
                      <th className="pb-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {pageRows.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/60">
                        <td className="py-4 font-black text-slate-800 text-sm">
                          {r.nome ?? "Sem nome"}
                        </td>
                        <td className="py-4 text-xs font-bold text-slate-500">
                          {r.tenant_name}
                          <span className="ml-2 text-slate-300 uppercase">{r.tenant_plan}</span>
                        </td>
                        <td className="py-4">
                          <Badge className="bg-slate-100 text-slate-600 border-none font-black text-[10px] uppercase">
                            {r.role}
                          </Badge>
                        </td>
                        <td className="py-4">
                          <Badge
                            className={cn(
                              "border-none font-black text-[10px] uppercase",
                              r.ativo
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-slate-100 text-slate-400",
                            )}
                          >
                            {r.ativo ? "Ativo" : "Inativo"}
                          </Badge>
                        </td>
                        <td className="py-4 text-xs font-bold text-slate-400">
                          {new Date(r.created_at).toLocaleDateString("pt-BR")}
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

              <div className="flex items-center justify-between">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {filtered.length} usuários • página {page + 1}/{totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="h-9 rounded-xl font-black text-xs"
                    disabled={page === 0}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    className="h-9 rounded-xl font-black text-xs"
                    disabled={page + 1 >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Próxima
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="font-black">{selected?.nome ?? "Usuário"}</SheetTitle>
          </SheetHeader>
          {selected && (
            <div className="mt-6 space-y-4 text-sm">
              {[
                ["Tenant", selected.tenant_name],
                ["Plano do tenant", selected.tenant_plan],
                ["Papel", selected.role],
                ["Status", selected.ativo ? "Ativo" : "Inativo"],
                ["Criado em", new Date(selected.created_at).toLocaleString("pt-BR")],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-slate-50 pb-3">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {k}
                  </span>
                  <span className="font-bold text-slate-700 text-right">{v}</span>
                </div>
              ))}
              <p className="text-xs font-bold text-slate-400">
                Sessões, dispositivos e MFA por usuário ficam disponíveis na página de Segurança.
              </p>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
