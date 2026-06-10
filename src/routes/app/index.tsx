import { createFileRoute } from "@tanstack/react-router";
import {
  DollarSign,
  Tag,
  Users,
  Star,
  Calendar,
  Bell,
  ChevronDown,
  Gift,
  ArrowRight,
  Sparkles,
  HelpCircle,
  Sun,
  CalendarDays,
  CalendarRange,
} from "lucide-react";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { PerfCard } from "@/components/dashboard/PerfCard";
import { VendyRobot } from "@/components/dashboard/VendyRobot";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { ActionsList } from "@/components/dashboard/ActionsList";
import { InactiveClients } from "@/components/dashboard/InactiveClients";

export const Route = createFileRoute("/app/")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard — Vendy360" }] }),
});

function Dashboard() {
  return (
    <div
      className="-m-8 bg-[#F9FAFB] min-h-[calc(100vh-0px)]"
      style={{ fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}
    >
      {/* Topbar */}
      <div className="h-[60px] bg-white border-b border-[#E5E7EB] flex items-center justify-between px-5">
        <div>
          <h1 className="text-[20px] font-extrabold text-[#0D1117] leading-tight">
            Bom dia, Adonay 👋
          </h1>
          <p className="text-[12px] text-[#6B7280]">Aqui está o resumo da sua loja hoje.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 border border-[#E5E7EB] rounded-full px-3 py-[5px]">
            <Calendar className="h-3.5 w-3.5 text-[#1A56DB]" />
            <span className="text-[12px] font-semibold text-[#0D1117]">Hoje, 05 de Junho</span>
          </div>
          <button className="relative h-9 w-9 rounded-full border border-[#E5E7EB] flex items-center justify-center hover:bg-[#F9FAFB]">
            <Bell className="h-4 w-4 text-[#374151]" />
            <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-[#1A56DB] text-white text-[9px] font-bold flex items-center justify-center">
              3
            </span>
          </button>
          <div className="flex items-center gap-2 border border-[#E5E7EB] rounded-[22px] pl-1 pr-3 py-1">
            <div className="h-7 w-7 rounded-full bg-[#374151] text-white text-[10px] font-bold flex items-center justify-center">
              AD
            </div>
            <div className="leading-tight">
              <div className="text-[12px] font-bold text-[#0D1117]">Adonay</div>
              <div className="text-[9.5px] text-[#6B7280]">Administrador</div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="p-5 flex flex-col gap-3.5">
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
