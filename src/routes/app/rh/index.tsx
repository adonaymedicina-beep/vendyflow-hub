/**
 * VENDY360-DOC — RH — Visão Geral
 * Arquivo: src/routes/app/rh/index.tsx
 *
 * Dashboard de RH: funcionários ativos, ponto do dia e folha pendente.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Users,
  UserCog,
  Fingerprint,
  FileText,
  Calendar,
  AlertCircle,
  TrendingUp,
  Clock,
  ArrowRight,
  UserPlus,
  ShieldAlert,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { notificarFeriasVencendo } from "@/lib/rh.functions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatBRL, toDateISO } from "@/lib/format";

export const Route = createFileRoute("/app/rh/")({
  component: RHDashboard,
});

function RHDashboard() {
  const navigate = useNavigate();

  const notificarFn = useServerFn(notificarFeriasVencendo);
  const notificar = useMutation({
    mutationFn: () => notificarFn(),
    onSuccess: (r) => {
      if (r.total_afetados === 0) {
        toast.success("Nenhum colaborador com férias vencendo.");
      } else if (r.total_enfileiradas === 0) {
        toast.warning(
          `${r.total_afetados} colaborador(es) com férias vencendo, mas nenhum tem telefone cadastrado.`,
        );
      } else {
        toast.success(
          `${r.total_enfileiradas} mensagem(ns) enfileirada(s) via WhatsApp` +
            (r.sem_telefone > 0 ? ` — ${r.sem_telefone} sem telefone.` : "."),
        );
      }
    },
    onError: (e: unknown) => {
      const msg = e instanceof Error ? e.message : "Falha ao notificar";
      toast.error(msg);
    },
  });

  const { data: membership } = useQuery({
    queryKey: ["user-membership"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const { data } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", user.id)
        .single();
      return data;
    },
  });

  const { data: stats } = useQuery({
    queryKey: ["rh-dashboard-stats", membership?.tenant_id],
    queryFn: async () => {
      if (!membership?.tenant_id) return null;
      const tId = membership.tenant_id;
      const hoje = new Date();
      const em30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
      const hojeISO = hoje.toISOString().slice(0, 10);
      const mes = hoje.getMonth() + 1;
      const ano = hoje.getFullYear();

      const [totalRes, ativosRes, feriasRes, docsRes, feriasVencRes, folhasRes] = await Promise.all(
        [
          supabase
            .from("funcionarios")
            .select("id", { count: "exact", head: true })
            .eq("tenant_id", tId),
          supabase
            .from("funcionarios")
            .select("id", { count: "exact", head: true })
            .eq("status", "ativo")
            .eq("tenant_id", tId),
          supabase
            .from("funcionarios")
            .select("id", { count: "exact", head: true })
            .eq("status", "ferias")
            .eq("tenant_id", tId),
          supabase
            .from("funcionario_documentos")
            .select("id", { count: "exact", head: true })
            .eq("tenant_id", tId)
            .not("vencimento", "is", null)
            .gte("vencimento", hojeISO)
            .lte("vencimento", em30),
          supabase
            .from("funcionario_ferias")
            .select("id", { count: "exact", head: true })
            .eq("tenant_id", tId)
            .neq("status", "concluido")
            .lte("periodo_aquisitivo_fim", em30),
          supabase
            .from("folhas_pagamento")
            .select("id")
            .eq("tenant_id", tId)
            .eq("mes", mes)
            .eq("ano", ano),
        ],
      );

      const folhaIds = (folhasRes.data ?? []).map((f) => f.id);
      let folhaMes: number | null = null;
      if (folhaIds.length > 0) {
        const { data: itens } = await supabase
          .from("itens_folha_pagamento")
          .select("valor, tipo")
          .eq("tenant_id", tId)
          .in("folha_id", folhaIds);
        folhaMes = (itens ?? []).reduce((acc, it: any) => {
          const v = Number(it.valor) || 0;
          return acc + (it.tipo === "desconto" ? -v : v);
        }, 0);
      }

      return {
        total: totalRes.count ?? 0,
        ativos: ativosRes.count ?? 0,
        ferias: feriasRes.count ?? 0,
        docsVencendo: (docsRes.count ?? 0) + (feriasVencRes.count ?? 0),
        folhaMes,
      };
    },
    enabled: !!membership?.tenant_id,
  });

  const tenantId = membership?.tenant_id;

  const { data: feriasData = [] } = useQuery({
    queryKey: ["rh-ferias-proximas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const hoje = new Date().toISOString().slice(0, 10);
      const em60 = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
      const { data } = await supabase
        .from("funcionario_ferias")
        .select("id, data_inicio_gozo, data_fim_gozo, status, funcionarios(nome)")
        .eq("tenant_id", tenantId!)
        .gte("data_inicio_gozo", hoje)
        .lte("data_inicio_gozo", em60)
        .order("data_inicio_gozo")
        .limit(5);
      return (data ?? []).map((f: any) => ({
        nome: f.funcionarios?.nome ?? "Funcionário",
        periodo: `${new Date(f.data_inicio_gozo).toLocaleDateString("pt-BR")} a ${new Date(f.data_fim_gozo).toLocaleDateString("pt-BR")}`,
        status: f.status === "aprovada" ? "Confirmado" : "Aguardando",
        depto: "",
      }));
    },
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">RH Inteligente</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => navigate({ to: "/app/rh/funcionarios" })}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-indigo-100"
          >
            <UserPlus className="w-5 h-5" /> Nova Admissão
          </Button>
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          {
            label: "Colaboradores",
            value: stats?.total || 0,
            sub: `${stats?.ativos || 0} ativos agora`,
            icon: <Users className="w-4 h-4" />,
            color: "text-blue-500",
            route: "/app/rh/funcionarios",
          },
          {
            label: "Ponto Hoje",
            value: "8/12",
            sub: "2 em intervalo",
            icon: <Clock className="w-4 h-4" />,
            color: "text-emerald-500",
            route: "/app/rh/ponto",
          },
          {
            label: `Folha (${new Date().toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")})`,
            value: stats?.folhaMes == null ? "—" : formatBRL(stats.folhaMes),
            sub: "Previsto s/ impostos",
            icon: <FileText className="w-4 h-4" />,
            color: "text-amber-500",
            route: "/app/rh/folha",
          },
          {
            label: "Alertas",
            value: stats?.docsVencendo ?? "—",
            sub: "Documentos/Férias (30 dias)",
            icon: <AlertCircle className="w-4 h-4" />,
            color: "text-red-500",
            route: "/app/rh/funcionarios",
          },
        ].map((s, i) => (
          <Card
            key={i}
            className="border-none shadow-sm bg-white cursor-pointer hover:ring-2 hover:ring-indigo-100 transition-all group"
            onClick={() => navigate({ to: s.route })}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {s.label}
                </span>
                <div className={s.color}>{s.icon}</div>
              </div>
              <div className="text-2xl font-black text-slate-900 group-hover:text-indigo-600 transition-colors">
                {s.value}
              </div>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">
                {s.sub}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Vacation Calendar / List */}
        <Card className="lg:col-span-2 border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
          <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg font-black text-slate-900">
                Férias & Ausências
              </CardTitle>
              <CardDescription className="text-xs font-bold">
                Próximos agendamentos e alertas
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              className="text-indigo-600 font-black text-xs hover:bg-indigo-50"
              onClick={() => navigate({ to: "/app/rh/ferias" })}
            >
              Ver Calendário
            </Button>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-red-50 rounded-2xl border border-red-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-red-600">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-red-900">Férias Vencendo</p>
                    <p className="text-[10px] font-bold text-red-500 uppercase">
                      3 colaboradores próximos ao limite de 12 meses
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  className="bg-red-600 hover:bg-red-700 text-white font-black text-[10px] rounded-lg"
                  disabled={notificar.isPending}
                  onClick={() => notificar.mutate()}
                >
                  {notificar.isPending ? "ENVIANDO..." : "NOTIFICAR"}
                </Button>
              </div>

              <div className="space-y-4">
                {feriasData.length === 0 ? (
                  <div className="text-[11px] text-slate-400 py-4 text-center">
                    Nenhuma férias programada nos próximos 60 dias
                  </div>
                ) : (
                  feriasData.map((v, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl group hover:bg-slate-100 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 font-black border border-slate-100">
                          {v.nome[0]}
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900">{v.nome}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            {v.periodo}
                          </p>
                        </div>
                      </div>
                      <Badge
                        className={cn(
                          "font-black text-[9px] uppercase tracking-widest",
                          v.status === "Confirmado"
                            ? "bg-emerald-100 text-emerald-600"
                            : "bg-amber-100 text-amber-600",
                        )}
                      >
                        {v.status}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions & Reminders */}
        <div className="space-y-8">
          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
            <h3 className="text-lg font-black mb-6">Ponto do Dia</h3>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-indigo-300">
                    <Fingerprint className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-black">66%</p>
                    <p className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest">
                      Equipe Presente
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  className="text-indigo-300 hover:text-white hover:bg-white/5"
                  onClick={() => navigate({ to: "/app/rh/ponto" })}
                >
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </div>
              <Progress value={66} className="h-1.5 bg-white/10" />
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-center">
                  <p className="text-[10px] font-black uppercase text-indigo-300 mb-1">Atrasos</p>
                  <p className="text-xl font-black">0</p>
                </div>
                <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-center">
                  <p className="text-[10px] font-black uppercase text-indigo-300 mb-1">Extras</p>
                  <p className="text-xl font-black">2</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="border-none shadow-sm bg-white rounded-[32px] p-6 border border-slate-50">
            <h3 className="text-lg font-black text-slate-900 mb-6">Próximos Passos</h3>
            <div className="space-y-4">
              {[
                {
                  label: "Gerar folha do mês",
                  date: "Folha de pagamento",
                  icon: <FileText className="w-4 h-4" />,
                  color: "bg-emerald-50 text-emerald-600",
                  href: "/app/rh/folha",
                },
                {
                  label: "Registrar ponto",
                  date: "Controle de jornada",
                  icon: <Users className="w-4 h-4" />,
                  color: "bg-blue-50 text-blue-600",
                  href: "/app/rh/ponto",
                },
                {
                  label: "Programar férias",
                  date: "Gestão de período aquisitivo",
                  icon: <AlertCircle className="w-4 h-4" />,
                  color: "bg-purple-50 text-purple-600",
                  href: "/app/rh/ferias",
                },
              ].map((task, i) => (
                <Link
                  to={task.href}
                  key={i}
                  className="flex items-center gap-4 p-3 hover:bg-slate-50 rounded-2xl transition-colors cursor-pointer"
                >
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center",
                      task.color,
                    )}
                  >
                    {task.icon}
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-900">{task.label}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      {task.date}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
