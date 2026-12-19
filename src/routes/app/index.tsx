/**
 * VENDY360-DOC — Dashboard principal
 * Arquivo: src/routes/app/index.tsx
 *
 * Tela inicial após login: KPIs dinâmicos personalizáveis, filtro de data, ações inteligentes, gráficos e modal de indicação semanal.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/hooks/use-tenant";
import { supabase } from "@/integrations/supabase/client";
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ArrowRight,
  Sparkles,
  HelpCircle,
  Store,
  UserCircle2,
  LayoutDashboard,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { DynamicKpiCard } from "@/components/dashboard/DynamicKpiCard";
import {
  CustomizeDashboardSheet,
  useDashboardPreferences,
} from "@/components/dashboard/CustomizeDashboardSheet";
import { GoalProgressCards } from "@/components/dashboard/GoalProgressCards";
import { VendyRobot } from "@/components/dashboard/VendyRobot";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { ActionsList } from "@/components/dashboard/ActionsList";
import { InactiveClients } from "@/components/dashboard/InactiveClients";
import { OnboardingResumeBanner } from "@/components/dashboard/OnboardingResumeBanner";
import { ReferralModal } from "@/components/dashboard/ReferralModal";
import { useDashboardRealtime } from "@/hooks/use-dashboard-realtime";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const todayRange = (): DateRange => {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  const to = new Date();
  to.setHours(23, 59, 59, 999);
  return { from, to };
};

export const Route = createFileRoute("/app/")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard — Vendy360" }] }),
});

function Dashboard() {
  const { user } = useAuth();
  const { tenant, tenantId } = useTenant();
  const navigate = useNavigate();
  const [range, setRange] = useState<DateRange | undefined>(() => todayRange());
  const [vendedora, setVendedora] = useState("todas");
  const [loja, setLoja] = useState("todas");
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [chartPeriod, setChartPeriod] = useState<"7d" | "14d" | "30d">("7d");
  const lojaIdParam = loja === "todas" ? null : loja;
  const vendedorIdParam = vendedora === "todas" ? null : vendedora;
  const { data: selectedCards = [] } = useDashboardPreferences(lojaIdParam);

  useDashboardRealtime(tenant?.id);

  const { data: insights = [] } = useQuery({
    queryKey: ["dashboard-insights-widget", tenantId, lojaIdParam, vendedorIdParam],
    enabled: !!tenantId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 120 * 1000,
    queryFn: async () => {
      const msgs: string[] = [];
      const now = new Date();
      const inicioMes = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      let vendasQuery = supabase
        .from("vendas")
        .select("total")
        .eq("tenant_id", tenantId!)
        .eq("status", "finalizada")
        .neq("status", "cancelada")
        .gte("created_at", inicioMes);
      if (lojaIdParam) vendasQuery = vendasQuery.eq("loja_id", lojaIdParam);
      if (vendedorIdParam) vendasQuery = vendasQuery.eq("vendedor_id", vendedorIdParam);
      const { data: vendas } = await vendasQuery;

      const totalMes = (vendas ?? []).reduce((s: number, v: any) => s + (v.total ?? 0), 0);
      const qtd = vendas?.length ?? 0;
      const ticket = qtd > 0 ? Math.round(totalMes / qtd) : 0;

      if (qtd > 0) {
        msgs.push(
          `${qtd} venda${qtd > 1 ? "s" : ""} registrada${qtd > 1 ? "s" : ""} este mês · faturamento de ${(totalMes / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.`,
        );
        msgs.push(
          `Ticket médio do mês: ${(ticket / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} por venda.`,
        );
      } else {
        msgs.push(
          "Nenhuma venda registrada este mês ainda. Use o PDV para registrar sua primeira venda.",
        );
      }

      const corte = new Date(Date.now() - 45 * 86400000).toISOString();
      const { count: inativos } = await supabase
        .from("clientes")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId!)
        .lt("ultima_compra", corte);

      if ((inativos ?? 0) > 0) {
        msgs.push(
          `${inativos} cliente${(inativos ?? 0) > 1 ? "s" : ""} sem comprar há mais de 45 dias. Considere uma campanha de reativação.`,
        );
      }

      return msgs;
    },
  });

  const hora = new Date().getHours();
  const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  const nomeUsuario =
    (user?.user_metadata as any)?.full_name ||
    (user?.user_metadata as any)?.name ||
    user?.email?.split("@")[0] ||
    "Lojista";
  const dataAtual = new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long" });

  const { data: membros } = useQuery({
    queryKey: ["membros", tenant?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("tenant_members")
        .select("id, user_id, role, nome")
        .eq("tenant_id", tenant!.id);
      return data ?? [];
    },
    enabled: !!tenant?.id,
  });

  const { data: lojas } = useQuery({
    queryKey: ["lojas-select", tenant?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("lojas")
        .select("id, nome")
        .eq("tenant_id", tenant!.id)
        .eq("ativa", true);
      return data ?? [];
    },
    enabled: !!tenant?.id,
  });

  const rangeLabel =
    range?.from && range?.to
      ? `${format(range.from, "dd MMM", { locale: ptBR })} - ${format(range.to, "dd MMM", { locale: ptBR })}`
      : range?.from
        ? format(range.from, "dd 'de' MMMM", { locale: ptBR })
        : "Selecionar período";

  return (
    <div className="-mx-8 -mb-8 -mt-4 bg-[#F9FAFB] min-h-[calc(100vh-0px)]">
      {/* Topbar */}
      <div className="bg-white border border-[#E5E7EB] flex items-center justify-between px-5 py-2.5 gap-4 flex-wrap rounded-[14px] mx-5 mt-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-[#0D1117] leading-tight">
            {saudacao}, {nomeUsuario}
          </h1>

          <p className="text-[12px] text-[#6B7280]">Hoje, {dataAtual}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="flex items-center gap-2 border border-[#E5E7EB] bg-white rounded-full px-3 h-9 text-[12px] font-semibold text-[#0D1117] hover:bg-[#F9FAFB]"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-[#1A56DB]" />
            Personalizar
          </button>
          {/* Filtro de Data */}
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex items-center gap-2 border border-[#E5E7EB] bg-white rounded-full px-3 h-9 text-[12px] font-semibold text-[#0D1117] hover:bg-[#F9FAFB]",
                )}
              >
                <CalendarIcon className="h-3.5 w-3.5 text-[#1A56DB]" />
                {rangeLabel}
                <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="range"
                selected={range}
                onSelect={(nextRange) => {
                  if (!nextRange?.from) {
                    setRange(undefined);
                    return;
                  }
                  const from = new Date(nextRange.from);
                  from.setHours(0, 0, 0, 0);
                  const to = new Date(nextRange.to ?? nextRange.from);
                  to.setHours(23, 59, 59, 999);
                  setRange({ from, to });
                }}
                numberOfMonths={typeof window !== "undefined" && window.innerWidth < 768 ? 1 : 2}
                locale={ptBR}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>

          {/* Vendedoras (apenas se houver mais de 1) */}
          {(membros?.length ?? 0) > 1 && (
            <Select value={vendedora} onValueChange={setVendedora}>
              <SelectTrigger className="h-9 rounded-full border-[#E5E7EB] bg-white text-[12px] font-semibold text-[#0D1117] px-3 gap-2 w-auto">
                <UserCircle2 className="h-3.5 w-3.5 text-[#1A56DB]" />
                <SelectValue placeholder="Vendedoras" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as vendedoras</SelectItem>
                {(membros ?? [])
                  .filter((m: any) => !!m.user_id)
                  .map((m: any) => (
                    <SelectItem key={m.id} value={m.user_id}>
                      {m.nome ?? m.role ?? m.user_id?.slice(0, 8) ?? "Usuário"}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          )}

          {/* Loja (apenas se houver mais de 1) */}
          {(lojas?.length ?? 0) > 1 && (
            <Select value={loja} onValueChange={setLoja}>
              <SelectTrigger className="h-9 rounded-full border-[#E5E7EB] bg-white text-[12px] font-semibold text-[#0D1117] px-3 gap-2 w-auto">
                <Store className="h-3.5 w-3.5 text-[#1A56DB]" />
                <SelectValue placeholder="Loja" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as lojas</SelectItem>
                {(lojas ?? []).map((l: any) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="p-5 flex flex-col gap-3.5">
        <OnboardingResumeBanner />
        {/* KPIs */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {selectedCards.map((key) => (
            <DynamicKpiCard
              key={key}
              cardKey={key}
              tenantId={tenant?.id}
              lojaId={lojaIdParam}
              vendedorId={vendedorIdParam}
              dateFrom={range?.from}
              dateTo={range?.to}
            />
          ))}
        </div>

        <CustomizeDashboardSheet
          open={customizeOpen}
          onOpenChange={setCustomizeOpen}
          selected={selectedCards}
          lojaId={lojaIdParam}
        />

        {/* Metas + IA */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.3fr_1fr] gap-3">
          {/* Card azul de metas */}
          <div className="rounded-[14px] p-5" style={{ background: "#1A56DB" }}>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                Desempenho de metas
              </span>
              <HelpCircle className="h-3.5 w-3.5 text-white/70" />
            </div>
            <GoalProgressCards
              tenantId={tenant?.id}
              lojaId={lojaIdParam}
              vendedorId={vendedorIdParam}
            />
          </div>

          {/* Assistente IA */}
          <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-5">
            <div className="grid grid-cols-[1fr_auto] gap-3 items-start">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-[22px] w-[22px] text-[#1A56DB]" />
                  <span className="text-[15px] font-bold text-[#0D1117]">Assistente Vendy IA</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EBF5FF] text-[#1A56DB]">
                    BETA
                  </span>
                </div>

                <ul className="flex flex-col gap-2">
                  {(insights.length === 0 ? ["Carregando dados..."] : insights).map((t, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="h-[7px] w-[7px] rounded-full bg-[#1A56DB] mt-[7px] shrink-0" />
                      <span className="text-[12.5px] text-[#374151] leading-snug">{t}</span>
                    </li>
                  ))}
                </ul>

                <div className="rounded-[9px] bg-[#F0F7FF] px-3 py-2.5">
                  <div className="text-[12.5px] text-[#374151]">
                    Acesse Campanhas para disparar uma mensagem de reativação para os clientes
                    inativos.
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate({ to: "/app/assistente" })}
                  className="flex items-center justify-center gap-2 bg-[#1A56DB] hover:bg-[#0C3BAA] text-white font-bold text-[13px] rounded-[10px] px-4 py-3 transition-colors"
                >
                  Ver sugestões da IA
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <VendyRobot size={220} />
            </div>
          </div>
        </div>

        {/* Gráfico + Ações + Inativos */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] xl:grid-cols-[1fr_220px_220px] gap-3">
          {/* Evolução de vendas */}
          <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-[18px]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-bold uppercase tracking-wider text-[#6B7280]">
                Evolução de vendas
              </span>
              <Select
                value={chartPeriod}
                onValueChange={(v) => setChartPeriod(v as "7d" | "14d" | "30d")}
              >
                <SelectTrigger className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-[7px] px-2.5 py-1 text-[11px] font-semibold text-[#374151] h-auto w-auto">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">Últimos 7 dias</SelectItem>
                  <SelectItem value="14d">Últimos 14 dias</SelectItem>
                  <SelectItem value="30d">Últimos 30 dias</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <SalesChart
              tenantId={tenant?.id}
              lojaId={lojaIdParam}
              vendedorId={vendedorIdParam}
              dateFrom={range?.from}
              dateTo={range?.to}
              period={chartPeriod}
            />
            <div className="flex items-center justify-center gap-4 mt-2 text-[11px] text-[#6B7280]">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-4 h-[2px] bg-[#1A56DB] rounded-full" />
                Vendas
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="inline-block w-4 h-[2px] rounded-full"
                  style={{
                    background:
                      "repeating-linear-gradient(90deg,rgba(26,86,219,0.5) 0 3px,transparent 3px 6px)",
                  }}
                />
                Média
              </span>
            </div>
            <div className="text-center mt-3">
              <Link
                to="/app/vendas"
                className="text-[12px] font-bold text-[#1A56DB] hover:underline"
              >
                Ver relatório completo →
              </Link>
            </div>
          </div>

          <ActionsList />
          <InactiveClients />
        </div>

        <ReferralModal />
      </div>
    </div>
  );
}
