/**
 * VENDY360-DOC — CRM — Visão Geral
 * Arquivo: src/routes/app/crm.tsx
 *
 * Dashboard CRM: KPIs (VIPs, novos, recompra), alertas inteligentes, aniversariantes e segmentação.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ClienteForm } from "@/components/crm/ClienteForm";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  UserPlus,
  Download,
  Crown,
  Repeat,
  Clock,
  BellRing,
  AlertTriangle,
  Sparkles,
  Send,
  Ticket,
  TrendingUp,
  Cake,
  ArrowRight,
  PieChart,
  Trophy,
  CalendarRange,
  CalendarOff,
  MessageCircle,
  AlertCircle,
} from "lucide-react";

export const Route = createFileRoute("/app/crm")({
  validateSearch: (s: Record<string, unknown>) => ({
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

function CRM() {
  const location = useLocation();
  return location.pathname === "/app/crm" ? <CRMContent /> : <Outlet />;
}

function CRMContent() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [preCliente, setPreCliente] = useState<any>(null);

  // === Helpers de data ===
  const { inicioMes, inicioMesAnt, fimMesAnt, d45, d30, d15, hojeM, hojeD } = useMemo(() => {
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
      };
    },
  });

  // === Top 5 do mês (query dedicada com limit no banco) ===
  const { data: topMes = [] } = useQuery({
    queryKey: ["crm-top-mes", inicioMes],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("id,nome,whatsapp,total_compras,vendas_count,ultima_compra")
        .gte("ultima_compra", inicioMes)
        .order("total_compras", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data ?? [];
    },
  });

  // === Aniversariantes: só quem tem data_nascimento (subset pequeno) ===
  const { data: aniversariantes = [] } = useQuery({
    queryKey: ["crm-aniversariantes", hojeM],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("id,nome,whatsapp,data_nascimento,total_compras")
        .not("data_nascimento", "is", null)
        .limit(1000);
      if (error) throw error;
      return (data ?? []).filter((c: any) => {
        const d = new Date(c.data_nascimento + "T00:00:00");
        return d.getMonth() === hojeM;
      });
    },
  });

  const anivHoje = useMemo(
    () =>
      aniversariantes.filter(
        (c: any) => new Date(c.data_nascimento + "T00:00:00").getDate() === hojeD,
      ),
    [aniversariantes, hojeD],
  );
  const anivMes = useMemo(
    () =>
      [...aniversariantes].sort(
        (a: any, b: any) =>
          new Date(a.data_nascimento + "T00:00:00").getDate() -
          new Date(b.data_nascimento + "T00:00:00").getDate(),
      ),
    [aniversariantes],
  );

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
  };
  const statsView = { ...s, anivHoje, anivMes, topMes };

  const segPct = (n: number) => (statsView.total > 0 ? Math.round((n / statsView.total) * 100) : 0);

  const segmentos = [
    { label: "VIPs", count: statsView.vips, color: "#1A56DB" },
    { label: "Ativas", count: statsView.ativas, color: "#0F6E56" },
    { label: "Em risco", count: statsView.emRisco, color: "#BA7517" },
    { label: "Inativas", count: statsView.inativas, color: "#E24B4A" },
    { label: "Sem compras", count: statsView.semCompras, color: "#B4B2A9" },
  ];

  const dataHoje = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });

  const sendWhatsApp = (cliente: any, tipo: "aniversario" | "generico" = "generico") => {
    if (!cliente.whatsapp) return;
    const phone = cliente.whatsapp.replace(/\D/g, "");
    const msg =
      tipo === "aniversario"
        ? `Olá ${cliente.nome.split(" ")[0]}! 🎉 Feliz aniversário! Preparamos um presente especial para você.`
        : `Olá ${cliente.nome.split(" ")[0]}! Tudo bem?`;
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

  const kpis = [
    {
      icon: Users,
      label: "Total de clientes",
      value: statsView.total,
      valColor: BRAND,
      sub: `${statsView.ativasMes} ativas este mês`,
    },
    { icon: Crown, label: "VIPs", value: statsView.vips, sub: "Acima de R$ 1.500 no ano" },
    {
      icon: UserPlus,
      label: "Novas no mês",
      value: statsView.novasMes,
      valColor: "#0F6E56",
      sub: `${statsView.deltaNovas >= 0 ? "+" : ""}${statsView.deltaNovas}% vs mês anterior`,
      badge:
        statsView.deltaNovas !== 0
          ? {
              text: `${statsView.deltaNovas >= 0 ? "+" : ""}${statsView.deltaNovas}%`,
              bg: statsView.deltaNovas >= 0 ? "#E1F5EE" : "#FCEBEB",
              fg: statsView.deltaNovas >= 0 ? "#085041" : "#791F1F",
            }
          : null,
    },
    {
      icon: Repeat,
      label: "Taxa de recompra",
      value: `${statsView.taxaRecompra}%`,
      sub: "Meta: 35%",
      badge: {
        text: `${statsView.taxaRecompra - 35 >= 0 ? "+" : ""}${statsView.taxaRecompra - 35}pp`,
        bg: statsView.taxaRecompra - 35 >= 0 ? "#E1F5EE" : "#FCEBEB",
        fg: statsView.taxaRecompra - 35 >= 0 ? "#085041" : "#791F1F",
      },
    },
    {
      icon: Clock,
      label: "Inativas",
      value: statsView.inativas,
      valColor: "#A32D2D",
      sub: "Sem compra há +45 dias",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header padrão DS v2 */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 sm:flex sm:flex-wrap sm:justify-between">
        <div className="min-w-0">
          <h1>Clientes — visão geral</h1>
          <p className="text-sm text-[#475467]">
            Quem compra, quem sumiu e quem merece um carinho hoje.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" className="h-10 rounded-xl gap-2" onClick={exportarClientes}>
            <Download size={16} /> Exportar
          </Button>
          <Button
            onClick={() => {
              setPreCliente(null);
              setFormOpen(true);
            }}
            className="h-10 rounded-xl gap-2 text-white"
            style={{ background: BRAND }}
          >
            <UserPlus size={16} /> Nova cliente
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpis.map((k, i) => {
          const Icon = k.icon;
          return (
            <div key={i} className="relative bg-white border border-slate-200 rounded-xl p-4">
              {k.badge && (
                <span
                  className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[11px] font-medium"
                  style={{ background: k.badge.bg, color: k.badge.fg }}
                >
                  {k.badge.text}
                </span>
              )}
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500">{k.label}</span>
                <Icon size={16} style={{ color: BRAND }} />
              </div>
              {isLoading ? (
                <Skeleton className="h-7 w-20 my-1" />
              ) : (
                <div className="text-2xl font-semibold" style={{ color: k.valColor || "#0F172A" }}>
                  {k.value}
                </div>
              )}
              <div className="text-xs text-slate-500 mt-1">{k.sub}</div>
            </div>
          );
        })}
      </div>

      {/* LINHA PRINCIPAL */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Alertas */}
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-2 mb-3">
            <BellRing size={16} style={{ color: BRAND }} />
            <h3 className="font-medium text-sm">Alertas inteligentes</h3>
          </div>
          <div className="space-y-2">
            <AlertCard
              bg="#FAEEDA"
              border="#EF9F27"
              icon={<Crown size={16} style={{ color: "#854F0B" }} />}
              title={`${statsView.vipsInativos} VIPs sem comprar há +30 dias`}
              titleColor="#633806"
              desc="Risco de perda de clientes de alto valor"
              descColor="#854F0B"
              actionBg="#EF9F27"
              actionLabel="Enviar mensagem"
              actionIcon={<MessageCircle size={12} />}
              onClick={() =>
                navigate({ to: "/app/crm", search: { tipo: "vip_inativo", cliente_id: undefined } })
              }
            />
            <AlertCard
              bg="#FCEBEB"
              border="#F09595"
              icon={<AlertTriangle size={16} style={{ color: "#A32D2D" }} />}
              title={`${statsView.inativas} clientes inativas há +45 dias`}
              titleColor="#791F1F"
              desc="Envie cupom de reativação automático"
              descColor="#A32D2D"
              actionBg="#E24B4A"
              actionLabel="Criar cupom"
              actionIcon={<Ticket size={12} />}
              onClick={() => navigate({ to: "/app/cupons", search: { segmento_id: undefined } })}
            />
            <AlertCard
              bg="#EEF3FF"
              border="#AFA9EC"
              icon={<Sparkles size={16} style={{ color: "#534AB7" }} />}
              title={`${statsView.novasMes} novas clientes este mês`}
              titleColor="#1A44B4"
              desc="Envie boas-vindas e cupom de primeira recompra"
              descColor="#534AB7"
              actionBg={BRAND}
              actionLabel="Disparar campanha"
              actionIcon={<Send size={12} />}
              onClick={() =>
                navigate({
                  to: "/app/campanhas",
                  search: { segmento_id: undefined, segmento_nome: undefined },
                })
              }
            />
            <AlertCard
              bg="#E1F5EE"
              border="#5DCAA5"
              icon={<TrendingUp size={16} style={{ color: "#0F6E56" }} />}
              title="Ticket médio saudável"
              titleColor="#085041"
              desc="Acima da média dos últimos 30 dias"
              descColor="#0F6E56"
            />
          </div>
        </div>

        {/* Aniversariantes do dia */}
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Cake size={16} style={{ color: BRAND }} />
              <h3 className="font-medium text-sm">Aniversariantes do dia</h3>
            </div>
            <button
              className="flex items-center gap-1 text-xs font-medium hover:underline"
              style={{ color: BRAND, fontSize: 12 }}
              onClick={() =>
                navigate({
                  to: "/app/crm/segmentos",
                  search: { tipo: undefined, cliente_id: undefined },
                })
              }
            >
              Ver mês <ArrowRight size={12} />
            </button>
          </div>
          {isLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : statsView.anivHoje.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <CalendarOff size={28} className="mb-2" />
              <p className="text-xs">Nenhuma cliente fazendo aniversário hoje.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {statsView.anivHoje.map((c: any) => (
                <ClienteRow
                  key={c.id}
                  cliente={c}
                  mostrarCupom
                  onCupom={() => {
                    setPreCliente(c);
                    navigate({ to: "/app/cupons", search: { segmento_id: undefined } });
                  }}
                  onWpp={() => sendWhatsApp(c, "aniversario")}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* LINHA INFERIOR */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Segmentação */}
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-2 mb-3">
            <PieChart size={16} style={{ color: BRAND }} />
            <h3 className="font-medium text-sm">Segmentação</h3>
          </div>
          <div className="space-y-2.5">
            {segmentos.map((s) => {
              const pct = segPct(s.count);
              return (
                <div key={s.label} className="flex items-center gap-2">
                  <span
                    className="rounded-full"
                    style={{ width: 8, height: 8, background: s.color, flexShrink: 0 }}
                  />
                  <span className="text-xs flex-1 truncate">{s.label}</span>
                  <span className="text-[11px] text-muted-foreground">{s.count}</span>
                  <div
                    className="rounded-full overflow-hidden"
                    style={{ width: 80, height: 5, background: "#EEF0F3" }}
                  >
                    <div style={{ width: `${pct}%`, height: "100%", background: s.color }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 500, minWidth: 32, textAlign: "right" }}>
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top clientes do mês */}
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Trophy size={16} style={{ color: BRAND }} />
              <h3 className="font-medium text-sm">Top clientes do mês</h3>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate({
                  to: "/app/crm/historico",
                  search: { tipo: undefined, cliente_id: undefined },
                })
              }
              className="flex items-center gap-1 text-xs hover:underline"
              style={{ color: BRAND }}
            >
              Ver todas <ArrowRight size={12} />
            </button>
          </div>
          {statsView.topMes.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">
              Nenhuma venda este mês ainda.
            </p>
          ) : (
            <div className="space-y-2.5">
              {statsView.topMes.map((c: any, i: number) => (
                <div key={c.id} className="flex items-center gap-2.5">
                  <span className="text-xs text-muted-foreground" style={{ minWidth: 16 }}>
                    {i + 1}
                  </span>
                  <Avatar nome={c.nome} size={28} fontSize={10} />
                  <div className="flex-1 flex items-center gap-1.5 min-w-0">
                    <span className="text-[13px] truncate">{c.nome}</span>
                    {(c.total_compras || 0) >= 150000 && (
                      <span
                        className="rounded-full px-1.5 py-0.5"
                        style={{ background: "#EEF3FF", color: "#1A44B4", fontSize: 10 }}
                      >
                        VIP
                      </span>
                    )}
                  </div>
                  <span style={{ color: BRAND, fontSize: 13, fontWeight: 500 }}>
                    {brl(c.total_compras || 0)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Aniversariantes do mês */}
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-2 mb-3">
            <CalendarRange size={16} style={{ color: BRAND }} />
            <h3 className="font-medium text-sm">Aniversariantes do mês</h3>
          </div>
          {statsView.anivMes.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">
              Nenhuma aniversariante este mês.
            </p>
          ) : (
            <div className="space-y-2 max-h-[260px] overflow-y-auto">
              {statsView.anivMes.map((c: any) => {
                const d = new Date(c.data_nascimento + "T00:00:00");
                const hoje = new Date();
                const isHoje = d.getDate() === hoje.getDate();
                const dataFmt = isHoje
                  ? "Hoje"
                  : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
                return (
                  <div key={c.id} className="flex items-center gap-2.5">
                    <Avatar nome={c.nome} size={34} fontSize={12} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium truncate">{c.nome}</div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                        {dataFmt}
                        {(c.total_compras || 0) >= 150000 && (
                          <span
                            className="rounded-full px-1.5"
                            style={{ background: "#EEF3FF", color: "#1A44B4", fontSize: 10 }}
                          >
                            VIP
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => sendWhatsApp(c, "aniversario")}
                      className="rounded-md p-1.5 text-white"
                      style={{ background: BRAND }}
                      title="Enviar WhatsApp"
                    >
                      <MessageCircle size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ClienteForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSuccess={() => {
          qc.invalidateQueries({ queryKey: ["crm-stats"] });
          qc.invalidateQueries({ queryKey: ["crm-top-mes"] });
          qc.invalidateQueries({ queryKey: ["crm-aniversariantes"] });
        }}
      />
    </div>
  );
}

function Avatar({
  nome,
  size = 34,
  fontSize = 12,
}: {
  nome: string;
  size?: number;
  fontSize?: number;
}) {
  return (
    <div
      className="rounded-full flex items-center justify-center flex-shrink-0"
      style={{
        width: size,
        height: size,
        background: "#EEF3FF",
        color: "#1A44B4",
        fontSize,
        fontWeight: 500,
      }}
    >
      {getInitials(nome)}
    </div>
  );
}

function ClienteRow({ cliente, mostrarCupom, onCupom, onWpp }: any) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar nome={cliente.nome} size={34} fontSize={12} />
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium truncate">{cliente.nome}</div>
        <div className="text-[11px] text-muted-foreground truncate">
          {(cliente.total_compras || 0) >= 150000 ? "Cliente VIP · " : ""}
          {brl(cliente.total_compras || 0)} no ano · {cliente.vendas_count || 0} compras
        </div>
      </div>
      {mostrarCupom && (
        <Button variant="outline" size="sm" className="h-7 text-[11px] px-2" onClick={onCupom}>
          Cupom
        </Button>
      )}
      <button
        onClick={onWpp}
        className="rounded-md text-white flex items-center gap-1"
        style={{ background: "#1A56DB", padding: "5px 10px", fontSize: 11 }}
      >
        <MessageCircle size={12} /> Enviar
      </button>
    </div>
  );
}

function AlertCard({
  bg,
  border,
  icon,
  title,
  titleColor,
  desc,
  descColor,
  actionBg,
  actionLabel,
  actionIcon,
  onClick,
}: any) {
  return (
    <div
      className="flex items-center gap-3 rounded-md"
      style={{ background: bg, border: `0.5px solid ${border}`, padding: "10px 14px" }}
    >
      <div className="flex-shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <div style={{ fontSize: 13, fontWeight: 500, color: titleColor }}>{title}</div>
        <div style={{ fontSize: 11, color: descColor }}>{desc}</div>
      </div>
      {actionLabel && (
        <button
          onClick={onClick}
          className="flex items-center gap-1 rounded-full text-white flex-shrink-0"
          style={{ background: actionBg, padding: "5px 12px", fontSize: 11, fontWeight: 500 }}
        >
          {actionIcon} {actionLabel}
        </button>
      )}
    </div>
  );
}
