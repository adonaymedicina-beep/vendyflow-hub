/**
 * VENDY360-DOC — NPS — Painel (estilo Qualtrics)
 * Arquivo: src/routes/app/nps.tsx
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  IconMessage2Star,
  IconMoodSmile,
  IconMoodNeutral,
  IconMoodSad,
  IconArrowUpRight,
  IconArrowDownRight,
  IconSend,
  IconSettings,
  IconDownload,
} from "@tabler/icons-react";

export const Route = createFileRoute("/app/nps")({ component: NpsPage });

function NpsPage() {
  const { tenantId } = useTenant();
  const [respostas, setRespostas] = useState<any[]>([]);
  const [periodo, setPeriodo] = useState<30 | 90 | 365>(30);
  const [loading, setLoading] = useState(false);
  const [verTodas, setVerTodas] = useState(false);

  async function enviarPesquisa() {
    if (!tenantId) return;
    const { error } = await supabase.rpc("disparar_campanha" as any, {
      _tenant_id: tenantId,
      _segmento: "todos",
      _mensagem:
        "Olá {nome}! Gostaríamos de saber sua opinião sobre nossa loja. Responda nossa pesquisa rápida: " +
        window.location.origin +
        "/nps/",
    });
    if (error) {
      toast.error("Erro ao enviar pesquisa");
      return;
    }
    toast.success("Pesquisa NPS enviada para todos os clientes ativos");
  }

  function exportarNPS() {
    const header = ["Data", "Cliente", "Nota", "Classificação", "Comentário"];
    const rows = (respostas || []).map((r: any) =>
      [
        new Date(r.respondido_em ?? r.created_at).toLocaleDateString("pt-BR"),
        r.clientes?.nome ?? "Anônimo",
        r.nota,
        r.nota >= 9 ? "Promotor" : r.nota >= 7 ? "Neutro" : "Detrator",
        (r.comentario ?? "").replace(/;/g, ","),
      ].join(";"),
    );
    const csv = [header.join(";"), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nps-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const load = async () => {
    if (!tenantId) return;
    setLoading(true);
    const desde = new Date(Date.now() - periodo * 86400000).toISOString();
    const { data } = await supabase
      .from("nps_respostas")
      .select(
        "id, nota, comentario, sentimento, categoria, created_at, respondido_em, clientes:cliente_id(nome,whatsapp,score_rfv)",
      )
      .eq("tenant_id", tenantId)
      .gte("created_at", desde)
      .not("nota", "is", null)
      .order("created_at", { ascending: false })
      .limit(500);
    setRespostas(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [tenantId, periodo]);

  const stats = useMemo(() => {
    const promoters = respostas.filter((r) => r.nota >= 9).length;
    const passives = respostas.filter((r) => r.nota >= 7 && r.nota <= 8).length;
    const detractors = respostas.filter((r) => r.nota <= 6).length;
    const total = respostas.length;
    const nps = total > 0 ? Math.round(((promoters - detractors) / total) * 100) : 0;
    return { promoters, passives, detractors, total, nps };
  }, [respostas]);

  const tendencia = useMemo(() => {
    const meses: { mes: string; nps: number; total: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const mesLabel = d.toLocaleDateString("pt-BR", { month: "short" });
      const mesNum = d.getMonth();
      const anoNum = d.getFullYear();
      const doMes = respostas.filter((r) => {
        const dt = new Date(r.created_at);
        return dt.getMonth() === mesNum && dt.getFullYear() === anoNum && r.nota !== null;
      });
      const promo = doMes.filter((r) => r.nota >= 9).length;
      const detr = doMes.filter((r) => r.nota <= 6).length;
      const tot = doMes.length;
      const score = tot > 0 ? Math.round(((promo - detr) / tot) * 100) : 0;
      meses.push({ mes: mesLabel, nps: score, total: tot });
    }
    return meses;
  }, [respostas]);

  const delta = useMemo(() => {
    if (tendencia.length < 2) return null;
    const atual = tendencia[tendencia.length - 1].nps;
    const anterior = tendencia[tendencia.length - 2].nps;
    return atual - anterior;
  }, [tendencia]);

  const classificacao =
    stats.nps >= 75
      ? "Excelente"
      : stats.nps >= 50
        ? "Muito bom"
        : stats.nps >= 0
          ? "Razoável"
          : "Crítico";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <IconMessage2Star className="w-5 h-5 text-[#4F3EF5]" />
            NPS
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Satisfação dos clientes · últimos {periodo} dias
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            {([30, 90, 365] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriodo(p)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-medium border transition-colors",
                  periodo === p
                    ? "bg-[#4F3EF5] text-white border-[#4F3EF5]"
                    : "border-slate-200 text-slate-500 hover:border-slate-300",
                )}
              >
                {p}d
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={enviarPesquisa}>
            <IconSend className="w-3.5 h-3.5" /> Enviar pesquisa
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-[280px_1fr_1fr_1fr] gap-3 mb-3">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col items-center">
          <span className="text-[10px] font-medium text-slate-400 uppercase tracking-widest self-start mb-3">
            Score NPS
          </span>
          <GaugeNPS score={stats.nps} />
          <span className="text-xs text-slate-400 mt-1">{stats.total} respostas</span>
          <span
            className={cn(
              "mt-2 text-xs font-medium px-3 py-1 rounded-full",
              stats.nps >= 75
                ? "bg-[#E1F5EE] text-[#085041] border border-[#5DCAA5]"
                : stats.nps >= 50
                  ? "bg-[#E6F1FB] text-[#0C447C] border border-[#85B7EB]"
                  : stats.nps >= 0
                    ? "bg-[#FAEEDA] text-[#633806] border border-[#EF9F27]"
                    : "bg-[#FCEBEB] text-[#791F1F] border border-[#F09595]",
            )}
          >
            {classificacao}
          </span>
          {delta !== null && (
            <div
              className={cn(
                "flex items-center gap-1 mt-2 text-xs font-medium",
                delta > 0 ? "text-[#0F6E56]" : delta < 0 ? "text-[#A32D2D]" : "text-slate-400",
              )}
            >
              {delta > 0 ? (
                <IconArrowUpRight className="w-3.5 h-3.5" />
              ) : delta < 0 ? (
                <IconArrowDownRight className="w-3.5 h-3.5" />
              ) : null}
              {delta > 0 ? "+" : ""}
              {delta} pts vs mês anterior
            </div>
          )}
        </div>

        <KpiNps
          label="Promotores"
          icon={<IconMoodSmile className="w-4 h-4 text-[#0F6E56]" />}
          value={stats.promoters}
          pct={stats.total > 0 ? Math.round((stats.promoters / stats.total) * 100) : 0}
          barColor="#0F6E56"
          barBg="#E1F5EE"
          valueColor="text-[#0F6E56]"
          sub="Nota 9 ou 10"
        />

        <KpiNps
          label="Neutros"
          icon={<IconMoodNeutral className="w-4 h-4 text-[#BA7517]" />}
          value={stats.passives}
          pct={stats.total > 0 ? Math.round((stats.passives / stats.total) * 100) : 0}
          barColor="#BA7517"
          barBg="#FAEEDA"
          valueColor="text-[#BA7517]"
          sub="Nota 7 ou 8"
        />

        <KpiNps
          label="Detratores"
          icon={<IconMoodSad className="w-4 h-4 text-[#A32D2D]" />}
          value={stats.detractors}
          pct={stats.total > 0 ? Math.round((stats.detractors / stats.total) * 100) : 0}
          barColor="#A32D2D"
          barBg="#FCEBEB"
          valueColor="text-[#A32D2D]"
          sub="Nota 0–6"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="bg-white border border-slate-200 rounded-xl">
          <div className="px-5 py-3 border-b border-slate-100 text-sm font-medium">
            Tendência do score
          </div>
          <div className="flex items-end gap-2 px-5 py-4 h-[160px]">
            {tendencia.map((t, i) => {
              const heightPct = Math.max(4, ((t.nps + 100) / 200) * 100);
              const isAtual = i === tendencia.length - 1;
              return (
                <div
                  key={t.mes + i}
                  className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                >
                  <div
                    className="w-full rounded-t-sm transition-all"
                    style={{
                      height: `${heightPct}%`,
                      background: "#4F3EF5",
                      opacity: isAtual ? 1 : 0.35 + i * 0.1,
                    }}
                  />
                  <span
                    className={cn(
                      "text-[11px] font-medium",
                      isAtual ? "text-[#4F3EF5]" : "text-slate-400",
                    )}
                  >
                    {t.total > 0 ? t.nps : "—"}
                  </span>
                  <span
                    className={cn(
                      "text-[11px]",
                      isAtual ? "text-[#4F3EF5] font-medium" : "text-slate-400",
                    )}
                  >
                    {t.mes}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl">
          <div className="px-5 py-3 border-b border-slate-100 text-sm font-medium">
            Distribuição de notas
          </div>
          <div className="px-5 py-3 space-y-3">
            {[
              {
                label: "Promotores",
                range: "9–10",
                v: stats.promoters,
                color: "#0F6E56",
                icon: <IconMoodSmile className="w-4 h-4 text-[#0F6E56]" />,
              },
              {
                label: "Neutros",
                range: "7–8",
                v: stats.passives,
                color: "#BA7517",
                icon: <IconMoodNeutral className="w-4 h-4 text-[#BA7517]" />,
              },
              {
                label: "Detratores",
                range: "0–6",
                v: stats.detractors,
                color: "#A32D2D",
                icon: <IconMoodSad className="w-4 h-4 text-[#A32D2D]" />,
              },
            ].map((r) => {
              const pct = stats.total > 0 ? (r.v / stats.total) * 100 : 0;
              return (
                <div key={r.label} className="flex items-center gap-3">
                  {r.icon}
                  <span className="text-sm w-36">
                    {r.label} <span className="text-xs text-slate-400">({r.range})</span>
                  </span>
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, background: r.color }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-500 w-16 text-right">
                    {r.v} · {pct.toFixed(0)}%
                  </span>
                </div>
              );
            })}
          </div>
          <div className="px-5 pb-4">
            <div className="flex h-2.5 rounded-full overflow-hidden mt-1">
              <div
                style={{
                  width: `${stats.total > 0 ? (stats.promoters / stats.total) * 100 : 0}%`,
                  background: "#0F6E56",
                }}
              />
              <div
                style={{
                  width: `${stats.total > 0 ? (stats.passives / stats.total) * 100 : 0}%`,
                  background: "#BA7517",
                }}
              />
              <div
                style={{
                  width: `${stats.total > 0 ? (stats.detractors / stats.total) * 100 : 0}%`,
                  background: "#A32D2D",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
          <span className="text-sm font-medium">Respostas recentes</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="text-xs gap-1 h-7" onClick={exportarNPS}>
              <IconDownload className="w-3 h-3" /> Exportar CSV
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left text-[11px] font-medium text-slate-400 uppercase tracking-wider px-5 py-2.5">
                  Data
                </th>
                <th className="text-left text-[11px] font-medium text-slate-400 uppercase tracking-wider px-5 py-2.5">
                  Cliente
                </th>
                <th className="text-left text-[11px] font-medium text-slate-400 uppercase tracking-wider px-5 py-2.5">
                  Nota
                </th>
                <th className="text-left text-[11px] font-medium text-slate-400 uppercase tracking-wider px-5 py-2.5">
                  Categoria
                </th>
                <th className="text-left text-[11px] font-medium text-slate-400 uppercase tracking-wider px-5 py-2.5">
                  Comentário
                </th>
                <th className="px-5 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-sm text-slate-400">
                    Carregando...
                  </td>
                </tr>
              )}
              {!loading && respostas.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-10">
                    <IconMessage2Star className="w-8 h-8 mx-auto mb-2 text-slate-200" />
                    <p className="text-sm text-slate-400">Nenhuma resposta no período</p>
                    <p className="text-xs text-slate-300 mt-1">
                      Envie uma pesquisa NPS para seus clientes
                    </p>
                  </td>
                </tr>
              )}
              {(verTodas ? respostas : respostas.slice(0, 50)).map((r) => {
                const isPromo = r.nota >= 9;
                const isDetr = r.nota <= 6;
                const nomeCliente = r.clientes?.nome || "—";
                const iniciais = nomeCliente
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p: string) => p[0])
                  .join("")
                  .toUpperCase();
                const avatarBg = isPromo ? "#E1F5EE" : isDetr ? "#FCEBEB" : "#FAEEDA";
                const avatarColor = isPromo ? "#085041" : isDetr ? "#791F1F" : "#633806";
                const notaBg = isPromo
                  ? "bg-[#E1F5EE] text-[#085041]"
                  : isDetr
                    ? "bg-[#FCEBEB] text-[#791F1F]"
                    : "bg-[#FAEEDA] text-[#633806]";
                const segmento =
                  r.clientes?.score_rfv >= 75
                    ? "VIP"
                    : r.clientes?.score_rfv >= 50
                      ? "Recorrente"
                      : r.clientes?.score_rfv >= 25
                        ? "1ª compra"
                        : "Nova";

                return (
                  <tr
                    key={r.id}
                    className="border-b border-slate-50 hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-5 py-3 text-xs text-slate-400 whitespace-nowrap">
                      {new Date(r.created_at).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-medium flex-shrink-0"
                          style={{ background: avatarBg, color: avatarColor }}
                        >
                          {iniciais || "?"}
                        </div>
                        <div>
                          <div className="text-sm font-medium">{nomeCliente}</div>
                          <div className="text-[11px] text-slate-400">
                            {segmento} · score {r.clientes?.score_rfv ?? "—"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          "inline-flex items-center justify-center w-7 h-7 rounded-md text-sm font-medium",
                          notaBg,
                        )}
                      >
                        {r.nota}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {r.categoria || r.sentimento ? (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                          {r.categoria || r.sentimento}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 max-w-[220px]">
                      <span className="text-sm text-slate-500 truncate block">
                        {r.comentario || <span className="text-slate-300">—</span>}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {(() => {
                        const digits = String(r.clientes?.whatsapp || "").replace(/\D/g, "");
                        const numero =
                          digits.length === 0 ? "" : digits.length <= 11 ? `55${digits}` : digits;
                        const nomeFirst = (r.clientes?.nome || "").split(" ")[0] || "";
                        const texto = isDetr
                          ? `Olá ${nomeFirst}! Vimos sua avaliação (nota ${r.nota}) e queremos entender o que aconteceu para melhorar. Pode nos contar mais?`
                          : `Olá ${nomeFirst}! Obrigado pelo seu feedback (nota ${r.nota}). Gostaríamos de saber mais sobre sua experiência.`;
                        const href = numero
                          ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
                          : undefined;
                        const cls = isDetr
                          ? "text-xs px-3 py-1.5 rounded-md border border-[#F09595] bg-[#FCEBEB] text-[#791F1F] hover:bg-[#FCEBEB]/80 font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                          : "text-xs px-3 py-1.5 rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed";
                        return (
                          <button
                            className={cls}
                            disabled={!href}
                            title={
                              href
                                ? `Responder via WhatsApp (${r.clientes?.whatsapp})`
                                : "Cliente sem WhatsApp cadastrado"
                            }
                            onClick={() => {
                              if (!href) {
                                toast.error("Cliente sem WhatsApp cadastrado.");
                                return;
                              }
                              window.open(href, "_blank", "noopener,noreferrer");
                            }}
                          >
                            Responder
                          </button>
                        );
                      })()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Mostrando {Math.min(50, respostas.length)} de {respostas.length} respostas
          </span>
          {respostas.length > 50 && (
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-7"
              onClick={() => setVerTodas(true)}
            >
              Ver todas ({respostas.length})
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function GaugeNPS({ score }: { score: number }) {
  const angle = ((score + 100) / 200) * 180;
  const rad = (angle - 180) * (Math.PI / 180);
  const cx = 80,
    cy = 75,
    r = 60;
  const px = cx + r * Math.cos(rad);
  const py = cy + r * Math.sin(rad);

  return (
    <svg viewBox="0 0 160 90" className="w-40 h-24">
      <defs>
        <linearGradient id="gNps" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#F09595" />
          <stop offset="40%" stopColor="#EF9F27" />
          <stop offset="70%" stopColor="#5DCAA5" />
          <stop offset="100%" stopColor="#085041" />
        </linearGradient>
      </defs>
      <path
        d="M 20 75 A 60 60 0 0 1 140 75"
        fill="none"
        stroke="#F1EFE8"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M 20 75 A 60 60 0 0 1 140 75"
        fill="none"
        stroke="url(#gNps)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <circle cx={px} cy={py} r="5" fill="#4F3EF5" />
      <text x="80" y="65" textAnchor="middle" fontSize="22" fontWeight="600" fill="#0f172a">
        {score}
      </text>
    </svg>
  );
}

interface KpiNpsProps {
  label: string;
  icon: React.ReactNode;
  value: number;
  pct: number;
  barColor: string;
  barBg: string;
  valueColor: string;
  sub: string;
}

function KpiNps({ label, icon, value, pct, barColor, barBg, valueColor, sub }: KpiNpsProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2 text-[11px] font-medium text-slate-400 uppercase tracking-widest">
        {icon} {label}
      </div>
      <div className={cn("text-3xl font-semibold", valueColor)}>{value}</div>
      <div className="text-sm text-slate-400 mt-1">{pct}% das respostas</div>
      <div className="h-1.5 rounded-full mt-3 overflow-hidden" style={{ background: barBg }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: barColor }}
        />
      </div>
      <div className="text-[11px] text-slate-400 mt-1.5">{sub}</div>
    </div>
  );
}
