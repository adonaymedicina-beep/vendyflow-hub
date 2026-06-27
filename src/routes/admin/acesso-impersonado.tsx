import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/admin/acesso-impersonado")({
  component: AcessoImpersonadoPage,
});

function fmtDur(s?: number | null) {
  if (s == null) return "—";
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
}

function AcessoImpersonadoPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-impersonation-log"],
    queryFn: async () => {
      const { data: logs, error } = await supabase
        .from("admin_impersonation_log")
        .select("id, admin_user_id, tenant_id, iniciado_em, encerrado_em, duracao_segundos")
        .order("iniciado_em", { ascending: false })
        .limit(50);
      if (error) throw error;
      const tenantIds = Array.from(new Set((logs ?? []).map((l) => l.tenant_id)));
      const adminIds = Array.from(new Set((logs ?? []).map((l) => l.admin_user_id)));
      const [{ data: tenants }, { data: members }] = await Promise.all([
        tenantIds.length
          ? supabase.from("tenants").select("id, store_name").in("id", tenantIds)
          : Promise.resolve({ data: [] as any[] }),
        adminIds.length
          ? supabase.from("tenant_members").select("user_id, nome_completo").in("user_id", adminIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);
      const tmap = new Map((tenants ?? []).map((t: any) => [t.id, t.store_name]));
      const amap = new Map((members ?? []).map((m: any) => [m.user_id, m.nome_completo]));
      return (logs ?? []).map((l) => ({
        ...l,
        tenant_name: tmap.get(l.tenant_id) ?? l.tenant_id.slice(0, 8),
        admin_name: amap.get(l.admin_user_id) ?? l.admin_user_id.slice(0, 8),
      }));
    },
  });

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Acesso Impersonado</h1>
        <p className="text-sm text-muted-foreground">Últimas 50 sessões em que um admin assumiu identidade de um lojista.</p>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Histórico</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : (data?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">Nenhum acesso registrado ainda.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Admin</TableHead>
                  <TableHead>Loja</TableHead>
                  <TableHead>Início</TableHead>
                  <TableHead>Duração</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data!.map((row) => {
                  const ativo = !row.encerrado_em;
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{row.admin_name}</TableCell>
                      <TableCell>{row.tenant_name}</TableCell>
                      <TableCell className="text-sm">{new Date(row.iniciado_em).toLocaleString("pt-BR")}</TableCell>
                      <TableCell className="text-sm">{fmtDur(row.duracao_segundos)}</TableCell>
                      <TableCell>
                        {ativo ? (
                          <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Ativo</Badge>
                        ) : (
                          <Badge variant="secondary">Encerrado</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
