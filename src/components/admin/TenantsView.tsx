/**
 * VENDY360-DOC — View do Painel Admin — TenantsView
 * Arquivo: src/components/admin/TenantsView.tsx
 *
 * Visão do super admin (acessível apenas via /admin).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, PauseCircle, PlayCircle, UserPlus, Trash2, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { callAdminApi } from "@/lib/admin-api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function TenantsView() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchTenants();
  }, []);

  const fetchTenants = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("tenants")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) console.error(error);
    else setTenants(data || []);
    setLoading(false);
  };

  const handleStatusChange = async (tenantId: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "suspended" : "active";
    try {
      await callAdminApi("manage-tenant", { tenant_id: tenantId, status: newStatus });
      toast.success(`Tenant ${newStatus === "active" ? "Reativado" : "Suspenso"}`, {
        description: "A operação foi realizada com sucesso e registrada em auditoria.",
      });
      fetchTenants();
    } catch (err) {
      toast.error("Erro na operação", {
        description: "Não foi possível alterar o status do tenant.",
      });
    }
  };

  const filteredTenants = tenants.filter(
    (t) =>
      t.store_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.slug.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
      <CardHeader className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <CardTitle className="text-lg font-black text-slate-900">Gestão de Tenants</CardTitle>
          <CardDescription className="font-bold">
            Controle total de lojistas da plataforma
          </CardDescription>
        </div>
        <div className="flex gap-4">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar loja ou slug..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-11 bg-slate-50 border-none font-bold rounded-xl"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[650px]">
          {loading ? (
            <div className="p-12 text-center text-slate-400 font-black uppercase text-xs tracking-widest animate-pulse">
              Carregando base de tenants...
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {filteredTenants.map((t) => (
                <div
                  key={t.id}
                  className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all group"
                >
                  <Link
                    to="/admin/tenants/$tenantId"
                    params={{ tenantId: t.id }}
                    className="flex items-center gap-4 min-w-0 flex-1"
                  >
                    <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white font-black text-lg">
                      {t.store_name[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-slate-900 group-hover:text-blue-600 transition-colors">
                          {t.store_name}
                        </h4>
                        <Badge
                          variant="outline"
                          className="font-black text-[8px] uppercase border-slate-200"
                        >
                          {t.plan}
                        </Badge>
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                        slug: {t.slug} • Criado em: {new Date(t.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </Link>


                  <div className="flex items-center gap-8">
                    <div className="hidden lg:block text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1">
                        Status
                      </p>
                      <Badge
                        className={cn(
                          "font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none",
                          t.status === "active"
                            ? "bg-emerald-100 text-emerald-600"
                            : t.status === "trial"
                              ? "bg-blue-100 text-blue-600"
                              : t.status === "suspended"
                                ? "bg-amber-100 text-amber-600"
                                : "bg-red-100 text-red-600",
                        )}
                      >
                        {t.status}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Aumentar trial em 7 dias"
                        className="h-10 w-10 text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                        title="Aumentar Trial"
                        onClick={() =>
                          callAdminApi("manage-tenant", { tenant_id: t.id, extra_days: 7 }).then(
                            () => fetchTenants(),
                          )
                        }
                      >
                        <Calendar className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t.status === "active" ? "Suspender tenant" : "Reativar tenant"}
                        className={cn(
                          "h-10 w-10",
                          t.status === "active"
                            ? "text-amber-500 hover:bg-amber-50"
                            : "text-emerald-500 hover:bg-emerald-50",
                        )}
                        onClick={() => handleStatusChange(t.id, t.status)}
                      >
                        {t.status === "active" ? (
                          <PauseCircle className="w-4 h-4" />
                        ) : (
                          <PlayCircle className="w-4 h-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Impersonar tenant"
                        className="h-10 w-10 text-slate-400 hover:text-slate-900 hover:bg-slate-100"
                        title="Impersonate"
                        onClick={async () => {
                          try {
                            const res = await callAdminApi("impersonate-tenant", {
                              tenant_id: t.id,
                              duration_minutes: 30,
                            });
                            toast.success("Impersonação iniciada", {
                              description: `Você está visualizando ${t.store_name} até ${new Date(res.expires_at).toLocaleTimeString()}. Modo somente-leitura.`,
                            });
                            window.location.href = "/app";
                          } catch (err: any) {
                            toast.error("Falha ao impersonar", { description: err?.message });
                          }
                        }}
                      >
                        <UserPlus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
