/**
 * VENDY360-DOC — Portal Contador — Início
 * Arquivo: src/routes/portal-contador/$tenantSlug/index.tsx
 *
 * Dashboard fiscal do contador com dados reais do tenant resolvido pelo slug.
 */

import { createFileRoute, useParams, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { toDateISO } from "@/lib/format";
import {
  exportarXmlNotasFiscaisServer,
  exportarRelatorioAnualServer,
} from "@/lib/contador-exports.functions";
import {
  Building2,
  BarChart3,
  FileText,
  DollarSign,
  Download,
  AlertCircle,
  Archive,
  TrendingUp,
  TrendingDown,
  Calendar,
  Shield,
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

export const Route = createFileRoute("/portal-contador/$tenantSlug/")({
  component: DashboardContador,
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

// Timeouts pendentes de revokeObjectURL — limpos no unmount do dashboard.
const pendingRevokeTimeouts = new Set<ReturnType<typeof setTimeout>>();

function downloadBase64(base64: string, filename: string, mime: string) {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  const id = setTimeout(() => {
    pendingRevokeTimeouts.delete(id);
    URL.revokeObjectURL(url);
  }, 2000);
  pendingRevokeTimeouts.add(id);
}

function iniciais(nome: string) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function DashboardContador() {
  const { tenantSlug } = useParams({ from: "/portal-contador/$tenantSlug/" });
  const navigate = useNavigate();
  const [tenantId, setTenantId] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("tenants")
      .select("id")
      .eq("slug", tenantSlug)
      .maybeSingle()
      .then(({ data }) => setTenantId(data?.id ?? null));
  }, [tenantSlug]);

  // Cleanup defensivo: limpa timeouts de revokeObjectURL pendentes ao desmontar.
  useEffect(() => {
    return () => {
      for (const id of pendingRevokeTimeouts) clearTimeout(id);
      pendingRevokeTimeouts.clear();
    };
  }, []);

  const hoje = new Date();
  const mesAtual = hoje.getMonth() + 1;
  const anoAtual = hoje.getFullYear();
  const inicioMes = new Date(anoAtual, mesAtual - 1, 1).toISOString();
  const inicioAno = new Date(anoAtual, 0, 1).toISOString();
  const hojeStr = toDateISO(hoje);

  // 1. Faturamento do mês
  const { data: vendasMes } = useQuery({
    queryKey: ["contador-vendas-mes", tenantId, inicioMes],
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
    enabled: !!tenantId,
  });

  // 2. Vendas do ano (gráfico)
  const { data: vendasAno } = useQuery({
    queryKey: ["contador-vendas-ano", tenantId, inicioAno],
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
    enabled: !!tenantId,
  });

  // 3. Vencimentos
  const { data: vencimentos, refetch: refetchVenc } = useQuery({
    queryKey: ["contador-vencimentos", tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from("impostos_vencimentos")
        .select("*")
        .eq("tenant_id", tenantId!)
        .order("data_vencimento");
      return data ?? [];
    },
    enabled: !!tenantId,
  });

  // 5. Contador
  const { data: contadorData, refetch: refetchContador } = useQuery({
    queryKey: ["contador-info", tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from("portal_contador_acessos")
        .select("*")
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .maybeSingle();
      return data;
    },
    enabled: !!tenantId,
  });

  // 6. Log de acessos
  const { data: logAcessos } = useQuery({
    queryKey: ["contador-log", tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from("portal_contador_acessos")
        .select("ultimo_acesso, nome_contador")
        .eq("tenant_id", tenantId!)
        .order("ultimo_acesso", { ascending: false, nullsFirst: false })
        .limit(3);
      return data ?? [];
    },
    enabled: !!tenantId,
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

  const diasAteHoje = (data: string) => {
    const d = new Date(data + "T00:00:00");
    const diff = Math.round((d.getTime() - hoje.getTime()) / 86400000);
    return diff;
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

  const baixarXml = async () => {
    try {
      const res = await exportarXmlNotasFiscaisServer({ data: { ano: anoAtual } });
      downloadBase64(res.contentBase64, res.filename, res.mime);
      toast.success(
        `ZIP gerado: ${res.baixados}/${res.total} XML(s)${res.pendentes > 0 ? ` — ${res.pendentes} pendente(s)` : ""}`,
      );
    } catch (e: any) {
      toast.error(e?.message || "Erro ao exportar NFes");
    }
  };
  const baixarAnual = async () => {
    try {
      const res = await exportarRelatorioAnualServer({ data: { ano: anoAtual } });
      downloadBase64(res.contentBase64, res.filename, res.mime);
      toast.success(`Relatório anual ${res.ano} gerado`);
    } catch (e: any) {
      toast.error(e?.message || "Erro ao gerar relatório");
    }
  };
  const documentos = [
    {
      t: "Notas fiscais (XML)",
      d: `Todas as NFes emitidas em ${anoAtual}`,
      icon: FileText,
      bg: "#EEF2FF",
      color: COLOR_PRIMARY,
      acao: baixarXml,
    },
    {
      t: "Resultado do ano",
      d: `Vendas, impostos e resumo de ${anoAtual}`,
      icon: DollarSign,
      bg: "#ECFDF5",
      color: COLOR_SUCCESS,
      acao: baixarAnual,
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
            <p className="flex items-center gap-2 text-xs text-slate-500">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                Somente leitura
              </span>
              Faturamento, notas e impostos para o contador
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 flex items-center gap-2 hover:bg-slate-50 disabled:opacity-50"
            onClick={async () => {
              try {
                const res = await exportarXmlNotasFiscaisServer({ data: { ano: anoAtual } });
                downloadBase64(res.contentBase64, res.filename, res.mime);
                toast.success(
                  `ZIP gerado: ${res.baixados}/${res.total} XML(s)${res.pendentes > 0 ? ` — ${res.pendentes} pendente(s)` : ""}`,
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
            onClick={async () => {
              try {
                const res = await exportarRelatorioAnualServer({ data: { ano: anoAtual } });
                downloadBase64(res.contentBase64, res.filename, res.mime);
                toast.success(`Relatório anual ${res.ano} gerado`);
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
          {impostosVencidos > 0 && (
            <div className="text-[11px] mt-1" style={{ color: COLOR_DANGER }}>
              {brl(valorVencido)} em atraso
            </div>
          )}
          {impostosVencidos === 0 && (
            <div className="text-[11px] text-slate-500 mt-1">Tudo em dia</div>
          )}
        </div>
      </div>

      {/* Two columns */}
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 space-y-6 min-w-0">
          {/* Gráfico */}
          <div className="rounded-xl border border-slate-100 bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Desempenho fiscal — {anoAtual}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Faturamento bruto vs impostos estimados
                </p>
              </div>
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
                Arquivos do mês — {MESES_LONGO[mesAtual - 1]} {anoAtual}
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
                      <div className="text-xs font-semibold text-slate-900 truncate">{doc.t}</div>
                      <div className="text-[11px] text-slate-500 truncate">{doc.d}</div>
                    </div>
                    <button
                      className="h-7 px-3 rounded-lg text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800"
                      onClick={doc.acao}
                    >
                      Baixar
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
                <a
                  href="/app/fiscal/calendario"
                  className="text-xs font-semibold"
                  style={{ color: COLOR_PRIMARY }}
                >
                  Abrir calendário fiscal →
                </a>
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
                        <span className="text-xs font-semibold text-slate-900 truncate">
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
                  onClick={() => navigate({ to: "/app/portal-contador" })}
                  className="text-xs font-semibold px-3 py-2 rounded-lg text-white"
                  style={{ background: COLOR_PRIMARY }}
                >
                  Configurar acesso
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
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {contadorData.nome_contador}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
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
                          <span className="text-[11px] text-slate-600 truncate">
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
    </div>
  );
}
