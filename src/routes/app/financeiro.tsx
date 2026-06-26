/**
 * VENDY360-DOC — Layout do módulo Financeiro
 * Arquivo: src/routes/app/financeiro.tsx
 *
 * Layout pai (Outlet) das subrotas financeiras.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Outlet, useMatches } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  DollarSign, 
  CreditCard, 
  FileText, 
  PieChart, 
  TrendingUp, 
  AlertCircle,
  Plus
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/financeiro")({
  component: FinanceiroLayout,
});

function FinanceiroLayout() {
  const matches = useMatches();
  const isChild = matches.some((m) => m.routeId !== "/app/financeiro" && m.routeId.startsWith("/app/financeiro/"));
  if (isChild) return <Outlet />;
  return <Financeiro />;
}

function Financeiro() {
  const { tenantId } = useTenant();

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Financeiro</h1>
          <p className="text-slate-500 font-bold">Gestão completa e DRE Gerencial</p>
        </div>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-6">
        <TabsList className="bg-white p-1 rounded-2xl shadow-sm">
          <TabsTrigger value="dashboard" className="font-semibold">Dashboard</TabsTrigger>
          <TabsTrigger value="crediario" className="font-semibold">Crediário & Boletos</TabsTrigger>
          <TabsTrigger value="dre" className="font-semibold">DRE & Fluxo</TabsTrigger>
          <TabsTrigger value="metas" className="font-semibold">Metas</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard label="Receita (Mês)" value="R$ 48.200" icon={<DollarSign className="w-4 h-4" />} color="text-emerald-600" />
            <StatCard label="Despesas (Mês)" value="R$ 18.450" icon={<DollarSign className="w-4 h-4" />} color="text-red-600" />
            <StatCard label="Saldo" value="R$ 29.750" icon={<CreditCard className="w-4 h-4" />} color="text-blue-600" />
            <StatCard label="Margem" value="61.7%" icon={<PieChart className="w-4 h-4" />} color="text-purple-600" />
          </div>
          <Card className="border-none shadow-sm rounded-[32px]">
            <CardHeader><CardTitle className="font-semibold">Fluxo de Caixa (Últimos 30 dias)</CardTitle></CardHeader>
            <CardContent className="h-64 flex items-center justify-center text-slate-400 font-bold">
              [Gráfico de Fluxo de Caixa]
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="crediario" className="space-y-6">
           <Card className="border-none shadow-sm rounded-[32px] p-8">
             <h2 className="font-semibold text-xl mb-6">Gestão de Crediário</h2>
             <p className="text-slate-500 font-bold">Visualização de parcelas, inadimplência e renegociações.</p>
           </Card>
        </TabsContent>

        <TabsContent value="dre" className="space-y-6">
           <Card className="border-none shadow-sm rounded-[32px] p-8">
             <h2 className="font-semibold text-xl mb-6">Demonstrativo de Resultado (DRE)</h2>
             <div className="space-y-4">
                 <div className="flex justify-between p-4 bg-slate-50 rounded-xl font-bold"><span>Receita Bruta</span><span>R$ 48.200</span></div>
                 <div className="flex justify-between p-4 bg-slate-50 rounded-xl font-bold text-red-600"><span>Despesas</span><span>- R$ 18.450</span></div>
                 <div className="flex justify-between p-6 bg-emerald-600 text-white rounded-xl font-bold text-lg"><span>Lucro Líquido</span><span>R$ 29.750</span></div>
             </div>
           </Card>
        </TabsContent>
        
        <TabsContent value="metas" className="space-y-6">
          <Card className="border-none shadow-sm rounded-[32px] p-8">
             <h2 className="font-semibold text-xl mb-6">Metas de Vendas</h2>
             <p className="text-slate-500 font-bold">Acompanhamento diário das metas de loja e equipe.</p>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatCard({ label, value, icon, color }: { label: string, value: string, icon: any, color: string }) {
  return (
    <Card className="border-none shadow-sm">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-2 text-slate-400">{icon}</div>
        <div className="text-xs font-semibold uppercase text-slate-400 tracking-wider">{label}</div>
        <div className={cn("text-2xl font-bold", color)}>{value}</div>
      </CardContent>
    </Card>
  );
}
