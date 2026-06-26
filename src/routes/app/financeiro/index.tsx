/**
 * VENDY360-DOC — Financeiro — Visão Geral
 * Arquivo: src/routes/app/financeiro/index.tsx
 *
 * Dashboard financeiro: receitas, despesas, saldo e fluxo de caixa.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, TrendingUp, TrendingDown, Package, Users } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export const Route = createFileRoute("/app/financeiro/")({
  component: FinanceiroDashboard,
});

const data = [
  { name: "Jan", receita: 4000, despesa: 2400 },
  { name: "Fev", receita: 3000, despesa: 1398 },
  { name: "Mar", receita: 2000, despesa: 9800 },
  { name: "Abr", receita: 2780, despesa: 3908 },
  { name: "Mai", receita: 1890, despesa: 4800 },
];

function FinanceiroDashboard() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Financeiro</h1>
          <p className="text-slate-500 font-bold text-sm">Resumo mensal de resultados</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Receita", value: "R$ 45.231", icon: <DollarSign className="w-5 h-5" />, color: "text-emerald-600" },
          { label: "Despesas", value: "R$ 12.450", icon: <TrendingDown className="w-5 h-5" />, color: "text-red-600" },
          { label: "Lucro", value: "R$ 32.781", icon: <TrendingUp className="w-5 h-5" />, color: "text-blue-600" },
          { label: "Margem", value: "72.4%", icon: <Package className="w-5 h-5" />, color: "text-purple-600" },
        ].map((m, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{m.label}</span>
                <div className={m.color}>{m.icon}</div>
              </div>
              <div className="text-2xl font-black text-slate-900">{m.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-sm bg-white">
        <CardHeader>
          <CardTitle className="text-sm font-black uppercase tracking-widest">Fluxo de Caixa (6 meses)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="receita" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="despesa" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}