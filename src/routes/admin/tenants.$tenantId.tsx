/**
 * VENDY360-DOC — Platform Admin · Detalhes do tenant
 * Arquivo: src/routes/admin/tenants.$tenantId.tsx
 *
 * Página completa de um tenant com tabs (Overview, Usuários, Assinatura, Uso,
 * Suporte, Atividade) e ações administrativas com confirmação. Toda ação passa
 * por callAdminApi (platform-admin) e é registrada em auditoria no backend.
 */

import { useEffect, useState } from "react";
import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, PauseCircle, PlayCircle, UserPlus, Calendar } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  AdminPageHeader,
  EmptyState,
  ErrorState,
  KpiSkeleton,
} from "@/components/admin/AdminStates";
import { callAdminApi } from "@/lib/admin-api";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/tenants/$tenantId")({
  component: TenantDetailPage,
});

interface Detail {
  tenant: any;
  members: any[];
  subscription: any | null;
  tickets: any[];
  activity: any[];
  usage: { produtos: number; clientes: number; vendas: number };
}

function TenantDetailPage() {
  const { tenantId } = useParams({ from: "/admin/tenants/$tenantId" });
  const [data, setData] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(false);
    const [tenant, members, sub, tickets, activity, produtos, clientes, vendas] = await Promise.all(
      [
        supabase.from("tenants").select("*").eq("id", tenantId).maybeSingle(),
        supabase
          .from("tenant_members")
          .select("id, nome, role, ativo, created_at")
          .eq("tenant_id", tenantId),
        supabase
          .from("subscriptions")
          .select("*")
          .eq("tenant_id", tenantId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("support_tickets")
          .select("id, subject, status, priority, last_message_at")
          .eq("tenant_id", tenantId)
          .order("last_message_at", { ascending: false })
          .limit(20),
        supabase
          .from("admin_audit_log")
          .select("id, tipo_acao, descricao, criado_em")
          .eq("tenant_id", tenantId)
          .order("criado_em", { ascending: false })
          .limit(20),
        supabase
          .from("produtos")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId),
        supabase
          .from("clientes")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId),
        supabase
          .from("vendas")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId),
      ],
    );

    if (tenant.error || !tenant.data) {
      console.error(tenant.error);
      setError(true);
      setLoading(false);
      return;
    }

    setData({
      tenant: tenant.data,
      members: members.data ?? [],
      subscription: sub.data ?? null,
      tickets: tickets.data ?? [],
      activity: activity.data ?? [],
      usage: {
        produtos: produtos.count ?? 0,
        clientes: clientes.count ?? 0,
        vendas: vendas.count ?? 0,
      },
    });
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId]);

  // Ações administrativas (suspender / reativar / estender trial / impersonar)
  const runAction = async (payload: Record<string, unknown>, successMsg: string) => {
    try {
      await callAdminApi("manage-tenant", { tenant_id: tenantId, ...payload });
      toast.success(successMsg, { description: "Ação registrada em auditoria." });
      load();
    } catch (err: any) {
      toast.error("Falha na operação", { description: err?.message });
    }
  };

  if (loading) {
    return (
      <div>
        <AdminPageHeader title="Tenant" description="Carregando dados do lojista..." />
        <KpiSkeleton />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div>
        <AdminPageHeader title="Tenant" />
        <ErrorState
          title="Tenant não encontrado"
          description="Verifique se o registro ainda existe na plataforma."
          onRetry={load}
        />
      </div>
    );
  }

  const t = data.tenant;
  const isActive = t.status === "active";

  return (
    <div>
      <Link
        to="/admin/tenants"
        className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-700 mb-4"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Voltar para tenants
      </Link>

      <AdminPageHeader
        title={t.store_name}
        description={`slug: ${t.slug} • plano ${t.plan}`}
        actions={
          <>
            <Button
              variant="outline"
              className="h-10 rounded-xl font-black text-xs"
              onClick={() => runAction({ extra_days: 7 }, "Trial estendido em 7 dias")}
            >
              <Calendar className="w-4 h-4 mr-2" />
              +7 dias de trial
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "h-10 rounded-xl font-black text-xs",
                    isActive ? "text-amber-600" : "text-emerald-600",
                  )}
                >
                  {isActive ? (
                    <PauseCircle className="w-4 h-4 mr-2" />
                  ) : (
                    <PlayCircle className="w-4 h-4 mr-2" />
                  )}
                  {isActive ? "Suspender" : "Reativar"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle className="font-black">
                    {isActive ? "Suspender este tenant?" : "Reativar este tenant?"}
                  </AlertDialogTitle>
                  <AlertDialogDescription className="font-bold">
                    {isActive
                      ? `Os usuários de ${t.store_name} perderão o acesso imediatamente.`
                      : `${t.store_name} voltará a ter acesso completo à plataforma.`}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="font-black">Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    className="font-black"
                    onClick={() =>
                      runAction(
                        { status: isActive ? "suspended" : "active" },
                        isActive ? "Tenant suspenso" : "Tenant reativado",
                      )
                    }
                  >
                    Confirmar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Button
              className="h-10 rounded-xl font-black text-xs bg-slate-900"
              onClick={async () => {
                try {
                  const res = await callAdminApi("impersonate-tenant", {
                    tenant_id: tenantId,
                    duration_minutes: 30,
                  });
                  toast.success("Impersonação iniciada", {
                    description: `Somente leitura até ${new Date(res.expires_at).toLocaleTimeString("pt-BR")}.`,
                  });
                  window.location.href = "/app";
                } catch (err: any) {
                  toast.error("Falha ao impersonar", { description: err?.message });
                }
              }}
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Acessar como tenant
            </Button>
          </>
        }
      />

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-white rounded-2xl p-1 h-12 border border-slate-100 flex-wrap">
          {[
            ["overview", "Overview"],
            ["usuarios", "Usuários"],
            ["assinatura", "Assinatura"],
            ["uso", "Uso"],
            ["suporte", "Suporte"],
            ["atividade", "Atividade"],
          ].map(([v, l]) => (
            <TabsTrigger key={v} value={v} className="rounded-xl font-black text-xs">
              {l}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            {[
              ["Plano", t.plan],
              ["Status", t.status],
              ["Criado em", new Date(t.created_at).toLocaleDateString("pt-BR")],
              [
                "Trial até",
                t.trial_ends_at ? new Date(t.trial_ends_at).toLocaleDateString("pt-BR") : "—",
              ],
              ["Usuários", String(data.members.length)],
              ["WhatsApp", t.whatsapp_phone ?? "não configurado"],
              [
                "Onboarding",
                t.onboarding_completed_at
                  ? new Date(t.onboarding_completed_at).toLocaleDateString("pt-BR")
                  : "pendente",
              ],
              ["Documento", t.document ?? "—"],
            ].map(([k, v]) => (
              <Card key={k} className="border-none shadow-sm bg-white rounded-[24px]">
                <CardContent className="pt-6">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {k}
                  </p>
                  <p className="text-lg font-black text-slate-900 mt-1 truncate">{v}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="usuarios">
          <Card className="border-none shadow-sm bg-white rounded-[28px]">
            <CardContent className="p-6">
              {data.members.length === 0 ? (
                <EmptyState
                  title="Nenhum usuário vinculado"
                  description="Este tenant ainda não convidou membros para a equipe."
                  className="border-none"
                />
              ) : (
                <div className="divide-y divide-slate-50">
                  {data.members.map((m) => (
                    <div key={m.id} className="py-4 flex items-center justify-between">
                      <div>
                        <p className="font-black text-slate-800 text-sm">{m.nome ?? "Sem nome"}</p>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                          {m.role}
                        </p>
                      </div>
                      <Badge
                        className={cn(
                          "border-none font-black text-[10px] uppercase",
                          m.ativo
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-slate-100 text-slate-400",
                        )}
                      >
                        {m.ativo ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assinatura">
          <Card className="border-none shadow-sm bg-white rounded-[28px]">
            <CardContent className="p-6">
              {!data.subscription ? (
                <EmptyState
                  title="Sem assinatura registrada"
                  description="O tenant está em trial ou ainda não concluiu o checkout."
                  className="border-none"
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    ["Plano", data.subscription.plan ?? "—"],
                    ["Status", data.subscription.status],
                    ["Ciclo", data.subscription.billing_cycle],
                    [
                      "Valor",
                      `R$ ${((data.subscription.price_cents ?? 0) / 100).toLocaleString("pt-BR")}`,
                    ],
                    [
                      "Próxima cobrança",
                      data.subscription.current_period_end
                        ? new Date(data.subscription.current_period_end).toLocaleDateString("pt-BR")
                        : "—",
                    ],
                    ["Provedor", data.subscription.payment_provider],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-slate-50 rounded-2xl p-4">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        {k}
                      </p>
                      <p className="text-sm font-black text-slate-800 mt-1">{v}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="uso">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              ["Produtos", data.usage.produtos],
              ["Clientes", data.usage.clientes],
              ["Vendas", data.usage.vendas],
            ].map(([k, v]) => (
              <Card key={String(k)} className="border-none shadow-sm bg-white rounded-[24px]">
                <CardContent className="pt-6">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {k}
                  </p>
                  <p className="text-2xl font-black text-slate-900 mt-1">
                    {Number(v).toLocaleString("pt-BR")}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="suporte">
          <Card className="border-none shadow-sm bg-white rounded-[28px]">
            <CardContent className="p-6">
              {data.tickets.length === 0 ? (
                <EmptyState
                  title="Nenhum chamado deste tenant"
                  description="Quando o lojista abrir um chamado, ele aparece aqui."
                  className="border-none"
                />
              ) : (
                <div className="divide-y divide-slate-50">
                  {data.tickets.map((k) => (
                    <div key={k.id} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-black text-slate-800 text-sm truncate">{k.subject}</p>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                          {k.priority} • {k.status}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold text-slate-300 whitespace-nowrap">
                        {new Date(k.last_message_at).toLocaleString("pt-BR")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="atividade">
          <Card className="border-none shadow-sm bg-white rounded-[28px]">
            <CardContent className="p-6">
              {data.activity.length === 0 ? (
                <EmptyState
                  title="Nenhuma ação administrativa"
                  description="Alterações de plano, suspensões e impersonações ficam registradas aqui."
                  className="border-none"
                />
              ) : (
                <div className="divide-y divide-slate-50">
                  {data.activity.map((a) => (
                    <div key={a.id} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-black text-slate-800 text-sm">{a.tipo_acao}</p>
                        <p className="text-xs font-bold text-slate-400 truncate">{a.descricao}</p>
                      </div>
                      <span className="text-[10px] font-bold text-slate-300 whitespace-nowrap">
                        {new Date(a.criado_em).toLocaleString("pt-BR")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
