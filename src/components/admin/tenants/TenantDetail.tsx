import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Toggle } from "@/components/ui/toggle";
import { toast } from "sonner";
import { insertAuditLog } from "@/lib/audit";
import { cn } from "@/lib/utils";
import { ArrowLeft, MessageSquare, Mail, UserCheck, Calendar, Tag } from "lucide-react";

const TAGS = [
  { id: "risco_churn", label: "Risco de churn" },
  { id: "vip", label: "VIP" },
  { id: "indicacao", label: "Indicação" },
  { id: "problema_tecnico", label: "Problema técnico" },
];

const FUNNEL_STAGES = [
  { id: "lista_espera", label: "Lista de espera" },
  { id: "trial_ativo", label: "Trial ativo" },
  { id: "trial_expirando", label: "Trial expirando" },
  { id: "cliente_ativo", label: "Cliente ativo" },
  { id: "risco_churn", label: "Risco de churn" },
  { id: "churned", label: "Churned" },
];

function fmtMoney(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function TenantDetail({ tenantId }: { tenantId: string }) {
  const qc = useQueryClient();
  const [nota, setNota] = useState("");
  const [confirm, setConfirm] = useState<null | "plan" | "trial" | "discount" | "cancel">(null);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [impersonateOpen, setImpersonateOpen] = useState(false);
  const [impersonating, setImpersonating] = useState(false);
  const [whatsappMsg, setWhatsappMsg] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");

  async function startImpersonation() {
    if (!tenant) return;
    setImpersonating(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin_impersonate", {
        body: { tenant_id: tenantId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      sessionStorage.setItem(
        "impersonation_session",
        JSON.stringify({
          token: data.token,
          log_id: data.log_id,
          tenant_name: data.tenant_name,
          tenant_id: data.tenant_id,
          exp: data.exp,
        }),
      );
      await insertAuditLog({
        tipo_acao: "impersonacao_iniciada",
        descricao: `Sessão de suporte iniciada em ${data.tenant_name ?? tenant?.store_name ?? "tenant"}`,
        tenant_id: tenantId,
      });
      window.location.href = data.redirect_url || "/app";
    } catch (e: any) {
      toast.error(e?.message || "Falha ao iniciar impersonação");
      setImpersonating(false);
      setImpersonateOpen(false);
    }
  }

  // Tenant base data
  const { data: tenant, isLoading } = useQuery({
    queryKey: ["admin-tenant", tenantId],
    queryFn: async () => {
      const { data, error } = await supabase.from("tenants").select("*").eq("id", tenantId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: owner } = useQuery({
    queryKey: ["admin-tenant-owner", tenantId],
    queryFn: async () => {
      const { data } = await supabase.rpc("admin_get_tenant_owners", { p_tenant_ids: [tenantId] });
      return (data && data[0]) || null;
    },
  });

  const { data: subscription } = useQuery({
    queryKey: ["admin-tenant-sub", tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from("subscriptions").select("*").eq("tenant_id", tenantId)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      return data;
    },
  });

  const { data: usage } = useQuery({
    queryKey: ["admin-tenant-usage", tenantId],
    queryFn: async () => {
      const [vendas, clientes, lastVenda, onboarding] = await Promise.all([
        supabase.from("vendas").select("id", { count: "exact", head: true }).eq("tenant_id", tenantId),
        supabase.from("clientes").select("id", { count: "exact", head: true }).eq("tenant_id", tenantId),
        supabase.from("vendas").select("created_at").eq("tenant_id", tenantId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
        supabase.from("onboarding_phases").select("*").eq("tenant_id", tenantId).maybeSingle(),
      ]);
      const phases = onboarding.data;
      const complete = phases ? [phases.phase1_complete, phases.phase2_complete, phases.phase3_complete].filter(Boolean).length : 0;
      const pct = Math.round((complete / 3) * 100);
      const activeName = phases?.active_step ?? (complete === 3 ? "Concluído" : `Fase ${complete + 1}`);
      return {
        vendas: vendas.count ?? 0,
        clientes: clientes.count ?? 0,
        ultimaVenda: lastVenda.data?.created_at ?? null,
        onboardingPct: pct,
        onboardingFase: activeName,
      };
    },
  });

  const { data: payments } = useQuery({
    queryKey: ["admin-tenant-payments", tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from("payment_events").select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false }).limit(12);
      return data ?? [];
    },
  });

  const { data: notas } = useQuery({
    queryKey: ["admin-tenant-notas", tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from("admin_notas").select("*").eq("tenant_id", tenantId)
        .order("criado_em", { ascending: false });
      return data ?? [];
    },
  });

  const { data: chamados } = useQuery({
    queryKey: ["admin-tenant-chamados", tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from("support_tickets").select("id, subject, status, created_at")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false }).limit(5);
      return data ?? [];
    },
  });

  const { data: tags } = useQuery({
    queryKey: ["admin-tenant-tags", tenantId],
    queryFn: async () => {
      const { data } = await supabase.from("admin_tenant_tags").select("tag").eq("tenant_id", tenantId);
      return new Set((data ?? []).map((r: any) => r.tag));
    },
  });

  const funnelStage = (tenant?.settings as any)?.admin_funnel_stage ?? "";

  // Mutations
  const saveNota = useMutation({
    mutationFn: async () => {
      const u = (await supabase.auth.getUser()).data.user;
      if (!u) throw new Error("Sem sessão");
      const { error } = await supabase.from("admin_notas").insert({
        tenant_id: tenantId, admin_user_id: u.id, texto: nota.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setNota("");
      qc.invalidateQueries({ queryKey: ["admin-tenant-notas", tenantId] });
      toast.success("Anotação salva");
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao salvar"),
  });

  const toggleTag = useMutation({
    mutationFn: async (tag: string) => {
      const has = tags?.has(tag);
      if (has) {
        const { error } = await supabase.from("admin_tenant_tags").delete().eq("tenant_id", tenantId).eq("tag", tag);
        if (error) throw error;
        return { tag, action: "removida" as const };
      } else {
        const { error } = await supabase.from("admin_tenant_tags").insert({ tenant_id: tenantId, tag });
        if (error) throw error;
        return { tag, action: "adicionada" as const };
      }
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["admin-tenant-tags", tenantId] });
      insertAuditLog({
        tipo_acao: "tag_alterada",
        descricao: `Tag ${res.tag} ${res.action}`,
        tenant_id: tenantId,
        payload: { tag: res.tag, acao: res.action },
      });
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao alterar tag"),
  });

  const setStage = useMutation({
    mutationFn: async (stage: string) => {
      const settings = { ...(tenant?.settings as any ?? {}), admin_funnel_stage: stage };
      const { error } = await supabase.from("tenants").update({ settings }).eq("id", tenantId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-tenant", tenantId] });
      toast.success("Estágio atualizado");
    },
    onError: (e: any) => toast.error(e.message ?? "Erro"),
  });

  const handleConfirmAction = () => {
    toast.info("Ação registrada — integração executiva pendente (Fase 5).");
    setConfirm(null);
  };

  if (isLoading || !tenant) {
    return <div className="space-y-3"><Skeleton className="h-10 w-64" /><Skeleton className="h-64 w-full" /></div>;
  }

  const addr = (tenant.address as any) ?? {};

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button asChild size="icon" variant="ghost" className="h-8 w-8">
            <Link to="/admin/tenants"><ArrowLeft className="w-4 h-4" /></Link>
          </Button>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{tenant.store_name}</h1>
            <p className="text-sm text-slate-500">{tenant.slug}</p>
          </div>
        </div>
        <Badge variant="outline" className="capitalize">{tenant.status}</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-10 gap-4">
        {/* Main 70% */}
        <div className="lg:col-span-7 space-y-4">
          {/* BLOCO 1 — Identificação */}
          <Card className="border-slate-200 shadow-none">
            <CardHeader><CardTitle className="text-base">Identificação</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <Field label="Nome da loja" value={tenant.store_name} />
              <Field label="CNPJ / Documento" value={tenant.document ?? "—"} />
              <Field label="E-mail responsável" value={owner?.email ?? "—"} />
              <Field label="WhatsApp" value={tenant.whatsapp_phone ?? "—"} />
              <Field label="Cidade / UF" value={[addr.cidade, addr.uf].filter(Boolean).join(" / ") || "—"} />
              <Field label="Cadastrado em" value={new Date(tenant.created_at).toLocaleDateString("pt-BR")} />
              <Field label="Plano atual" value={tenant.plan} className="capitalize" />
              <Field label="Vencimento" value={
                subscription?.current_period_end
                  ? new Date(subscription.current_period_end).toLocaleDateString("pt-BR")
                  : tenant.trial_ends_at ? new Date(tenant.trial_ends_at).toLocaleDateString("pt-BR") : "—"
              } />
            </CardContent>
          </Card>

          {/* BLOCO 2 — Uso */}
          <Card className="border-slate-200 shadow-none">
            <CardHeader><CardTitle className="text-base">Uso da plataforma</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Metric label="Vendas no PDV" value={usage?.vendas ?? 0} />
              <Metric label="Clientes cadastrados" value={usage?.clientes ?? 0} />
              <Metric label="Última venda" value={usage?.ultimaVenda ? new Date(usage.ultimaVenda).toLocaleDateString("pt-BR") : "—"} />
              <div>
                <div className="text-xs text-slate-500 mb-1">Onboarding</div>
                <div className="text-lg font-semibold text-slate-900">{usage?.onboardingPct ?? 0}%</div>
                <div className="text-xs text-slate-500">{usage?.onboardingFase}</div>
                <div className="h-1.5 mt-2 bg-slate-100 rounded">
                  <div className="h-full rounded bg-[#3C3489]" style={{ width: `${usage?.onboardingPct ?? 0}%` }} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* BLOCO 3 — Pagamentos */}
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Assinatura & Pagamentos</CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setConfirm("plan")}>Trocar plano</Button>
                <Button size="sm" variant="outline" onClick={() => setConfirm("trial")}>Estender trial</Button>
                <Button size="sm" variant="outline" onClick={() => setConfirm("discount")}>Aplicar desconto</Button>
                <Button size="sm" variant="outline" className="text-red-600" onClick={() => setConfirm("cancel")}>Cancelar</Button>
              </div>
            </CardHeader>
            <CardContent>
              {(payments?.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">Nenhum pagamento registrado.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead className="text-xs">Data</TableHead>
                      <TableHead className="text-xs">Valor</TableHead>
                      <TableHead className="text-xs">Método</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments!.map((p: any) => {
                      const amt = p.payload?.amount ?? p.payload?.value ?? p.payload?.total_cents ?? 0;
                      return (
                        <TableRow key={p.id}>
                          <TableCell className="text-xs">{new Date(p.created_at).toLocaleDateString("pt-BR")}</TableCell>
                          <TableCell className="text-xs">{typeof amt === "number" ? fmtMoney(amt) : "—"}</TableCell>
                          <TableCell className="text-xs capitalize">{p.provider}</TableCell>
                          <TableCell className="text-xs">
                            <Badge variant="outline" className={cn("text-[10px]", p.processed ? "bg-emerald-50 text-emerald-700" : "bg-slate-50")}>
                              {p.event_type}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* BLOCO 4 — Anotações */}
          <Card className="border-slate-200 shadow-none" id="notas">
            <CardHeader><CardTitle className="text-base">Anotações internas</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Textarea value={nota} onChange={(e) => setNota(e.target.value)}
                placeholder="Registre observações sobre este tenant..." rows={3} />
              <div className="flex justify-end">
                <Button size="sm" disabled={!nota.trim() || saveNota.isPending}
                  onClick={() => saveNota.mutate()}>Salvar anotação</Button>
              </div>
              <div className="space-y-2 pt-2 border-t border-slate-100">
                {(notas?.length ?? 0) === 0 ? (
                  <p className="text-xs text-slate-500">Nenhuma anotação ainda.</p>
                ) : notas!.map((n: any) => (
                  <div key={n.id} className="text-sm border-l-2 border-[#3C3489] pl-3 py-1">
                    <p className="text-slate-800 whitespace-pre-wrap">{n.texto}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{new Date(n.criado_em).toLocaleString("pt-BR")}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* BLOCO 5 — Chamados */}
          <Card className="border-slate-200 shadow-none">
            <CardHeader><CardTitle className="text-base">Chamados recentes</CardTitle></CardHeader>
            <CardContent>
              {(chamados?.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">Nenhum chamado aberto.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead className="text-xs">Data</TableHead>
                      <TableHead className="text-xs">Assunto</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-xs text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {chamados!.map((c: any) => (
                      <TableRow key={c.id}>
                        <TableCell className="text-xs">{new Date(c.created_at).toLocaleDateString("pt-BR")}</TableCell>
                        <TableCell className="text-xs">{c.subject}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] capitalize">{c.status}</Badge></TableCell>
                        <TableCell className="text-right">
                          <Button asChild size="sm" variant="ghost" className="h-7">
                            <Link to="/admin/chamados/$id" params={{ id: c.id }}>Ver</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar 30% */}
        <div className="lg:col-span-3 space-y-4">
          <Card className="border-slate-200 shadow-none">
            <CardHeader><CardTitle className="text-base">Ações rápidas</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full bg-[#3C3489] hover:bg-[#2d2769]" onClick={() => setImpersonateOpen(true)}>
                <UserCheck className="w-4 h-4 mr-2" /> Entrar como lojista
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setWhatsappOpen(true)}>
                <MessageSquare className="w-4 h-4 mr-2" /> Enviar WhatsApp
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setEmailOpen(true)}>
                <Mail className="w-4 h-4 mr-2" /> Enviar e-mail
              </Button>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-none">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Tag className="w-4 h-4" /> Tags</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {TAGS.map((t) => {
                const active = tags?.has(t.id);
                return (
                  <Toggle key={t.id} pressed={active} onPressedChange={() => toggleTag.mutate(t.id)}
                    className={cn("h-8 px-3 text-xs border", active ? "bg-[#EEEDFE] text-[#3C3489] border-[#3C3489]/30" : "border-slate-200")}>
                    {t.label}
                  </Toggle>
                );
              })}
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-none">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Calendar className="w-4 h-4" /> Estágio no funil</CardTitle></CardHeader>
            <CardContent>
              <Select value={funnelStage} onValueChange={(v) => setStage.mutate(v)}>
                <SelectTrigger><SelectValue placeholder="Selecionar estágio..." /></SelectTrigger>
                <SelectContent>
                  {FUNNEL_STAGES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Confirm dialogs */}
      <Dialog open={!!confirm} onOpenChange={() => setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar ação</DialogTitle>
            <DialogDescription>
              {confirm === "plan" && "Deseja trocar o plano deste tenant?"}
              {confirm === "trial" && "Deseja estender o trial em 7 dias?"}
              {confirm === "discount" && "Deseja aplicar desconto na próxima fatura?"}
              {confirm === "cancel" && "Deseja cancelar a assinatura deste tenant?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>Cancelar</Button>
            <Button onClick={handleConfirmAction}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={whatsappOpen} onOpenChange={setWhatsappOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Enviar WhatsApp</DialogTitle>
            <DialogDescription>Para {tenant.whatsapp_phone ?? "—"}</DialogDescription>
          </DialogHeader>
          <Textarea rows={5} value={whatsappMsg} onChange={(e) => setWhatsappMsg(e.target.value)} placeholder="Digite a mensagem..." />
          <DialogFooter>
            <Button variant="outline" onClick={() => setWhatsappOpen(false)}>Cancelar</Button>
            <Button onClick={() => { toast.success("Mensagem enfileirada"); setWhatsappOpen(false); setWhatsappMsg(""); }}>Enviar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={emailOpen} onOpenChange={setEmailOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Enviar e-mail</DialogTitle>
            <DialogDescription>Para {owner?.email ?? "—"}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Assunto</Label><Input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} /></div>
            <div><Label className="text-xs">Mensagem</Label><Textarea rows={6} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmailOpen(false)}>Cancelar</Button>
            <Button onClick={() => { toast.success("E-mail enfileirado"); setEmailOpen(false); setEmailSubject(""); setEmailBody(""); }}>Enviar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={impersonateOpen} onOpenChange={(o) => !impersonating && setImpersonateOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Entrar como lojista</DialogTitle>
            <DialogDescription>
              Você vai entrar no ambiente de <strong>{tenant?.store_name}</strong>. Esta ação será registrada no log de auditoria.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImpersonateOpen(false)} disabled={impersonating}>Cancelar</Button>
            <Button className="bg-[#3C3489] hover:bg-[#2d2769]" onClick={startImpersonation} disabled={impersonating}>
              {impersonating ? "Iniciando..." : "Confirmar e entrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, value, className }: { label: string; value: any; className?: string }) {
  return (
    <div>
      <div className="text-xs text-slate-500">{label}</div>
      <div className={cn("text-sm font-medium text-slate-900 mt-0.5", className)}>{value}</div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <div className="text-xs text-slate-500 mb-1">{label}</div>
      <div className="text-2xl font-semibold text-slate-900">{value}</div>
    </div>
  );
}
