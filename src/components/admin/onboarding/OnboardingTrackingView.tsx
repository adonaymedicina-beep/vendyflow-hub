/**
 * VENDY360-DOC — Admin · Onboarding Tracking (UI)
 * Painel para acompanhar progresso de onboarding por tenant e
 * disparar nudges proativos via WhatsApp.
 */

import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listarOnboardingTenants,
  enviarNudgeOnboarding,
  STEPS_LABELS,
  ONBOARDING_STEPS,
  type TenantOnboardingRow,
} from "@/lib/admin/onboarding-tracking.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Check, ChevronDown, ChevronRight, Circle, ArrowRight, Send, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { insertAuditLog } from "@/lib/audit";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type FilterKey = "todos" | "travados" | "progresso" | "completos";
const PAGE_SIZE = 25;

export function OnboardingTrackingView() {
  const fetchFn = useServerFn(listarOnboardingTenants);
  const nudgeFn = useServerFn(enviarNudgeOnboarding);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "onboarding-tracking"],
    queryFn: () => fetchFn({}),
  });

  const [filter, setFilter] = useState<FilterKey>("todos");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [nudgeTarget, setNudgeTarget] = useState<TenantOnboardingRow | null>(null);
  const [nudgeText, setNudgeText] = useState("");

  const rows = data ?? [];

  const kpis = useMemo(() => {
    const ativos = rows.filter((r) => r.status !== "canceled");
    const completos = ativos.filter((r) => r.onboarding_completed_at);
    const today = new Date().toISOString().slice(0, 10);
    const completosHoje = completos.filter((r) => r.onboarding_completed_at?.slice(0, 10) === today);
    const travados = rows.filter(
      (r) => !r.onboarding_completed_at && r.progress_pct < 50 && r.hours_since_progress >= 48,
    );
    return {
      pct: ativos.length ? Math.round((completos.length / ativos.length) * 100) : 0,
      completos: completos.length,
      total: ativos.length,
      travadosFase1: travados.length,
      completosHoje: completosHoje.length,
    };
  }, [rows]);

  const filtered = useMemo(() => {
    const f = rows.filter((r) => {
      if (filter === "travados") return !r.onboarding_completed_at && r.hours_since_progress >= 48;
      if (filter === "progresso") return !r.onboarding_completed_at && r.hours_since_progress < 48;
      if (filter === "completos") return !!r.onboarding_completed_at;
      return true;
    });
    return f.sort((a, b) => b.hours_since_progress - a.hours_since_progress);
  }, [rows, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const nudgeMutation = useMutation({
    mutationFn: (input: { tenant_id: string; mensagem: string }) => nudgeFn({ data: input }),
    onSuccess: (res: any, vars) => {
      toast.success(`Nudge enviado para ${res.store_name}`);
      qc.invalidateQueries({ queryKey: ["admin", "onboarding-tracking"] });
      insertAuditLog({
        tipo_acao: "nudge_enviado",
        descricao: `Nudge de onboarding enviado para ${res.store_name}`,
        tenant_id: vars.tenant_id,
        payload: { mensagem: vars.mensagem },
      });
      setNudgeTarget(null);
    },
    onError: (e: any) => toast.error(e?.message || "Falha ao enviar nudge"),
  });

  function openNudge(row: TenantOnboardingRow) {
    setNudgeTarget(row);
    setNudgeText(
      `Oi! Vi que você ainda não finalizou a configuração da ${row.store_name} no Vendy360. Posso te ajudar? É só responder aqui 😊`,
    );
  }

  function nudgeDisabled(row: TenantOnboardingRow) {
    if (!row.last_nudge_at) return false;
    return Date.now() - new Date(row.last_nudge_at).getTime() < 24 * 3600 * 1000;
  }

  return (
    <TooltipProvider>
      <div className="space-y-6 p-6">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Onboarding Tracking</h1>
          <p className="text-sm text-muted-foreground">Progresso de ativação de cada tenant e ações proativas.</p>
        </header>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Completaram onboarding</CardTitle></CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">{kpis.pct}%</div>
              <p className="text-xs text-muted-foreground mt-1">{kpis.completos} de {kpis.total} tenants ativos</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Travados na Fase 1</CardTitle></CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold text-amber-600">{kpis.travadosFase1}</div>
              <p className="text-xs text-muted-foreground mt-1">Sem progresso há +48h e &lt;50%</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Completaram hoje</CardTitle></CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold text-emerald-600">{kpis.completosHoje}</div>
              <p className="text-xs text-muted-foreground mt-1">Atingiram 100% em {format(new Date(), "dd/MM")}</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">Tenants</CardTitle>
            <Tabs value={filter} onValueChange={(v) => { setFilter(v as FilterKey); setPage(1); }}>
              <TabsList>
                <TabsTrigger value="todos">Todos</TabsTrigger>
                <TabsTrigger value="travados">Travados</TabsTrigger>
                <TabsTrigger value="progresso">Em progresso</TabsTrigger>
                <TabsTrigger value="completos">Completos</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Carregando…
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-8"></TableHead>
                        <TableHead>Loja</TableHead>
                        <TableHead>Cadastrado em</TableHead>
                        <TableHead>Fase atual</TableHead>
                        <TableHead className="w-[220px]">Progresso</TableHead>
                        <TableHead>Sem progresso há</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pageRows.map((row) => {
                        const isExpanded = expanded === row.tenant_id;
                        const disabled = nudgeDisabled(row);
                        return (
                          <>
                            <TableRow
                              key={row.tenant_id}
                              className="cursor-pointer"
                              onClick={() => setExpanded(isExpanded ? null : row.tenant_id)}
                            >
                              <TableCell>
                                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                              </TableCell>
                              <TableCell className="font-medium">{row.store_name}</TableCell>
                              <TableCell className="text-sm text-muted-foreground">
                                {format(new Date(row.created_at), "dd/MM/yyyy", { locale: ptBR })}
                              </TableCell>
                              <TableCell>
                                {row.onboarding_completed_at ? (
                                  <Badge variant="outline" className="border-emerald-300 text-emerald-700">Completo</Badge>
                                ) : (
                                  <span className="text-sm">{row.active_step ? STEPS_LABELS[row.active_step] ?? row.active_step : "—"}</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Progress value={row.progress_pct} className="h-2" />
                                  <span className="text-xs text-muted-foreground w-9 text-right">{row.progress_pct}%</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant={row.hours_since_progress >= 48 ? "destructive" : "secondary"}
                                  className="font-normal"
                                >
                                  {row.hours_since_progress < 24
                                    ? `${row.hours_since_progress}h`
                                    : `${Math.floor(row.hours_since_progress / 24)}d`}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="flex justify-end gap-2">
                                  {disabled ? (
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <span>
                                          <Button size="sm" variant="outline" disabled>
                                            <Send className="h-3 w-3 mr-1" /> Nudge
                                          </Button>
                                        </span>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        Nudge enviado há {Math.round((Date.now() - new Date(row.last_nudge_at!).getTime()) / 36e5)}h
                                      </TooltipContent>
                                    </Tooltip>
                                  ) : (
                                    <Button size="sm" variant="outline" onClick={() => openNudge(row)} disabled={!row.whatsapp_phone}>
                                      <Send className="h-3 w-3 mr-1" /> Nudge
                                    </Button>
                                  )}
                                  <Button asChild size="sm" variant="ghost">
                                    <Link to="/admin/tenants/$id" params={{ id: row.tenant_id }}>
                                      Ver ficha <ExternalLink className="h-3 w-3 ml-1" />
                                    </Link>
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                            {isExpanded && (
                              <TableRow key={row.tenant_id + "-exp"} className="bg-muted/30 hover:bg-muted/30">
                                <TableCell></TableCell>
                                <TableCell colSpan={6} className="py-4">
                                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {ONBOARDING_STEPS.map((step) => {
                                      const done = row.steps_completed.includes(step);
                                      const active = !done && row.active_step === step;
                                      return (
                                        <div key={step} className="flex items-center gap-2 text-sm">
                                          {done ? (
                                            <Check className="h-4 w-4 text-emerald-600" />
                                          ) : active ? (
                                            <ArrowRight className="h-4 w-4 text-blue-600" />
                                          ) : (
                                            <Circle className="h-4 w-4 text-muted-foreground" />
                                          )}
                                          <span className={done ? "text-foreground" : "text-muted-foreground"}>
                                            {STEPS_LABELS[step]}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                          </>
                        );
                      })}
                      {pageRows.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                            Nenhum tenant para este filtro.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 text-sm">
                    <span className="text-muted-foreground">
                      Página {page} de {totalPages} · {filtered.length} tenants
                    </span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Anterior</Button>
                      <Button size="sm" variant="outline" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>Próxima</Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Dialog open={!!nudgeTarget} onOpenChange={(o) => !o && setNudgeTarget(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Enviar nudge — {nudgeTarget?.store_name}</DialogTitle>
              <DialogDescription>
                Mensagem será enviada via WhatsApp para {nudgeTarget?.whatsapp_phone}.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              rows={6}
              value={nudgeText}
              onChange={(e) => setNudgeText(e.target.value)}
              className="resize-none"
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setNudgeTarget(null)}>Cancelar</Button>
              <Button
                onClick={() => nudgeTarget && nudgeMutation.mutate({ tenant_id: nudgeTarget.tenant_id, mensagem: nudgeText })}
                disabled={nudgeMutation.isPending || nudgeText.trim().length < 5}
              >
                {nudgeMutation.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Send className="h-4 w-4 mr-1" />}
                Enviar nudge
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
