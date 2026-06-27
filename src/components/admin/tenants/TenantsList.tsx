import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Eye, UserCheck, StickyNote, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    trial: "bg-[#EEEDFE] text-[#3C3489] border-[#3C3489]/20",
    past_due: "bg-orange-50 text-orange-700 border-orange-200",
    suspended: "bg-orange-50 text-orange-700 border-orange-200",
    cancelled: "bg-red-50 text-red-700 border-red-200",
    canceled: "bg-red-50 text-red-700 border-red-200",
  };
  const labels: Record<string, string> = {
    active: "Ativo", trial: "Trial", past_due: "Inadimplente",
    suspended: "Inadimplente", cancelled: "Cancelado", canceled: "Cancelado",
  };
  return (
    <Badge variant="outline" className={cn("text-[11px] font-semibold border", map[status] ?? "bg-slate-50 text-slate-700")}>
      {labels[status] ?? status}
    </Badge>
  );
}

export function TenantsList() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [orderBy, setOrderBy] = useState("recent");
  const [page, setPage] = useState(0);

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(0); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-tenants-list"],
    queryFn: async () => {
      const { data: tenants, error } = await supabase
        .from("tenants")
        .select("id, store_name, slug, plan, status, created_at, trial_ends_at")
        .is("deleted_at", null);
      if (error) throw error;

      const ids = (tenants ?? []).map((t) => t.id);
      let ownersMap = new Map<string, { email: string; last_sign_in_at: string | null }>();
      if (ids.length) {
        const { data: owners } = await supabase.rpc("admin_get_tenant_owners", { p_tenant_ids: ids });
        (owners ?? []).forEach((o: any) => ownersMap.set(o.tenant_id, { email: o.email, last_sign_in_at: o.last_sign_in_at }));
      }

      const { data: subs } = await supabase
        .from("subscriptions")
        .select("tenant_id, price_cents, status")
        .in("status", ["active", "trial"]);
      const mrrMap = new Map<string, number>();
      (subs ?? []).forEach((s: any) => mrrMap.set(s.tenant_id, (mrrMap.get(s.tenant_id) ?? 0) + (s.price_cents ?? 0)));

      return (tenants ?? []).map((t) => ({
        ...t,
        owner_email: ownersMap.get(t.id)?.email ?? "—",
        last_sign_in_at: ownersMap.get(t.id)?.last_sign_in_at ?? null,
        mrr_cents: mrrMap.get(t.id) ?? 0,
      }));
    },
  });

  const filtered = useMemo(() => {
    let rows = data ?? [];
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter((t) =>
        t.store_name?.toLowerCase().includes(q) || t.owner_email?.toLowerCase().includes(q)
      );
    }
    if (planFilter !== "all") {
      rows = planFilter === "trial"
        ? rows.filter((t) => t.status === "trial")
        : rows.filter((t) => t.plan === planFilter);
    }
    if (statusFilter !== "all") {
      rows = rows.filter((t) =>
        statusFilter === "past_due"
          ? t.status === "past_due" || t.status === "suspended"
          : statusFilter === "cancelled"
          ? t.status === "cancelled" || t.status === "canceled"
          : t.status === statusFilter
      );
    }
    if (orderBy === "mrr") rows = [...rows].sort((a, b) => b.mrr_cents - a.mrr_cents);
    else if (orderBy === "alpha") rows = [...rows].sort((a, b) => a.store_name.localeCompare(b.store_name));
    else rows = [...rows].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    return rows;
  }, [data, search, planFilter, statusFilter, orderBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Tenants</h1>
        <p className="text-sm text-slate-500">Lojistas cadastrados na plataforma</p>
      </div>

      <Card className="border-slate-200 shadow-none p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar por loja ou e-mail..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9 h-10"
            />
          </div>
          <Select value={planFilter} onValueChange={(v) => { setPlanFilter(v); setPage(0); }}>
            <SelectTrigger className="h-10"><SelectValue placeholder="Plano" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os planos</SelectItem>
              <SelectItem value="starter">Starter</SelectItem>
              <SelectItem value="profissional">Profissional</SelectItem>
              <SelectItem value="empresarial">Empresarial</SelectItem>
              <SelectItem value="trial">Trial</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(0); }}>
            <SelectTrigger className="h-10"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              <SelectItem value="active">Ativo</SelectItem>
              <SelectItem value="trial">Trial</SelectItem>
              <SelectItem value="past_due">Inadimplente</SelectItem>
              <SelectItem value="cancelled">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-slate-500">{filtered.length} tenants</span>
          <Select value={orderBy} onValueChange={setOrderBy}>
            <SelectTrigger className="h-9 w-[200px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Mais recentes</SelectItem>
              <SelectItem value="mrr">Maior MRR</SelectItem>
              <SelectItem value="alpha">Alfabético</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="border-slate-200 shadow-none overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="text-xs">Loja</TableHead>
              <TableHead className="text-xs">Responsável</TableHead>
              <TableHead className="text-xs">Plano</TableHead>
              <TableHead className="text-xs">Status</TableHead>
              <TableHead className="text-xs">Desde</TableHead>
              <TableHead className="text-xs">Último acesso</TableHead>
              <TableHead className="text-xs text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}><TableCell colSpan={7}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
              ))
            ) : pageRows.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-sm text-slate-500">Nenhum tenant encontrado</TableCell></TableRow>
            ) : (
              pageRows.map((t) => (
                <TableRow key={t.id} className="hover:bg-slate-50">
                  <TableCell>
                    <div className="font-medium text-sm text-slate-900">{t.store_name}</div>
                    <div className="text-xs text-slate-500">{t.slug}</div>
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">{t.owner_email}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs capitalize">{t.plan}</Badge></TableCell>
                  <TableCell><StatusBadge status={t.status} /></TableCell>
                  <TableCell className="text-xs text-slate-600">{new Date(t.created_at).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell className="text-xs text-slate-600">{t.last_sign_in_at ? new Date(t.last_sign_in_at).toLocaleDateString("pt-BR") : "—"}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button size="sm" variant="outline" className="h-8" onClick={() => navigate({ to: "/admin/tenants/$id", params: { id: t.id } })}>
                        <Eye className="w-3.5 h-3.5 mr-1" /> Ver ficha
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" title="Impersonar" disabled>
                        <UserCheck className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" title="Anotar"
                        onClick={() => navigate({ to: "/admin/tenants/$id", params: { id: t.id }, hash: "notas" })}>
                        <StickyNote className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {filtered.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <span className="text-xs text-slate-500">Página {page + 1} de {totalPages}</span>
            <div className="flex gap-1">
              <Button size="icon" variant="outline" className="h-8 w-8" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="outline" className="h-8 w-8" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
