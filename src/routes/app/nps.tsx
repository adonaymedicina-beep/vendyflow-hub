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
import { IconSend, IconDownload } from "@tabler/icons-react";
import { PageHeader, V2Card, Pill, GridTable } from "@/components/layout/v2";

export const Route = createFileRoute("/app/nps")({ component: NpsPage });

function NpsPage() {
  const { tenantId } = useTenant();
  const [respostas, setRespostas] = useState<any[]>([]);
  const [periodo, setPeriodo] = useState<30 | 90 | 365>(30);
  const [loading, setLoading] = useState(false);
  const [csat, setCsat] = useState<number[]>([]);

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
    const { data: cs } = await supabase
      .from("csat_respostas")
      .select("nota")
      .eq("tenant_id", tenantId)
      .gte("created_at", desde)
      .limit(1000);
    setCsat((cs || []).map((r: any) => Number(r.nota)));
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

  const total = csat.length;
  const csatPct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
  const csatFaixas = [
    ["Muito satisfeitas", csatPct(csat.filter((n) => n >= 4).length), "#12B76A"],
    ["Neutras", csatPct(csat.filter((n) => n === 3).length), "#F79009"],
    ["Insatisfeitas", csatPct(csat.filter((n) => n <= 2).length), "#F04438"],
  ] as const;

  const pontos = tendencia.map((t, i) => {
    const x = 20 + (i * 380) / Math.max(1, tendencia.length - 1);
    const y = 100 - ((t.nps + 100) / 200) * 80;
    return { x, y, ...t };
  });
  const comentarios = respostas.filter((r) => (r.comentario || "").trim()).slice(0, 8);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Satisfação"
        sub="A pesquisa vai sozinha 2 dias depois da compra. Nota baixa vira alerta."
        actions={
          <>
            <div className="flex gap-1 items-center">
              {([30, 90, 365] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriodo(p)}
                  className={cn(
                    "px-3.5 h-10 rounded-full text-sm font-medium border transition-colors",
                    periodo === p
                      ? "bg-[#101828] text-white border-[#101828]"
                      : "border-[#D0D5DD] text-[#344054] bg-white hover:bg-[#F9FAFB]",
                  )}
                >
                  {p}d
                </button>
              ))}
            </div>
            <Button variant="outline" className="h-10 rounded-lg gap-1.5" onClick={exportarNPS}>
              <IconDownload className="w-4 h-4" /> Exportar
            </Button>
            <Button variant="outline" className="h-10 rounded-lg gap-1.5" onClick={enviarPesquisa}>
              <IconSend className="w-4 h-4" /> Enviar pesquisa
            </Button>
            <Button
              asChild
              className="h-10 rounded-lg text-white"
              style={{ background: "#1A56DB" }}
            >
              <Link to="/app/csat">Ver pesquisa da cliente</Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-4 items-start">
        <div className="space-y-4">
          <V2Card title="Nota da loja">
            <div className="flex gap-7 items-end">
              <div>
                <div className="text-5xl font-semibold tracking-tight leading-none tabular-nums">
                  {stats.total > 0 ? stats.nps : "—"}
                </div>
                <div className="text-sm text-[#475467] mt-1">
                  NPS · {stats.total > 0 ? classificacao.toLowerCase() : "sem respostas"}
                </div>
                {delta !== null && stats.total > 0 && (
                  <div className="text-xs text-[#667085] mt-1">
                    {delta > 0 ? "+" : ""}
                    {delta} pts vs mês anterior
                  </div>
                )}
              </div>
              <svg viewBox="0 0 420 130" className="flex-1 min-w-0 h-[110px]">
                <polyline
                  fill="none"
                  stroke="#1A56DB"
                  strokeWidth="2.5"
                  points={pontos.map((p) => `${p.x},${p.y}`).join(" ")}
                />
                {pontos.map((p, i) => (
                  <g key={i}>
                    <circle cx={p.x} cy={p.y} r="3.5" fill="#1A56DB" />
                    <text x={p.x} y={124} textAnchor="middle" fontSize="11" fill="#667085">
                      {p.mes}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-4 pt-3 border-t border-[#EAECF0] text-sm">
              {[
                ["Promotores", stats.promoters, "Nota 9 ou 10"],
                ["Neutros", stats.passives, "Nota 7 ou 8"],
                ["Detratores", stats.detractors, "Nota 0 a 6"],
              ].map(([l, v, sub]) => (
                <div key={l as string}>
                  <div className="text-xs text-[#667085]">{l}</div>
                  <div className="text-lg font-semibold tabular-nums">{v}</div>
                  <div className="text-xs text-[#667085]">{sub}</div>
                </div>
              ))}
            </div>
          </V2Card>

          <V2Card title="Atendimento (CSAT)" right={total > 0 ? `${total} respostas` : undefined}>
            {total === 0 ? (
              <p className="text-sm text-[#667085] py-3 text-center">
                Nenhuma avaliação de atendimento no período.
              </p>
            ) : (
              <div className="space-y-2.5">
                {csatFaixas.map(([l, p, cor]) => (
                  <div key={l}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{l}</span>
                      <b>{p}%</b>
                    </div>
                    <div className="h-2 rounded-full bg-[#F2F4F7] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${p}%`, background: cor }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </V2Card>
        </div>

        <V2Card title="Comentários recentes" right={`Respostas dos últimos ${periodo} dias`}>
          <GridTable
            cols={[
              ["Nota", "60px"],
              ["Cliente", "130px"],
              ["O que disse", "1fr"],
              ["", "80px"],
            ]}
            empty={loading ? "Carregando…" : "Nenhum comentário no período."}
            rows={comentarios.map((r: any) => {
              const tone = r.nota >= 9 ? "green" : r.nota <= 6 ? "red" : "amber";
              const digits = String(r.clientes?.whatsapp || "").replace(/\D/g, "");
              const numero =
                digits.length === 0 ? "" : digits.length <= 11 ? `55${digits}` : digits;
              const primeiro = (r.clientes?.nome || "").split(" ")[0];
              const texto =
                r.nota <= 6
                  ? `Olá ${primeiro}! Vimos sua avaliação e queremos entender o que aconteceu para melhorar. Pode nos contar mais?`
                  : `Olá ${primeiro}! Obrigada pelo seu feedback. Adoramos saber da sua experiência.`;
              return {
                key: r.id,
                cells: [
                  <Pill key="n" tone={tone as any}>
                    {r.nota}
                  </Pill>,
                  r.clientes?.nome || "—",
                  r.comentario,
                  numero ? (
                    <a
                      key="r"
                      className="text-[#1A44B4] font-medium"
                      href={`https://wa.me/${numero}?text=${encodeURIComponent(texto)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Responder
                    </a>
                  ) : (
                    ""
                  ),
                ],
              };
            })}
          />
        </V2Card>
      </div>
    </div>
  );
}
