import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { 
  TrendingUp, 
  Users, 
  ShoppingBag, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight,
  AlertCircle,
  MessageSquare,
  Star,
  Sparkles,
  ArrowRight,
  Bot
} from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { LuBotAssistant } from "@/components/dashboard/LuBotAssistant";
import { supabase } from "@/integrations/supabase/client";
import { ONBOARDING_STEP_KEYS, onboardingSkippedStepsKey, type OnboardingStepKey } from "@/lib/onboarding-progress";

export const Route = createFileRoute("/app/")({
  component: Dashboard,
  head: () => ({
    meta: [{ title: "Dashboard — Vendy360" }],
  }),
});


const COLORS = ["#1A56DB", "#0EA5E9", "#6366F1", "#A855F7"];
const DIAS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];


function Dashboard() {
  const [onboarding, setOnboarding] = useState({ loading: true, done: true, completed: 6 });
  const [revenueData, setRevenueData] = useState<{ name: string; value: number }[]>(
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      return { name: DIAS[d.getDay()], value: 0 };
    })
  );
  const [topProducts, setTopProducts] = useState<{ name: string; sales: number }[]>([]);
  const [paymentData, setPaymentData] = useState<{ name: string; value: number }[]>([]);

  useEffect(() => {
    (async () => {
      const sessionResult = await supabase.auth.getSession();
      const session = sessionResult?.data?.session ?? null;
      if (!session) return setOnboarding((current) => ({ ...current, loading: false }));
      const { data: member } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (!member?.tenant_id) return setOnboarding((current) => ({ ...current, loading: false }));
      const [{ data: tenant }, { data: steps }] = await Promise.all([
        supabase.from("tenants").select("onboarding_completed_at").eq("id", member.tenant_id).maybeSingle(),
        supabase.from("onboarding_steps").select("step").eq("tenant_id", member.tenant_id),
      ]);
      const completed = (steps ?? [])
        .map((s: any) => s.step as OnboardingStepKey)
        .filter((step: OnboardingStepKey) => ONBOARDING_STEP_KEYS.includes(step));
      const skipped = JSON.parse(window.localStorage.getItem(onboardingSkippedStepsKey(member.tenant_id)) || "[]")
        .filter((step: OnboardingStepKey) => ONBOARDING_STEP_KEYS.includes(step));
      const totalProgress = new Set([...completed, ...skipped]).size;
      setOnboarding({
        loading: false,
        done: Boolean(tenant?.onboarding_completed_at) || totalProgress >= ONBOARDING_STEP_KEYS.length,
        completed: completed.length,
      });
    })();
  }, []);

  useEffect(() => {
    (async () => {
      const sessionResult = await supabase.auth.getSession();
      const session = sessionResult?.data?.session ?? null;
      if (!session) return;
      const { data: member } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", session.user.id)
        .maybeSingle();
      const tid = member?.tenant_id;
      if (!tid) return;

      const sinceIso = new Date(Date.now() - 7 * 86400000).toISOString();

      // Faturamento últimos 7 dias
      const { data: vendasSemana } = await supabase
        .from('vendas')
        .select('total, created_at')
        .eq('tenant_id', tid)
        .eq('status', 'finalizada')
        .gte('created_at', sinceIso);

      const rev = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i));
        const dayStr = d.toISOString().split('T')[0];
        const total = (vendasSemana ?? [])
          .filter((v: any) => (v.created_at ?? '').startsWith(dayStr))
          .reduce((acc: number, v: any) => acc + (v.total ?? 0), 0);
        return { name: DIAS[d.getDay()], value: total / 100 };
      });
      setRevenueData(rev);

      // Top produtos (últimos 30 dias)
      const since30 = new Date(Date.now() - 30 * 86400000).toISOString();
      const { data: itens } = await supabase
        .from('itens_venda')
        .select('quantidade, produtos:produto_id(nome), vendas!inner(created_at, status, tenant_id)')
        .eq('vendas.tenant_id', tid)
        .eq('vendas.status', 'finalizada')
        .gte('vendas.created_at', since30);

      const agg: Record<string, number> = {};
      (itens ?? []).forEach((it: any) => {
        const nome = it.produtos?.nome ?? 'Produto';
        agg[nome] = (agg[nome] ?? 0) + (it.quantidade ?? 0);
      });
      const top = Object.entries(agg)
        .map(([name, sales]) => ({ name, sales }))
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 5);
      setTopProducts(top);

      // Formas de pagamento (últimos 30 dias)
      const { data: pags } = await supabase
        .from('pagamentos_venda')
        .select('forma_pagamento, valor, vendas!inner(created_at, status, tenant_id)')
        .eq('vendas.tenant_id', tid)
        .eq('vendas.status', 'finalizada')
        .gte('vendas.created_at', since30);

      const pagAgg: Record<string, number> = {};
      (pags ?? []).forEach((p: any) => {
        const k = (p.forma_pagamento ?? 'outros') as string;
        pagAgg[k] = (pagAgg[k] ?? 0) + (p.valor ?? 0);
      });
      const totalPag = Object.values(pagAgg).reduce((a, b) => a + b, 0);
      const labelMap: Record<string, string> = {
        pix: 'PIX', dinheiro: 'Dinheiro', credito: 'Cartão',
        debito: 'Cartão', cartao: 'Cartão', crediario: 'Crediário',
        credito_carteira: 'Crédito Loja',
      };
      const merged: Record<string, number> = {};
      Object.entries(pagAgg).forEach(([k, v]) => {
        const label = labelMap[k] ?? k;
        merged[label] = (merged[label] ?? 0) + v;
      });
      setPaymentData(
        Object.entries(merged).map(([name, value]) => ({
          name,
          value: totalPag > 0 ? Math.round((value / totalPag) * 100) : 0,
        }))
      );
    })();
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Bem-vindo de volta, Admin. Aqui está o resumo da sua loja hoje.</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="px-4 py-2 font-bold border-slate-200 dark:border-slate-800">
            Loja Principal
          </Badge>
          <Button variant="outline" className="font-bold">Consolidado</Button>
        </div>
      </div>

      {!onboarding.loading && !onboarding.done && (
        <Card className="border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="flex flex-col gap-4 py-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 text-amber-600" />
              <div>
                <div className="font-black text-amber-950">Onboarding incompleto</div>
                <p className="text-sm font-semibold text-amber-800">{onboarding.completed} de 6 etapas concluídas. Continue para liberar a configuração completa da loja.</p>
              </div>
            </div>
            <Button asChild className="bg-amber-600 text-white hover:bg-amber-700">
              <Link to="/onboarding">Continuar onboarding <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-none shadow-md bg-white dark:bg-slate-900/50 hover:shadow-lg transition-all duration-300 group">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Faturamento Hoje</CardTitle>
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg group-hover:scale-110 transition-transform">
              <DollarSign className="w-4 h-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900 dark:text-white">R$ 4.250,00</div>
            <p className="text-xs font-bold text-green-500 mt-2 flex items-center gap-1">
              <div className="w-4 h-4 rounded-full bg-green-100 flex items-center justify-center">
                <ArrowUpRight className="w-2.5 h-2.5" />
              </div>
              <span>+12%</span>
              <span className="text-slate-400 font-medium ml-1">vs ontem</span>
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white dark:bg-slate-900/50 hover:shadow-lg transition-all duration-300 group">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Ticket Médio</CardTitle>
            <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg group-hover:scale-110 transition-transform">
              <TrendingUp className="w-4 h-4 text-purple-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900 dark:text-white">R$ 185,40</div>
            <p className="text-xs font-bold text-green-500 mt-2 flex items-center gap-1">
              <div className="w-4 h-4 rounded-full bg-green-100 flex items-center justify-center">
                <ArrowUpRight className="w-2.5 h-2.5" />
              </div>
              <span>+5%</span>
              <span className="text-slate-400 font-medium ml-1">vs média</span>
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white dark:bg-slate-900/50 hover:shadow-lg transition-all duration-300 group">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Conversão</CardTitle>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4 text-emerald-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900 dark:text-white">24%</div>
            <p className="text-xs font-bold text-slate-400 mt-2 flex items-center gap-1">
              <span className="font-black text-emerald-500">48</span>
              <span>atendimentos realizados hoje</span>
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white dark:bg-slate-900/50 hover:shadow-lg transition-all duration-300 group">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Meta Diária</CardTitle>
            <div className="p-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg group-hover:scale-110 transition-transform">
              <Star className="w-4 h-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900 dark:text-white">82%</div>
            <Progress value={82} className="h-1.5 mt-3 bg-slate-100 dark:bg-slate-800" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Charts */}
        <div className="lg:col-span-2 space-y-8">
          <Card className="border-none shadow-sm dark:bg-slate-900/50 overflow-hidden">
            <CardHeader>
              <CardTitle className="text-lg font-black">Faturamento 7 Dias</CardTitle>
              <CardDescription>Acompanhamento de vendas na última semana</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fontWeight: 600}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fontWeight: 600}} />
                  <Tooltip 
                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}}
                    itemStyle={{fontWeight: 700}}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="value" 
                    stroke="#1A56DB" 
                    strokeWidth={4} 
                    dot={{r: 6, fill: "#1A56DB", strokeWidth: 0}} 
                    activeDot={{r: 8}}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="border-none shadow-sm dark:bg-slate-900/50">
              <CardHeader>
                <CardTitle className="text-lg font-black">Top 5 Produtos</CardTitle>
              </CardHeader>
              <CardContent className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProducts} layout="vertical">
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fontSize: 11, fontWeight: 700}} width={100} />
                    <Bar dataKey="sales" fill="#1A56DB" radius={[0, 4, 4, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm dark:bg-slate-900/50">
              <CardHeader>
                <CardTitle className="text-lg font-black">Meios de Pagamento</CardTitle>
              </CardHeader>
              <CardContent className="h-[250px] flex items-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {paymentData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {paymentData.map((p, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[i]}} />
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{p.name}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Sidebar Dashboard */}
        <div className="space-y-8">
          <Card className="border-none shadow-sm bg-blue-600 text-white">
            <CardHeader>
              <CardTitle className="text-lg font-black flex items-center gap-2">
                <Progress value={65} className="h-2 bg-blue-400" />
                Meta do Mês
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">R$ 84.500 / R$ 130k</div>
              <p className="text-sm font-bold opacity-80 mt-2">Você está a 65% do seu objetivo mensal.</p>
              <div className="mt-6 p-4 bg-white/10 rounded-xl">
                <div className="text-xs font-bold uppercase tracking-widest opacity-60">Projeção Final</div>
                <div className="text-xl font-black">R$ 142.300,00</div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm dark:bg-slate-900/50">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-black flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-500" />
                Alertas Ativos
              </CardTitle>
              <Badge variant="destructive" className="font-bold">4</Badge>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px] pr-4">
                <div className="space-y-4">
                  {[
                    { t: "Estoque em Ruptura", d: "12 produtos sem estoque agora", p: "Alta" },
                    { t: "Contas Vencidas", d: "3 boletos aguardando pagamento", p: "Média" },
                    { t: "Clientes Inativos", d: "45 clientes não compram há 60 dias", p: "Baixa" },
                    { t: "Ponto Pendente", d: "2 funcionários sem registro de saída", p: "Média" },
                  ].map((alert, i) => (
                    <div key={i} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-slate-900 dark:text-white">{alert.t}</span>
                        <span className={cn(
                          "text-[10px] font-black uppercase px-2 py-0.5 rounded-full",
                          alert.p === 'Alta' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
                        )}>{alert.p}</span>
                      </div>
                      <p className="text-xs font-medium text-slate-500">{alert.d}</p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          <LuBotAssistant />

        </div>
      </div>
    </div>
  );
}
