import { createFileRoute } from "@tanstack/react-router";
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
  Sun,
  CalendarDays,
  CalendarRange,
  Store,
  UserCircle2,
  Gift,
  LayoutDashboard,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { DynamicKpiCard } from "@/components/dashboard/DynamicKpiCard";
import {
  CustomizeDashboardSheet,
  useDashboardPreferences,
} from "@/components/dashboard/CustomizeDashboardSheet";
import { Button } from "@/components/ui/button";
import { PerfCard } from "@/components/dashboard/PerfCard";
import { VendyRobot } from "@/components/dashboard/VendyRobot";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { ActionsList } from "@/components/dashboard/ActionsList";
import { InactiveClients } from "@/components/dashboard/InactiveClients";
import { OnboardingResumeBanner } from "@/components/dashboard/OnboardingResumeBanner";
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

export const Route = createFileRoute("/app/")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard — Vendy360" }] }),
});

function Dashboard() {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const [range, setRange] = useState<DateRange | undefined>({
    from: new Date(),
    to: new Date(),
  });
  const [vendedora, setVendedora] = useState("todas");
  const [loja, setLoja] = useState("todas");
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const lojaIdParam = loja === "todas" ? null : loja;
  const { data: selectedCards = [] } = useDashboardPreferences(lojaIdParam);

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
        .select("id, user_id, role")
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
    <div
      className="-mx-8 -mb-8 bg-[#F9FAFB] min-h-[calc(100vh-0px)]"
      style={{ fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}
    >
      {/* Topbar */}
      <div className="bg-white border-b border-[#E5E7EB] flex items-center justify-between px-5 py-3 gap-4 flex-wrap">
        <div>
          <h1 className="text-[20px] font-extrabold text-[#0D1117] leading-tight">
            {saudacao}, {nomeUsuario}
          </h1>

          <p className="text-[12px] text-[#6B7280]">
            Hoje, {dataAtual}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Filtro de Data */}
          <Popover>
            <PopoverTrigger asChild>
              <button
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
                onSelect={setRange}
                numberOfMonths={2}
                locale={ptBR}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>

          {/* Vendedoras */}
          <Select value={vendedora} onValueChange={setVendedora}>
            <SelectTrigger className="h-9 rounded-full border-[#E5E7EB] bg-white text-[12px] font-semibold text-[#0D1117] px-3 gap-2 w-auto">
              <UserCircle2 className="h-3.5 w-3.5 text-[#1A56DB]" />
              <SelectValue placeholder="Vendedoras" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as vendedoras</SelectItem>
              {(membros ?? []).map((m: any) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.role ?? m.user_id?.slice(0, 8)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Loja */}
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
        </div>
      </div>


      {/* Main content */}
      <div className="p-5 flex flex-col gap-3.5">
        <OnboardingResumeBanner />
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <KpiCard
            icon={<DollarSign className="h-4 w-4" stroke="#1D4ED8" />}
            iconBg="#DBEAFE"
            label="Faturamento hoje"
            value="R$ 882,14"
            meta="Meta: R$ 415,25"
            badge={{ text: "↑ 212% da meta", tone: "green" }}
            spark={[20, 28, 24, 36, 42, 50, 64]}
            sparkColor="#16A34A"
          />
          <KpiCard
            icon={<Tag className="h-4 w-4" stroke="#7C3AED" />}
            iconBg="#EDE9FE"
            label="Ticket médio"
            value="R$ 88,21"
            meta="Meta: R$ 75,00"
            badge={{ text: "↑ +17% vs meta", tone: "green" }}
            spark={[30, 34, 32, 40, 44, 52, 58]}
            sparkColor="#1A56DB"
          />
          <KpiCard
            icon={<Users className="h-4 w-4" stroke="#0D9488" />}
            iconBg="#CCFBF1"
            label="Clientes atendidos"
            value="10"
            meta="Meta: 8"
            badge={{ text: "↑ +25% vs meta", tone: "green" }}
            spark={[2, 4, 5, 4, 6, 8, 10]}
            sparkColor="#16A34A"
          />
          <KpiCard
            icon={<Star className="h-4 w-4" stroke="#D97706" />}
            iconBg="#FEF3C7"
            label="NPS (Mensal)"
            value="100"
            meta="19 respostas"
            badge={{ text: "Excelente", tone: "blue" }}
            spark={[60, 70, 75, 82, 88, 94, 100]}
            sparkColor="#1A56DB"
          />
        </div>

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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <PerfCard
                icon={<Sun className="h-3.5 w-3.5 text-white" />}
                title="Meta do dia"
                meta="R$ 15.000,00"
                realizado="R$ 9.850,45"
                percent={65.7}
                falta="R$ 5.149,55"
              />
              <PerfCard
                icon={<CalendarDays className="h-3.5 w-3.5 text-white" />}
                title="Meta da semana"
                meta="R$ 80.000,00"
                realizado="R$ 48.750,20"
                percent={60.9}
                falta="R$ 31.249,80"
              />
              <PerfCard
                icon={<CalendarRange className="h-3.5 w-3.5 text-white" />}
                title="Meta do mês"
                meta="R$ 300.000,00"
                realizado="R$ 178.900,00"
                percent={59.6}
                falta="R$ 121.100,00"
              />
            </div>
          </div>

          {/* Assistente IA */}
          <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-5">
            <div className="grid grid-cols-[1fr_auto] gap-3 items-start">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-[22px] w-[22px] text-[#1A56DB]" />
                  <span className="text-[15px] font-bold text-[#0D1117]">
                    Assistente Vendy IA
                  </span>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#EBF5FF] text-[#1A56DB]">
                    BETA
                  </span>
                </div>

                <ul className="flex flex-col gap-2">
                  {[
                    "Hoje você vendeu 212% da meta diária. Excelente! 🚀",
                    "Seu ticket médio está 17% acima da média.",
                    "Existem 18 clientes sem comprar há mais de 45 dias.",
                  ].map((t, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="h-[7px] w-[7px] rounded-full bg-[#1A56DB] mt-[7px] shrink-0" />
                      <span className="text-[12.5px] text-[#374151] leading-snug">{t}</span>
                    </li>
                  ))}
                </ul>

                <div className="rounded-[9px] bg-[#F0F7FF] px-3 py-2.5">
                  <div className="text-[12.5px] text-[#374151]">
                    Uma campanha de recuperação pode gerar
                  </div>
                  <div className="text-[12.5px] font-bold text-[#1A56DB]">
                    até R$ 2.800,00 em vendas.
                  </div>
                </div>

                <button className="flex items-center justify-center gap-2 bg-[#1A56DB] hover:bg-[#0C3BAA] text-white font-bold text-[13px] rounded-[10px] px-4 py-3 transition-colors">
                  Ver sugestões da IA
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <VendyRobot size={220} />
            </div>
          </div>
        </div>

        {/* Gráfico + Ações + Inativos */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_220px_220px] gap-3">
          {/* Evolução de vendas */}
          <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-[18px]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-bold uppercase tracking-wider text-[#6B7280]">
                Evolução de vendas
              </span>
              <button className="flex items-center gap-1 bg-[#F9FAFB] border border-[#E5E7EB] rounded-[7px] px-2.5 py-1 text-[11px] font-semibold text-[#374151]">
                Últimos 7 dias
                <ChevronDown className="h-3 w-3" />
              </button>
            </div>
            <SalesChart />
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
              <a className="text-[12px] font-bold text-[#1A56DB] hover:underline" href="#">
                Ver relatório completo →
              </a>
            </div>
          </div>

          <ActionsList />
          <InactiveClients />
        </div>

        {/* Banner indicação */}
        <div className="rounded-[14px] border border-[#E5E7EB] bg-white px-5 py-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-[10px] bg-[#EFF6FF] flex items-center justify-center">
            <Gift className="h-5 w-5 text-[#1A56DB]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13.5px] font-bold text-[#1A56DB]">
              Indique o Vendy360 e ganhe 1 mês grátis
            </div>
            <div className="text-[12px] text-[#6B7280]">
              Para cada amigo que assinar, você ganha 1 mês de Premium.
            </div>
          </div>
          <button className="flex items-center gap-2 bg-[#1A56DB] hover:bg-[#0C3BAA] text-white text-[13px] font-bold rounded-[9px] px-5 py-2.5 transition-colors">
            Indicar agora
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
