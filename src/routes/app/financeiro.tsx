import { createFileRoute } from "@tanstack/react-router";
import { 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Filter, 
  Download, 
  MoreVertical,
  Calendar,
  FileText,
  CreditCard,
  Building2,
  PieChart as PieChartIcon,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie
} from "recharts";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/financeiro")({
  component: Financeiro,
});

const cashflowData = [
  { name: "01/06", in: 4200, out: 1200 },
  { name: "03/06", in: 3800, out: 2500 },
  { name: "05/06", in: 5100, out: 1800 },
  { name: "07/06", in: 4500, out: 3200 },
  { name: "09/06", in: 6200, out: 2100 },
  { name: "11/06", in: 5800, out: 1500 },
  { name: "13/06", in: 7500, out: 2800 },
];

const mockLancamentos = [
  { id: 1, tipo: "receita", desc: "Venda #1024", cat: "Vendas PDV", valor: 18990, status: "pago", data: "Hoje, 14:20" },
  { id: 2, tipo: "despesa", desc: "Aluguel Loja", cat: "Infraestrutura", valor: 350000, status: "agendado", data: "15/06/2026" },
  { id: 3, tipo: "despesa", desc: "Fornecedor Moda Brasil", cat: "Estoque", valor: 85000, status: "vencido", data: "12/06/2026" },
  { id: 4, tipo: "receita", desc: "Venda #1025", cat: "Vendas PDV", valor: 4500, status: "pago", data: "Hoje, 15:30" },
  { id: 5, tipo: "despesa", desc: "Energia Elétrica", cat: "Contas Fixas", valor: 28000, status: "pago", data: "10/06/2026" },
];

function Financeiro() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Financeiro</h1>
            <p className="text-slate-500 font-bold text-sm">Gestão de fluxo de caixa, DRE e contas</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             <Download className="w-4 h-4 mr-2" /> Relatórios
          </Button>
          <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-emerald-100">
            <Plus className="w-5 h-5" /> Novo Lançamento
          </Button>
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Saldo em Caixa", value: "R$ 12.450", sub: "Disponível agora", color: "text-blue-600", icon: <CreditCard className="w-4 h-4" /> },
          { label: "Receitas (Mês)", value: "R$ 48.200", sub: "+15% vs mês ant.", color: "text-emerald-600", icon: <ArrowUpRight className="w-4 h-4" /> },
          { label: "Despesas (Mês)", value: "R$ 18.450", sub: "Gasto fixo: 42%", color: "text-red-600", icon: <ArrowDownRight className="w-4 h-4" /> },
          { label: "Lucro Líquido", value: "R$ 29.750", sub: "Margem: 61.7%", color: "text-purple-600", icon: <TrendingUp className="w-4 h-4" /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{s.label}</span>
                <div className="text-slate-300">{s.icon}</div>
              </div>
              <div className={cn("text-2xl font-black", s.color)}>{s.value}</div>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Charts & Table */}
        <div className="lg:col-span-2 space-y-8">
          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
             <CardHeader className="p-6 border-b border-slate-50">
                <CardTitle className="text-lg font-black">Fluxo de Caixa</CardTitle>
                <CardDescription className="font-bold">Entradas vs Saídas nos últimos 15 dias</CardDescription>
             </CardHeader>
             <CardContent className="p-6 h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={cashflowData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                      <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.05)'}} />
                      <Line type="monotone" dataKey="in" stroke="#10b981" strokeWidth={4} dot={false} />
                      <Line type="monotone" dataKey="out" stroke="#ef4444" strokeWidth={4} dot={false} />
                   </LineChart>
                </ResponsiveContainer>
             </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
            <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-black">Lançamentos Recentes</CardTitle>
              <div className="flex gap-2">
                 <Button variant="outline" size="sm" className="font-black text-[10px] uppercase rounded-xl border-slate-100">Filtrar</Button>
                 <Button variant="ghost" size="sm" className="font-black text-[10px] uppercase text-blue-600">Ver Tudo</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
               <ScrollArea className="h-[400px]">
                  <div className="divide-y divide-slate-50">
                     {mockLancamentos.map((l) => (
                       <div key={l.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                          <div className="flex items-center gap-4">
                             <div className={cn(
                               "w-10 h-10 rounded-xl flex items-center justify-center",
                               l.tipo === 'receita' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                             )}>
                               {l.tipo === 'receita' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownRight className="w-5 h-5" />}
                             </div>
                             <div>
                                <h4 className="font-black text-slate-900">{l.desc}</h4>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{l.cat} · {l.data}</p>
                             </div>
                          </div>
                          <div className="flex items-center gap-6">
                             <div className="text-right">
                                <span className={cn("text-sm font-black", l.tipo === 'receita' ? 'text-emerald-600' : 'text-red-600')}>
                                   {l.tipo === 'receita' ? '+' : '-'} R$ {(l.valor / 100).toFixed(2)}
                                </span>
                                <Badge className={cn(
                                  "block mt-1 font-black text-[8px] uppercase tracking-widest px-2 py-0 border-none",
                                  l.status === 'pago' ? 'bg-emerald-100 text-emerald-600' : 
                                  l.status === 'vencido' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                                )}>
                                  {l.status}
                                </Badge>
                             </div>
                             <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300">
                               <MoreVertical className="w-4 h-4" />
                             </Button>
                          </div>
                       </div>
                     ))}
                  </div>
               </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Financeiro */}
        <div className="space-y-8">
           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <AlertCircle className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10">Contas a Pagar</h3>
              <div className="space-y-4 relative z-10">
                 <div className="p-4 bg-red-500/10 rounded-2xl border border-red-500/20">
                    <div className="flex justify-between items-center mb-1">
                       <span className="text-[10px] font-black uppercase tracking-widest text-red-400">Vencidas</span>
                       <Badge className="bg-red-500 text-[9px] font-black border-none animate-pulse">ATENÇÃO</Badge>
                    </div>
                    <div className="text-2xl font-black">R$ 1.840,00</div>
                    <p className="text-[10px] font-bold text-red-300 mt-1 uppercase tracking-widest">3 boletos pendentes</p>
                 </div>
                 <Button className="w-full bg-white text-[#0D1B3E] hover:bg-slate-100 h-12 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg">
                    Quitar Pendências
                 </Button>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
              <h3 className="text-lg font-black mb-6">Contas a Receber</h3>
              <div className="space-y-4">
                 <div className="flex items-center justify-between p-4 bg-blue-50 rounded-2xl border border-blue-100">
                    <div>
                       <p className="text-[10px] font-black uppercase tracking-widest text-blue-400">Crediário (Geral)</p>
                       <p className="text-xl font-black text-blue-900">R$ 4.250</p>
                    </div>
                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                       <TrendingUp className="w-5 h-5" />
                    </div>
                 </div>
                 <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <div>
                       <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Cartão (Próx. 30d)</p>
                       <p className="text-xl font-black text-emerald-900">R$ 12.890</p>
                    </div>
                    <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                       <CreditCard className="w-5 h-5" />
                    </div>
                 </div>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-slate-50 rounded-[32px] p-6 border border-slate-100">
              <h3 className="text-lg font-black mb-4">DRE Simplificado</h3>
              <div className="space-y-3">
                 <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-widest">
                    <span>Faturamento Bruto</span>
                    <span className="text-slate-900">R$ 48.200</span>
                 </div>
                 <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-widest">
                    <span>Custo Mercadoria (CMV)</span>
                    <span className="text-red-500">- R$ 12.400</span>
                 </div>
                 <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-widest">
                    <span>Impostos e Taxas</span>
                    <span className="text-red-500">- R$ 3.200</span>
                 </div>
                 <Separator className="bg-slate-200" />
                 <div className="flex justify-between text-sm font-black text-slate-900 uppercase tracking-widest">
                    <span>EBITDA</span>
                    <span className="text-emerald-600">R$ 32.600</span>
                 </div>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}
