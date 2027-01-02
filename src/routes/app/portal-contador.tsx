/**
 * VENDY360-DOC — Portal do Contador (visão admin do tenant)
 * Arquivo: src/routes/app/portal-contador.tsx
 *
 * Painel interno onde o lojista visualiza dados fiscais e gerencia o acesso
 * do contador externo. Dados reais via Supabase.
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { toast } from "sonner";
import { toDateISO } from "@/lib/format";
import { exportarXmlNotasFiscais, exportarRelatorioAnual } from "@/lib/contador-exports";
import { inviteContador } from "@/lib/portal-contador-invite.functions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Building2,
  BarChart3,
  FileText,
  DollarSign,
  Database,
  Receipt,
  Download,
  AlertCircle,
  Archive,
  TrendingUp,
  TrendingDown,
  Calendar,
  Shield,
  Plus,
  ExternalLink,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

export const Route = createFileRoute("/app/portal-contador")({
  component: PortalContador,
});

const COLOR_PRIMARY = "#1A56DB";
const COLOR_SUCCESS = "#0F6E56";
const COLOR_TAX = "#1D9E75";
const COLOR_AMBER = "#854F0B";
const COLOR_DANGER = "#A32D2D";

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const MESES_LONGO = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function brl(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function iniciais(nome: string) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function PortalContador() {
  const { tenantId, tenant } = useTenant();
  const navigate = useNavigate();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteNome, setInviteNome] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteCpf, setInviteCpf] = useState("");
  const [inviteSaving, setInviteSaving] = useState(false);

  const hoje = new Date();
  const mesAtual = hoje.getMonth() + 1;
  const anoAtual = hoje.getFullYear();
  const inicioMes = new Date(anoAtual, mesAtual - 1, 1).toISOString();
  const inicioAno = new Date(anoAtual, 0, 1).toISOString();
  const hojeStr = toDateISO(hoje);

  const { data: vendasMes } = useQuery({
    queryKey: ["pc-vendas-mes", tenantId, inicioMes],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("vendas")
        .select("total")
        .eq("tenant_id", tenantId!)
        .in("status", ["finalizada", "concluida", "paga"])
        .neq("status", "cancelada")
        .gte("created_at", inicioMes);
      return data ?? [];
    },
  });

  const { data: vendasAno } = useQuery({
    queryKey: ["pc-vendas-ano", tenantId, inicioAno],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("vendas")
        .select("total, created_at")
        .eq("tenant_id", tenantId!)
        .in("status", ["finalizada", "concluida", "paga"])
        .neq("status", "cancelada")
        .gte("created_at", inicioAno);
      return data ?? [];
    },
  });

  const { data: vencimentos } = useQuery({
    queryKey: ["pc-vencimentos", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("impostos_vencimentos")
        .select("*")
        .eq("tenant_id", tenantId!)
        .order("data_vencimento");
      return data ?? [];
    },
  });

  const { data: contadorData, refetch: refetchContador } = useQuery({
    queryKey: ["pc-contador", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("portal_contador_acessos")
        .select("*")
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .maybeSingle();
      return data;
    },
  });

  const { data: logAcessos } = useQuery({
    queryKey: ["pc-log", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("portal_contador_acessos")
        .select("ultimo_acesso, nome_contador")
        .eq("tenant_id", tenantId!)
        .order("ultimo_acesso", { ascending: false, nullsFirst: false })
        .limit(3);
      return data ?? [];
    },
  });

  const faturamentoBruto = useMemo(
    () => (vendasMes ?? []).reduce((s, v) => s + Number(v.total ?? 0), 0) / 100,
    [vendasMes],
  );

  const chartData = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const m = mesAtual - 5 + i;
      const mesIdx = (((m - 1) % 12) + 12) % 12;
      const anoRef = m <= 0 ? anoAtual - 1 : anoAtual;
      const total =
        (vendasAno ?? [])
          .filter((v) => {
            const d = new Date(v.created_at);
            return d.getMonth() === mesIdx && d.getFullYear() === anoRef;
          })
          .reduce((s, v) => s + Number(v.total ?? 0), 0) / 100;
      return {
        mes: MESES[mesIdx],
        faturamento: Number(total.toFixed(2)),
        impostos: Number((total * 0.062).toFixed(2)),
      };
    });
  }, [vendasAno, mesAtual, anoAtual]);

  const vencimentosOrdenados = useMemo(() => {
    const ord: Record<string, number> = { atrasado: 0, pendente: 1, pago: 2 };
    return [...(vencimentos ?? [])]
      .sort((a, b) => (ord[a.status ?? "pendente"] ?? 1) - (ord[b.status ?? "pendente"] ?? 1))
      .slice(0, 5);
  }, [vencimentos]);

  const cargaTributaria = faturamentoBruto * 0.062;
  const margemLiquida =
    faturamentoBruto > 0
      ? ((faturamentoBruto - cargaTributaria - faturamentoBruto * 0.4) / faturamentoBruto) * 100
      : 0;
  const vencidos = (vencimentos ?? []).filter(
    (v) => v.status !== "pago" && v.data_vencimento < hojeStr,
  );
  const impostosVencidos = vencidos.length;
  const valorVencido = vencidos.reduce((s, v) => s + Number(v.valor ?? 0), 0);

  const diasAteHoje = (data: string) => {
    const d = new Date(data + "T00:00:00");
    return Math.round((d.getTime() - hoje.getTime()) / 86400000);
  };

  function statusBadge(v: { status: string | null; data_vencimento: string }) {
    const status = v.status ?? "pendente";
    if (status === "pago") {
      return (
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
          Pago
        </span>
      );
    }
    const dias = diasAteHoje(v.data_vencimento);
    if (status === "atrasado" || dias < 0) {
      return (
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-50 text-red-700">
          Atrasado
        </span>
      );
    }
    if (dias <= 7) {
      return (
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
          Urgente
        </span>
      );
    }
    return (
      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
        Pendente
      </span>
    );
  }

  async function revogarAcesso() {
    if (!tenantId) return;
    if (!confirm("Revogar acesso do contador? Ele perderá o acesso imediatamente.")) return;
    const { error } = await supabase
      .from("portal_contador_acessos")
      .update({ ativo: false })
      .eq("tenant_id", tenantId)
      .eq("ativo", true);
    if (error) {
      toast.error("Erro ao revogar acesso");
      return;
    }
    toast.success("Acesso revogado");
    refetchContador();
  }

  const portalUrl = tenant?.slug
    ? `${window.location.origin}/portal-contador/${tenant.slug}`
    : null;

  function copiarLink() {
    if (!portalUrl) return;
    navigator.clipboard.writeText(portalUrl);
    toast.success("Link copiado");
  }

  const documentos = [
    {
      t: "Notas Fiscais (XML)",
      d: "Exportar todas as NFes emitidas",
      icon: FileText,
      bg: "#EEF2FF",
      color: COLOR_PRIMARY,
    },
    {
      t: "Extratos Bancários",
      d: "Movimentações do período",
      icon: DollarSign,
      bg: "#ECFDF5",
      color: COLOR_SUCCESS,
    },
    {
      t: "GIA / SPED Parcial",
      d: "Apuração fiscal consolidada",
      icon: Database,
      bg: "#FFFBEB",
      color: COLOR_AMBER,
    },
    {
      t: "Comprovantes Despesa",
      d: "Recibos e notas digitalizadas",
      icon: Receipt,
      bg: "#EFF6FF",
      color: "#1E40AF",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-slate-900 rounded-xl flex items-center justify-center text-white">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Portal do Contador
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 flex items-center gap-2 hover:bg-slate-50 disabled:opacity-50"
            disabled={!tenantId}
            onClick={async () => {
              if (!tenantId) return;
              try {
                const { total, baixados, pendentes } = await exportarXmlNotasFiscais({
                  tenantId,
                  ano: anoAtual,
                });
                toast.success(
                  `ZIP gerado: ${baixados}/${total} XML(s)${pendentes > 0 ? ` — ${pendentes} pendente(s)` : ""}`,
                );
              } catch (e: any) {
                toast.error(e?.message || "Erro ao exportar NFes");
              }
            }}
          >
            <Archive className="w-4 h-4" /> Exportar XML (NFe)
          </button>
          <button
            className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-2 hover:bg-slate-800 disabled:opacity-50"
            disabled={!tenantId}
            onClick={async () => {
              if (!tenantId) return;
              try {
                await exportarRelatorioAnual({ tenantId, ano: anoAtual });
                toast.success(`Relatório anual ${anoAtual} gerado`);
              } catch (e: any) {
                toast.error(e?.message || "Erro ao gerar relatório");
              }
            }}
          >
            <Download className="w-4 h-4" /> Relatório anual
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-100 bg-white p-4">
          <div className="flex items-center gap-2 mb-3">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "#EEF2FF" }}
            >
              <TrendingUp className="w-3.5 h-3.5" style={{ color: COLOR_PRIMARY }} />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Faturamento bruto
            </span>
          </div>
          <div className="text-2xl font-semibold text-slate-900">{brl(faturamentoBruto)}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {MESES_LONGO[mesAtual - 1]} / {anoAtual}
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-white p-4">
          <div className="flex items-center gap-2 mb-3">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "#FFFBEB" }}
            >
              <BarChart3 className="w-3.5 h-3.5" style={{ color: COLOR_AMBER }} />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Carga tributária
            </span>
          </div>
          <div className="text-2xl font-semibold" style={{ color: COLOR_AMBER }}>
            {brl(cargaTributaria)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">≈ 6,2% do faturamento</div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-white p-4">
          <div className="flex items-center gap-2 mb-3">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "#ECFDF5" }}
            >
              <TrendingDown className="w-3.5 h-3.5" style={{ color: COLOR_SUCCESS }} />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Margem líquida
            </span>
          </div>
          <div className="text-2xl font-semibold" style={{ color: COLOR_SUCCESS }}>
            {margemLiquida.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Após impostos e custos est.</div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-white p-4">
          <div className="flex items-center gap-2 mb-3">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "#FEF2F2" }}
            >
              <AlertCircle className="w-3.5 h-3.5" style={{ color: COLOR_DANGER }} />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Impostos vencidos
            </span>
          </div>
          <div
            className="text-2xl font-semibold"
            style={{ color: impostosVencidos > 0 ? COLOR_DANGER : "#0F172A" }}
          >
            {impostosVencidos}
          </div>
          {impostosVencidos > 0 ? (
            <div className="text-[11px] mt-1" style={{ color: COLOR_DANGER }}>
              {brl(valorVencido)} em atraso
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 mt-1">Tudo em dia</div>
          )}
        </div>
      </div>

      {/* Two columns */}
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 space-y-6 min-w-0">
          {/* Gráfico */}
          <div className="rounded-xl border border-slate-100 bg-white p-5">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Desempenho fiscal — {anoAtual}
              </h3>
              <p className="text-[11px] text-slate-500">Faturamento bruto vs impostos estimados</p>
            </div>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="mes"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#64748B" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    cursor={{ fill: "#F8FAFC" }}
                    contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }}
                    formatter={(value: number) => brl(value)}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
                  <Bar
                    dataKey="faturamento"
                    name="Faturamento"
                    fill={COLOR_PRIMARY}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar dataKey="impostos" name="Impostos" fill={COLOR_TAX} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Documentos */}
          <div className="rounded-xl border border-slate-100 bg-white p-5">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Documentos do mês — {MESES_LONGO[mesAtual - 1]} {anoAtual}
              </h3>
              <p className="text-[11px] text-slate-500">Arquivos disponíveis para download</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {documentos.map((doc) => {
                const Icon = doc.icon;
                return (
                  <div
                    key={doc.t}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors"
                  >
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                      style={{ background: doc.bg }}
                    >
                      <Icon className="w-4 h-4" style={{ color: doc.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-slate-900 break-words sm:truncate">
                        {doc.t}
                      </div>
                      <div className="text-[11px] text-slate-500 break-words sm:truncate">
                        {doc.d}
                      </div>
                    </div>
                    <button
                      className="h-7 px-2 rounded-lg text-[10px] font-semibold text-slate-400 border border-slate-200 bg-slate-50 cursor-not-allowed"
                      disabled
                      title="Arquivo indisponível — configure um bucket de armazenamento para habilitar downloads"
                      aria-label="Download indisponível"
                    >
                      Indisponível
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-[300px] space-y-6 shrink-0">
          {/* Vencimentos */}
          <div className="rounded-xl border border-slate-100 bg-white p-5">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-4 h-4 text-slate-700" />
              <h3 className="text-sm font-semibold text-slate-900">Vencimentos fiscais</h3>
            </div>
            {vencimentosOrdenados.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-xs text-slate-500 mb-2">Nenhum vencimento cadastrado.</p>
                <button
                  onClick={() => navigate({ to: "/app/fiscal/calendario" })}
                  className="text-xs font-semibold"
                  style={{ color: COLOR_PRIMARY }}
                >
                  Abrir calendário fiscal →
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {vencimentosOrdenados.map((v) => {
                  const dias = diasAteHoje(v.data_vencimento);
                  const dataFmt = new Date(v.data_vencimento + "T00:00:00").toLocaleDateString(
                    "pt-BR",
                  );
                  let infoDias = "";
                  if (v.status === "pago") infoDias = "Quitado";
                  else if (dias < 0) infoDias = `${Math.abs(dias)}d em atraso`;
                  else if (dias === 0) infoDias = "Vence hoje";
                  else infoDias = `em ${dias}d`;
                  return (
                    <div key={v.id} className="p-3 rounded-lg border border-slate-100">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span className="text-xs font-semibold text-slate-900 break-words sm:truncate">
                          {v.nome_imposto}
                        </span>
                        {statusBadge(v)}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-500">
                          {dataFmt} · {infoDias}
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          {v.valor != null ? brl(Number(v.valor)) : "—"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Contador */}
          <div className="rounded-xl border border-slate-100 bg-white p-5">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-4 h-4 text-slate-700" />
              <h3 className="text-sm font-semibold text-slate-900">Contador vinculado</h3>
            </div>

            {!contadorData ? (
              <div className="text-center py-4">
                <p className="text-xs text-slate-500 mb-3">Nenhum contador vinculado.</p>
                <button
                  className="text-xs font-semibold px-3 py-2 rounded-lg text-white inline-flex items-center gap-1.5"
                  style={{ background: COLOR_PRIMARY }}
                  onClick={() => setInviteOpen(true)}
                >
                  <Plus className="w-3.5 h-3.5" /> Configurar acesso
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-semibold"
                    style={{ background: COLOR_PRIMARY }}
                  >
                    {iniciais(contadorData.nome_contador)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 break-words sm:truncate">
                      {contadorData.nome_contador}
                    </div>
                    <div className="text-[11px] text-slate-500 break-words sm:truncate">
                      {contadorData.cpf_contador
                        ? `CRC/CPF: ${contadorData.cpf_contador}`
                        : contadorData.email_contador}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Último acesso</span>
                    <span className="text-slate-900 font-semibold">
                      {contadorData.ultimo_acesso
                        ? new Date(contadorData.ultimo_acesso).toLocaleString("pt-BR", {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Status</span>
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        background: contadorData.ativo ? "#ECFDF5" : "#F1F5F9",
                        color: contadorData.ativo ? COLOR_SUCCESS : "#64748B",
                      }}
                    >
                      {contadorData.ativo ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                </div>

                {portalUrl && (
                  <button
                    onClick={copiarLink}
                    className="w-full h-9 mb-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Copiar link do portal
                  </button>
                )}

                {(logAcessos ?? []).length > 0 && (
                  <div className="mb-4 pt-3 border-t border-slate-100">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Log de acessos
                    </div>
                    <div className="space-y-1.5">
                      {(logAcessos ?? []).map((log, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ background: COLOR_SUCCESS }}
                          />
                          <span className="text-[11px] text-slate-600 break-words sm:truncate">
                            Acessou o portal ·{" "}
                            {log.ultimo_acesso
                              ? new Date(log.ultimo_acesso).toLocaleDateString("pt-BR")
                              : "—"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={revogarAcesso}
                  className="w-full h-9 rounded-lg border border-red-100 text-xs font-semibold hover:bg-red-50"
                  style={{ color: COLOR_DANGER }}
                >
                  Revogar acesso
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <Dialog
        open={inviteOpen}
        onOpenChange={(o) => {
          if (!inviteSaving) setInviteOpen(o);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Configurar acesso do contador</DialogTitle>
            <DialogDescription>
              Enviamos um convite por e-mail. O contador acessará apenas os dados fiscais desta
              loja.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!tenantId) return;
              if (!inviteNome.trim() || !inviteEmail.trim()) {
                toast.error("Informe nome e e-mail do contador.");
                return;
              }
              setInviteSaving(true);
              try {
                await inviteContador({
                  data: {
                    tenantId,
                    nome: inviteNome.trim(),
                    email: inviteEmail.trim(),
                    cpf: inviteCpf.trim() || null,
                  },
                });
                toast.success("Convite enviado ao contador.");
                setInviteOpen(false);
                setInviteNome("");
                setInviteEmail("");
                setInviteCpf("");
                refetchContador();
              } catch (err: any) {
                toast.error(err?.message || "Erro ao configurar acesso.");
              } finally {
                setInviteSaving(false);
              }
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="ct-nome">Nome do contador</Label>
              <Input
                id="ct-nome"
                value={inviteNome}
                onChange={(e) => setInviteNome(e.target.value)}
                required
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ct-email">E-mail</Label>
              <Input
                id="ct-email"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
                maxLength={255}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ct-cpf">CPF / CRC (opcional)</Label>
              <Input
                id="ct-cpf"
                value={inviteCpf}
                onChange={(e) => setInviteCpf(e.target.value)}
                maxLength={32}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setInviteOpen(false)}
                disabled={inviteSaving}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={inviteSaving}>
                {inviteSaving ? "Enviando..." : "Enviar convite"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
