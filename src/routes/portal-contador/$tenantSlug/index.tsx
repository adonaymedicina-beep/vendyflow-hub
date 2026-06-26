/**
 * VENDY360-DOC — Portal Contador — Início
 * Arquivo: src/routes/portal-contador/$tenantSlug/index.tsx
 *
 * Dashboard do contador com documentos do tenant.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  ArrowUpRight, 
  ArrowDownRight,
  PieChart as PieChartIcon
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie
} from "recharts";

export const Route = createFileRoute("/portal-contador/$tenantSlug/")({
  component: DashboardContador,
});

const revenueData = [
  { month: "Jan", revenue: 45000, taxes: 2800 },
  { month: "Fev", revenue: 52000, taxes: 3200 },
  { month: "Mar", revenue: 48000, taxes: 3000 },
  { month: "Abr", revenue: 61000, taxes: 3800 },
  { month: "Mai", revenue: 55000, taxes: 3400 },
  { month: "Jun", revenue: 67000, taxes: 4100 },
];

const categoryData = [
  { name: "Eletrônicos", value: 40, color: "#0f172a" },
  { name: "Acessórios", value: 30, color: "#3b82f6" },
  { name: "Serviços", value: 20, color: "#10b981" },
  { name: "Outros", value: 10, color: "#f59e0b" },
];

function DashboardContador() {
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Dashboard Fiscal</h1>
        <p className="text-slate-500 font-bold">Resumo consolidado para fins contábeis</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-sm bg-white rounded-3xl p-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400">Faturamento Mensal</CardTitle>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">R$ 67.430,00</div>
            <div className="flex items-center gap-1 mt-1">
              <span className="text-[10px] font-black text-emerald-500 flex items-center">
                <ArrowUpRight className="w-3 h-3" /> +12.5%
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">vs mês anterior</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white rounded-3xl p-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400">Impostos Estimados</CardTitle>
            <BarChart3 className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">R$ 4.120,50</div>
            <div className="flex items-center gap-1 mt-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Alíquota média 6.1%</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white rounded-3xl p-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400">Colaboradores Ativos</CardTitle>
            <Users className="w-4 h-4 text-slate-900" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">12</div>
            <div className="flex items-center gap-1 mt-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-emerald-500">Sem pendências de ponto</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
          <CardHeader className="p-8 border-b border-slate-50">
            <CardTitle className="text-lg font-black">Histórico de Faturamento</CardTitle>
          </CardHeader>
          <CardContent className="p-8 h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                <Tooltip cursor={{fill: '#f8fafc'}} />
                <Bar dataKey="revenue" fill="#0f172a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="taxes" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
          <CardHeader className="p-8 border-b border-slate-50">
            <CardTitle className="text-lg font-black">Faturamento por Categoria</CardTitle>
          </CardHeader>
          <CardContent className="p-8 h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-4 space-y-2">
              {categoryData.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs font-bold text-slate-600">{item.name}</span>
                  </div>
                  <span className="text-xs font-black text-slate-900">{item.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
