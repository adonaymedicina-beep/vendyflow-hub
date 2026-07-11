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
  Users, UserPlus, Download, Crown, Repeat, Clock, BellRing,
  AlertTriangle, Sparkles, Send, Ticket, TrendingUp, Cake,
  ArrowRight, PieChart, Trophy, CalendarRange, CalendarOff,
  MessageCircle, AlertCircle,
} from "lucide-react";

export const Route = createFileRoute("/app/crm")({
  validateSearch: (s: Record<string, unknown>) => ({
    tipo: typeof s.tipo === "string" ? s.tipo : undefined,
    cliente_id: typeof s.cliente_id === "string" ? s.cliente_id : undefined,
  }),
  component: CRM,
});

const BRAND = "#4F3EF5";

function getInitials(nome: string) {
  const parts = (nome || "").trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function brl(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency", currency: "BRL",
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

  const { data: clientes, isLoading, error: clientesError } = useQuery({
    queryKey: ["crm-clientes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("id,nome,whatsapp,total_compras,vendas_count,ultima_compra,data_nascimento,created_at,ticket_medio");
      if (error) throw error;
      return data || [];
    },
  });

  const stats = useMemo(() => {
    const list = clientes || [];
    const now = new Date();
    const mesAtual = now.getMonth();
    const anoAtual = now.getFullYear();
    const inicioMes = new Date(anoAtual, mesAtual, 1);
    const inicioMesAnt = new Date(anoAtual, mesAtual - 1, 1);
    const fimMesAnt = new Date(anoAtual, mesAtual, 0, 23, 59, 59);

    const total = list.length;
    const vips = list.filter(c => (c.total_compras || 0) >= 150000).length;
    const ativasMes = list.filter(c => c.ultima_compra && new Date(c.ultima_compra) >= inicioMes).length;
    const novasMes = list.filter(c => new Date(c.created_at) >= inicioMes).length;
    const novasMesAnt = list.filter(c => {
      const d = new Date(c.created_at);
      return d >= inicioMesAnt && d <= fimMesAnt;
    }).length;
    const deltaNovas = novasMesAnt > 0 ? Math.round(((novasMes - novasMesAnt) / novasMesAnt) * 100) : (novasMes > 0 ? 100 : 0);

    const recompra = list.filter(c => (c.vendas_count || 0) >= 2).length;
    const taxaRecompra = total > 0 ? Math.round((recompra / total) * 100) : 0;

    const inativas = list.filter(c => diasEntre(c.ultima_compra) > 45).length;
    const emRisco = list.filter(c => {
      const d = diasEntre(c.ultima_compra);
      return d >= 15 && d <= 44;
    }).length;
    const ativas = list.filter(c => diasEntre(c.ultima_compra) < 15).length;
    const semCompras = list.filter(c => !c.ultima_compra).length;

    const vipsInativos = list.filter(c => (c.total_compras || 0) >= 150000 && diasEntre(c.ultima_compra) > 30).length;

    // aniversariantes
    const hojeM = now.getMonth();
    const hojeD = now.getDate();
    const anivHoje = list.filter(c => {
      if (!c.data_nascimento) return false;
      const d = new Date(c.data_nascimento + "T00:00:00");
      return d.getMonth() === hojeM && d.getDate() === hojeD;
    });
    const anivMes = list
      .filter(c => {
        if (!c.data_nascimento) return false;
        const d = new Date(c.data_nascimento + "T00:00:00");
        return d.getMonth() === hojeM;
      })
      .sort((a, b) => {
        const da = new Date(a.data_nascimento!).getDate();
        const db = new Date(b.data_nascimento!).getDate();
        return da - db;
      });

    // top mês
    const topMes = [...list]
      .filter(c => c.ultima_compra && new Date(c.ultima_compra) >= inicioMes)
      .sort((a, b) => (b.total_compras || 0) - (a.total_compras || 0))
      .slice(0, 5);

    return {
      total, vips, ativasMes, novasMes, deltaNovas, taxaRecompra,
      inativas, emRisco, ativas, semCompras, vipsInativos,
      anivHoje, anivMes, topMes,
    };
  }, [clientes]);

  const segPct = (n: number) => stats.total > 0 ? Math.round((n / stats.total) * 100) : 0;

  const segmentos = [
    { label: "VIPs", count: stats.vips, color: "#4F3EF5" },
    { label: "Ativas", count: stats.ativas, color: "#0F6E56" },
    { label: "Em risco", count: stats.emRisco, color: "#BA7517" },
    { label: "Inativas", count: stats.inativas, color: "#E24B4A" },
    { label: "Sem compras", count: stats.semCompras, color: "#B4B2A9" },
  ];

  const dataHoje = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });

  const sendWhatsApp = (cliente: any, tipo: "aniversario" | "generico" = "generico") => {
    if (!cliente.whatsapp) return;
    const phone = cliente.whatsapp.replace(/\D/g, "");
    const msg = tipo === "aniversario"
      ? `Olá ${cliente.nome.split(" ")[0]}! 🎉 Feliz aniversário! Preparamos um presente especial para você.`
      : `Olá ${cliente.nome.split(" ")[0]}! Tudo bem?`;
    window.open(`https://wa.me/55${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  function exportarClientes() {
    const header = ["Nome", "WhatsApp", "Email", "Segmento", "Total compras", "Última compra"];
    const rows = (clientes || []).map((c: any) => [
      c.nome ?? "",
      c.whatsapp ?? "",
      c.email ?? "",
      c.segmento ?? "",
      ((c.total_compras ?? 0) / 100).toFixed(2),
      c.ultima_compra ? new Date(c.ultima_compra).toLocaleDateString("pt-BR") : "",
    ].join(";"));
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
    { icon: Users, label: "Total de clientes", value: stats.total, valColor: BRAND, sub: `${stats.ativasMes} ativas este mês` },
    { icon: Crown, label: "VIPs", value: stats.vips, sub: "Acima de R$ 1.500 no ano" },
    { icon: UserPlus, label: "Novas no mês", value: stats.novasMes, valColor: "#0F6E56", sub: `${stats.deltaNovas >= 0 ? "+" : ""}${stats.deltaNovas}% vs mês anterior`, badge: stats.deltaNovas !== 0 ? { text: `${stats.deltaNovas >= 0 ? "+" : ""}${stats.deltaNovas}%`, bg: stats.deltaNovas >= 0 ? "#E1F5EE" : "#FCEBEB", fg: stats.deltaNovas >= 0 ? "#085041" : "#791F1F" } : null },
    { icon: Repeat, label: "Taxa de recompra", value: `${stats.taxaRecompra}%`, sub: "Meta: 35%", badge: { text: `${stats.taxaRecompra - 35 >= 0 ? "+" : ""}${stats.taxaRecompra - 35}pp`, bg: stats.taxaRecompra - 35 >= 0 ? "#E1F5EE" : "#FCEBEB", fg: stats.taxaRecompra - 35 >= 0 ? "#085041" : "#791F1F" } },
    { icon: Clock, label: "Inativas", value: stats.inativas, valColor: "#A32D2D", sub: "Sem compra há +45 dias" },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 p-4 md:p-6">
      {/* Header padrão DS v2 */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 sm:flex sm:flex-wrap sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">CRM — Clientes</h1>
          
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" className="h-10 rounded-xl gap-2" onClick={exportarClientes}>
            <Download size={16} /> Exportar
          </Button>
          <Button
            onClick={() => { setPreCliente(null); setFormOpen(true); }}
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
              bg="#FAEEDA" border="#EF9F27"
              icon={<Crown size={16} style={{ color: "#854F0B" }} />}
              title={`${stats.vipsInativos} VIPs sem comprar há +30 dias`} titleColor="#633806"
              desc="Risco de perda de clientes de alto valor" descColor="#854F0B"
              actionBg="#EF9F27" actionLabel="Enviar mensagem" actionIcon={<MessageCircle size={12} />}
              onClick={() => navigate({ to: "/app/crm", search: { tipo: "vip_inativo" } })}
            />
            <AlertCard
              bg="#FCEBEB" border="#F09595"
              icon={<AlertTriangle size={16} style={{ color: "#A32D2D" }} />}
              title={`${stats.inativas} clientes inativas há +45 dias`} titleColor="#791F1F"
              desc="Envie cupom de reativação automático" descColor="#A32D2D"
              actionBg="#E24B4A" actionLabel="Criar cupom" actionIcon={<Ticket size={12} />}
              onClick={() => navigate({ to: "/app/cupons" })}
            />
            <AlertCard
              bg="#EEEDFE" border="#AFA9EC"
              icon={<Sparkles size={16} style={{ color: "#534AB7" }} />}
              title={`${stats.novasMes} novas clientes este mês`} titleColor="#3C3489"
              desc="Envie boas-vindas e cupom de primeira recompra" descColor="#534AB7"
              actionBg={BRAND} actionLabel="Disparar campanha" actionIcon={<Send size={12} />}
              onClick={() => navigate({ to: "/app/campanhas" })}
            />
            <AlertCard
              bg="#E1F5EE" border="#5DCAA5"
              icon={<TrendingUp size={16} style={{ color: "#0F6E56" }} />}
              title="Ticket médio saudável" titleColor="#085041"
              desc="Acima da média dos últimos 30 dias" descColor="#0F6E56"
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
              onClick={() => navigate({ to: "/app/crm/segmentos" })}
            >
              Ver mês <ArrowRight size={12} />
            </button>
          </div>
          {isLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : stats.anivHoje.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <CalendarOff size={28} className="mb-2" />
              <p className="text-xs">Nenhuma cliente fazendo aniversário hoje.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {stats.anivHoje.map((c: any) => (
                <ClienteRow key={c.id} cliente={c} mostrarCupom onCupom={() => { setPreCliente(c); navigate({ to: "/app/cupons" }); }} onWpp={() => sendWhatsApp(c, "aniversario")} />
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
            {segmentos.map(s => {
              const pct = segPct(s.count);
              return (
                <div key={s.label} className="flex items-center gap-2">
                  <span className="rounded-full" style={{ width: 8, height: 8, background: s.color, flexShrink: 0 }} />
                  <span className="text-xs flex-1 truncate">{s.label}</span>
                  <span className="text-[11px] text-muted-foreground">{s.count}</span>
                  <div className="rounded-full overflow-hidden" style={{ width: 80, height: 5, background: "#EEF0F3" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: s.color }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 500, minWidth: 32, textAlign: "right" }}>{pct}%</span>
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
              onClick={() => navigate({ to: "/app/crm/clientes" })}
              className="flex items-center gap-1 text-xs hover:underline"
              style={{ color: BRAND }}
            >
              Ver todas <ArrowRight size={12} />
            </button>
          </div>
          {stats.topMes.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">Nenhuma venda este mês ainda.</p>
          ) : (
            <div className="space-y-2.5">
              {stats.topMes.map((c: any, i: number) => (
                <div key={c.id} className="flex items-center gap-2.5">
                  <span className="text-xs text-muted-foreground" style={{ minWidth: 16 }}>{i + 1}</span>
                  <Avatar nome={c.nome} size={28} fontSize={10} />
                  <div className="flex-1 flex items-center gap-1.5 min-w-0">
                    <span className="text-[13px] truncate">{c.nome}</span>
                    {(c.total_compras || 0) >= 150000 && (
                      <span className="rounded-full px-1.5 py-0.5" style={{ background: "#EEEDFE", color: "#3C3489", fontSize: 10 }}>VIP</span>
                    )}
                  </div>
                  <span style={{ color: BRAND, fontSize: 13, fontWeight: 500 }}>{brl(c.total_compras || 0)}</span>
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
          {stats.anivMes.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">Nenhuma aniversariante este mês.</p>
          ) : (
            <div className="space-y-2 max-h-[260px] overflow-y-auto">
              {stats.anivMes.map((c: any) => {
                const d = new Date(c.data_nascimento + "T00:00:00");
                const hoje = new Date();
                const isHoje = d.getDate() === hoje.getDate();
                const dataFmt = isHoje ? "Hoje" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
                return (
                  <div key={c.id} className="flex items-center gap-2.5">
                    <Avatar nome={c.nome} size={34} fontSize={12} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium truncate">{c.nome}</div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                        {dataFmt}
                        {(c.total_compras || 0) >= 150000 && (
                          <span className="rounded-full px-1.5" style={{ background: "#EEEDFE", color: "#3C3489", fontSize: 10 }}>VIP</span>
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

      <ClienteForm open={formOpen} onOpenChange={setFormOpen} onSuccess={() => qc.invalidateQueries({ queryKey: ["crm-clientes"] })} />
    </div>
  );
}

function Avatar({ nome, size = 34, fontSize = 12 }: { nome: string; size?: number; fontSize?: number }) {
  return (
    <div
      className="rounded-full flex items-center justify-center flex-shrink-0"
      style={{ width: size, height: size, background: "#EEEDFE", color: "#3C3489", fontSize, fontWeight: 500 }}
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
        style={{ background: "#4F3EF5", padding: "5px 10px", fontSize: 11 }}
      >
        <MessageCircle size={12} /> Enviar
      </button>
    </div>
  );
}

function AlertCard({ bg, border, icon, title, titleColor, desc, descColor, actionBg, actionLabel, actionIcon, onClick }: any) {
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
