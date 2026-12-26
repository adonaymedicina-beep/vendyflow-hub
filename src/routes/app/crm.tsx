/**
 * VENDY360-DOC — CRM — Visão Geral
 * Arquivo: src/routes/app/crm.tsx
 *
 * Dashboard CRM: KPIs (VIPs, novos, recompra), alertas inteligentes, aniversariantes e segmentação.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ClienteForm } from "@/components/crm/ClienteForm";
import { Button } from "@/components/ui/button";
import { Download, MessageCircle, UserPlus, AlertCircle } from "lucide-react";
import { PageHeader, StatStrip, V2Card, Pill, GridTable } from "@/components/layout/v2";
import { Textarea } from "@/components/ui/textarea";
import { ClienteBusca } from "@/components/crm/ClienteBusca";
import { TopoSlotPortal } from "@/components/layout/TopoSlot";

export const Route = createFileRoute("/app/crm")({
  validateSearch: (s: Record<string, unknown>): { tipo?: string; cliente_id?: string } => ({
    tipo: typeof s.tipo === "string" ? s.tipo : undefined,
    cliente_id: typeof s.cliente_id === "string" ? s.cliente_id : undefined,
  }),
  component: CRM,
});

const BRAND = "#1A56DB";

function getInitials(nome: string) {
  const parts = (nome || "").trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function brl(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function diasEntre(date: string | null) {
  if (!date) return Infinity;
  return Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
}

function mensagemPara(c: any) {
  const n = (c.nome || "").split(" ")[0];
  switch (c.motivo?.label) {
    case "Aniversário":
      return `Oi, ${n}! Feliz aniversário! Separei um presente para você aqui na loja. Quer passar para buscar?`;
    case "VIP":
      return `Oi, ${n}! Chegaram novidades que combinam com o seu estilo. Quer que eu separe algumas peças para você?`;
    case "Sumida":
      return `Oi, ${n}! Sentimos sua falta por aqui. Chegou coisa nova e tenho uma condição especial para você. Quer ver?`;
    default:
      return `Oi, ${n}! Chegaram peças novas com a sua cara. Quer que eu separe para você?`;
  }
}

function CRM() {
  const location = useLocation();
  return location.pathname === "/app/crm" ? <CRMContent /> : <Outlet />;
}

function CRMContent() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);

  // === Helpers de data ===
  const { inicioMes, inicioMesAnt, fimMesAnt, d45, d30, d15, d60, d365, hojeM, hojeD } =
    useMemo(() => {
      const now = new Date();
      const y = now.getFullYear();
      const m = now.getMonth();
      return {
        inicioMes: new Date(y, m, 1).toISOString(),
        inicioMesAnt: new Date(y, m - 1, 1).toISOString(),
        fimMesAnt: new Date(y, m, 0, 23, 59, 59).toISOString(),
        d45: new Date(Date.now() - 45 * 86_400_000).toISOString(),
        d30: new Date(Date.now() - 30 * 86_400_000).toISOString(),
        d15: new Date(Date.now() - 15 * 86_400_000).toISOString(),
        d60: new Date(Date.now() - 60 * 86_400_000).toISOString(),
        d365: new Date(Date.now() - 365 * 86_400_000).toISOString(),
        hojeM: now.getMonth(),
        hojeD: now.getDate(),
      };
    }, []);

  // === Stats agregadas: 11 head-counts em paralelo (não carrega linhas) ===
  const {
    data: stats,
    isLoading,
    error: clientesError,
  } = useQuery({
    queryKey: ["crm-stats", inicioMes],
    queryFn: async () => {
      const c = async (build: (q: any) => any) => {
        const { count, error } = build(
          supabase.from("clientes").select("id", { count: "exact", head: true }),
        );
        if (error) throw error;
        return count ?? 0;
      };

      const [
        total,
        vips,
        ativasMes,
        novasMes,
        novasMesAnt,
        recompra,
        semCompras,
        ativas,
        emRisco,
        inativasCom,
        vipsInativos,
        ativas12,
        sumidas60,
      ] = await Promise.all([
        c((q) => q),
        c((q) => q.gte("total_compras", 150000)),
        c((q) => q.gte("ultima_compra", inicioMes)),
        c((q) => q.gte("created_at", inicioMes)),
        c((q) => q.gte("created_at", inicioMesAnt).lte("created_at", fimMesAnt)),
        c((q) => q.gte("vendas_count", 2)),
        c((q) => q.is("ultima_compra", null)),
        c((q) => q.gte("ultima_compra", d15)),
        c((q) => q.gte("ultima_compra", d45).lt("ultima_compra", d15)),
        c((q) => q.lt("ultima_compra", d45)),
        c((q) =>
          q.gte("total_compras", 150000).or(`ultima_compra.lt.${d30},ultima_compra.is.null`),
        ),
        c((q) => q.gte("ultima_compra", d365)),
        c((q) => q.lt("ultima_compra", d60)),
      ]);

      // inativas: sem compra há +45 dias OU nunca comprou (comportamento antigo)
      const inativas = inativasCom + semCompras;
      const deltaNovas =
        novasMesAnt > 0
          ? Math.round(((novasMes - novasMesAnt) / novasMesAnt) * 100)
          : novasMes > 0
            ? 100
            : 0;
      const taxaRecompra = total > 0 ? Math.round((recompra / total) * 100) : 0;

      return {
        total,
        vips,
        ativasMes,
        novasMes,
        novasMesAnt,
        deltaNovas,
        recompra,
        taxaRecompra,
        inativas,
        ativas,
        emRisco,
        semCompras,
        vipsInativos,
        ativas12,
        sumidas60,
      };
    },
  });

  // === Lista "Chamar hoje": quem merece contato, com o motivo ===
  const { data: candidatas = [] } = useQuery({
    queryKey: ["crm-chamar", hojeM, hojeD],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select(
          "id,nome,whatsapp,total_compras,vendas_count,ultima_compra,data_nascimento,created_at",
        )
        .not("whatsapp", "is", null)
        .order("total_compras", { ascending: false })
        .limit(400);
      if (error) throw error;
      return data ?? [];
    },
  });

  const chamarTodas = useMemo(() => {
    const out: any[] = [];
    for (const c of candidatas as any[]) {
      const dias = diasEntre(c.ultima_compra);
      let motivo: { label: string; tone: any; resumo: string; prio: number } | null = null;
      if (c.data_nascimento) {
        const d = new Date(c.data_nascimento + "T00:00:00");
        const aniv = new Date(new Date().getFullYear(), d.getMonth(), d.getDate());
        const delta = Math.round((aniv.getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
        if (delta >= 0 && delta <= 7)
          motivo = {
            label: "Aniversário",
            tone: "violet",
            resumo: delta === 0 ? "Faz aniversário hoje." : `Faz aniversário em ${delta} dias.`,
            prio: 1,
          };
      }
      if (!motivo && (c.total_compras || 0) >= 150000 && dias >= 30)
        motivo = {
          label: "VIP",
          tone: "green",
          resumo: "Cliente VIP que não compra há um tempo.",
          prio: 2,
        };
      if (!motivo && dias >= 60 && dias !== Infinity)
        motivo = {
          label: "Sumida",
          tone: "amber",
          resumo: "Já comprou e sumiu.",
          prio: 3,
        };
      if (!motivo && (c.vendas_count || 0) >= 2 && dias >= 25 && dias < 60)
        motivo = {
          label: "Recompra",
          tone: "blue",
          resumo: "Está na época de comprar de novo.",
          prio: 4,
        };
      if (motivo) out.push({ ...c, dias, motivo });
    }
    return out.sort((a, b) => a.motivo.prio - b.motivo.prio);
  }, [candidatas]);

  const chamar = chamarTodas.slice(0, 8);
  const totalChamar = chamarTodas.length;
  const [selId, setSelId] = useState<string | null>(null);
  const ficha: any = chamar.find((c: any) => c.id === selId) ?? chamar[0] ?? null;
  const [editando, setEditando] = useState(false);
  const [editado, setEditado] = useState<{ id: string; texto: string } | null>(null);
  const textoPadrao = ficha ? mensagemPara(ficha) : "";
  const texto = editado && ficha && editado.id === ficha.id ? editado.texto : textoPadrao;
  const setTexto = (t: string) => ficha && setEditado({ id: ficha.id, texto: t });

  const s = stats ?? {
    total: 0,
    vips: 0,
    ativasMes: 0,
    novasMes: 0,
    deltaNovas: 0,
    taxaRecompra: 0,
    inativas: 0,
    ativas: 0,
    emRisco: 0,
    semCompras: 0,
    vipsInativos: 0,
    ativas12: 0,
    sumidas60: 0,
  };
  const statsView = s;
  const segPct = (n: number) => (statsView.total > 0 ? Math.round((n / statsView.total) * 100) : 0);

  const abrirWhats = (cliente: any, msg: string) => {
    if (!cliente.whatsapp) return;
    const phone = cliente.whatsapp.replace(/\D/g, "");
    window.open(`https://wa.me/55${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  async function exportarClientes() {
    // Baixa em chunks de 1000 para não travar; export pontual, roda só no clique.
    const chunk = 1000;
    let offset = 0;
    const all: any[] = [];
    while (offset < 20000) {
      const { data, error } = await supabase
        .from("clientes")
        .select("nome,whatsapp,email,segmento,total_compras,ultima_compra")
        .order("created_at", { ascending: false })
        .range(offset, offset + chunk - 1);
      if (error) break;
      const batch = data ?? [];
      all.push(...batch);
      if (batch.length < chunk) break;
      offset += chunk;
    }
    const header = ["Nome", "WhatsApp", "Email", "Segmento", "Total compras", "Última compra"];
    const rows = all.map((c: any) =>
      [
        c.nome ?? "",
        c.whatsapp ?? "",
        c.email ?? "",
        c.segmento ?? "",
        ((c.total_compras ?? 0) / 100).toFixed(2),
        c.ultima_compra ? new Date(c.ultima_compra).toLocaleDateString("pt-BR") : "",
      ].join(";"),
    );
    const csv = [header.join(";"), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clientes-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (clientesError) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-500 gap-2">
        <AlertCircle className="h-8 w-8 text-red-400" />
        <p className="text-sm font-medium">Erro ao carregar dados. Tente recarregar a página.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Busca: no computador fica no espaço livre da linha das abas; no celular, aqui na página */}
      <TopoSlotPortal>
        <ClienteBusca className="w-[17rem] xl:w-[22rem]" />
      </TopoSlotPortal>
      <ClienteBusca className="lg:hidden" />
      <PageHeader
        title="Clientes"
        actions={
          <>
            <Button variant="outline" className="h-10 rounded-lg gap-2" onClick={exportarClientes}>
              <Download size={16} /> Exportar
            </Button>
            <Button
              onClick={() => {
                setFormOpen(true);
              }}
              className="h-10 rounded-lg gap-2 text-white"
              style={{ background: BRAND }}
            >
              <UserPlus size={16} /> Nova cliente
            </Button>
          </>
        }
      />

      <StatStrip
        items={[
          [
            "Clientes ativas",
            isLoading ? "…" : String(statsView.ativas12),
            "compraram em 12 meses",
          ],
          ["VIPs", isLoading ? "…" : String(statsView.vips), `${segPct(statsView.vips)}% da base`],
          [
            "Novas no mês",
            isLoading ? "…" : String(statsView.novasMes),
            `${statsView.deltaNovas >= 0 ? "+" : ""}${statsView.deltaNovas}% vs mês anterior`,
          ],
          [
            "Sem comprar há 60+ dias",
            isLoading ? "…" : String(statsView.sumidas60),
            "já compraram antes",
          ],
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
        <V2Card title="Chamar hoje" right={`${chamar.length} de ${totalChamar}`}>
          <GridTable
            cols={[
              ["Cliente", "1.4fr"],
              ["Motivo", "1fr"],
              ["Total gasto", "1fr"],
              ["Última compra", "1fr"],
            ]}
            empty="Ninguém para chamar hoje."
            onRow={(k) => setSelId(k)}
            rows={chamar.map((c: any) => ({
              key: c.id,
              cells: [
                <span
                  key="n"
                  className="font-semibold"
                  style={c.id === ficha?.id ? { color: "#1A44B4" } : undefined}
                >
                  {c.nome}
                </span>,
                <Pill key="m" tone={c.motivo.tone}>
                  {c.motivo.label}
                </Pill>,
                brl(c.total_compras || 0),
                c.dias === Infinity ? "nunca" : `${c.dias} dias`,
              ],
            }))}
          />
        </V2Card>

        <V2Card>
          {!ficha ? (
            <p className="py-10 text-center text-sm text-[#667085]">
              Escolha uma cliente na lista para ver a ficha.
            </p>
          ) : (
            <div>
              <div className="flex items-center gap-3 pb-3.5 border-b border-[#EAECF0]">
                <div className="h-12 w-12 rounded-full bg-[#EEF3FF] text-[#1A44B4] font-semibold text-lg flex items-center justify-center shrink-0">
                  {ficha.nome.trim()[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-lg font-semibold truncate">{ficha.nome}</div>
                  <div className="text-[13px] text-[#667085] truncate">
                    {ficha.whatsapp || "sem WhatsApp"}
                    {ficha.created_at
                      ? ` · cliente desde ${new Date(ficha.created_at).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}`
                      : ""}
                  </div>
                </div>
                <Pill tone={ficha.motivo.tone}>{ficha.motivo.label}</Pill>
              </div>
              <div className="grid grid-cols-3 gap-3 py-3.5 border-b border-[#EAECF0]">
                {[
                  ["Total gasto", brl(ficha.total_compras || 0)],
                  [
                    "Ticket médio",
                    brl(
                      ficha.vendas_count
                        ? Math.round((ficha.total_compras || 0) / ficha.vendas_count)
                        : 0,
                    ),
                  ],
                  ["Compras", String(ficha.vendas_count || 0)],
                ].map(([l, v]) => (
                  <div key={l}>
                    <div className="text-xs text-[#667085]">{l}</div>
                    <div className="text-lg font-semibold tabular-nums">{v}</div>
                  </div>
                ))}
              </div>
              <div className="py-3.5 border-b border-[#EAECF0] text-[13px] text-[#475467]">
                <b className="text-[#101828]">{ficha.motivo.resumo}</b>{" "}
                {ficha.dias === Infinity
                  ? "Ainda não comprou."
                  : `Última compra há ${ficha.dias} dias.`}
              </div>
              <div className="pt-3.5">
                <div className="text-[13px] font-semibold mb-1.5">Mensagem pronta</div>
                {editando ? (
                  <Textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={4} />
                ) : (
                  <div className="p-3 border border-[#D0D5DD] rounded-lg bg-[#F9FAFB] text-sm text-[#344054]">
                    {texto}
                  </div>
                )}
                <div className="flex gap-2 mt-2.5">
                  <Button
                    className="h-10 rounded-lg gap-2 text-white"
                    style={{ background: BRAND }}
                    disabled={!ficha.whatsapp}
                    onClick={() => abrirWhats(ficha, texto)}
                  >
                    <MessageCircle size={16} /> Enviar no WhatsApp
                  </Button>
                  <Button
                    variant="outline"
                    className="h-10 rounded-lg"
                    onClick={() => setEditando((v) => !v)}
                  >
                    {editando ? "Pronto" : "Editar texto"}
                  </Button>
                  <Button
                    variant="outline"
                    className="h-10 rounded-lg"
                    onClick={() =>
                      navigate({
                        to: "/app/crm/cliente/$id",
                        params: { id: ficha.id },
                      } as any)
                    }
                  >
                    Abrir ficha
                  </Button>
                </div>
              </div>
            </div>
          )}
        </V2Card>
      </div>

      <ClienteForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSuccess={() => {
          qc.invalidateQueries({ queryKey: ["crm-stats"] });
          qc.invalidateQueries({ queryKey: ["crm-chamar"] });
        }}
      />
    </div>
  );
}
