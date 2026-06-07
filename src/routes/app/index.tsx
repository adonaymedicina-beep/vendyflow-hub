import { createFileRoute } from "@tanstack/react-router";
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

export const Route = createFileRoute("/app/")({
  component: Dashboard,
});


const revenueData = [
  { name: "Seg", value: 4500 },
  { name: "Ter", value: 5200 },
  { name: "Qua", value: 4800 },
  { name: "Qui", value: 6100 },
  { name: "Sex", value: 5900 },
  { name: "Sáb", value: 8500 },
  { name: "Dom", value: 3200 },
];

const topProducts = [
  { name: "Vestido Floral", sales: 124 },
  { name: "Jeans Slim", sales: 89 },
  { name: "T-shirt Básica", sales: 76 },
  { name: "Bolsa Couro", sales: 45 },
  { name: "Sandália Verão", sales: 38 },
];

const paymentData = [
  { name: "PIX", value: 45 },
  { name: "Cartão", value: 35 },
  { name: "Dinheiro", value: 15 },
  { name: "Crediário", value: 5 },
];

const COLORS = ["#1A56DB", "#0EA5E9", "#6366F1", "#A855F7"];

function Dashboard() {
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

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-none shadow-sm dark:bg-slate-900/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Faturamento Hoje</CardTitle>
            <DollarSign className="w-4 h-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">R$ 4.250,00</div>
            <p className="text-xs font-bold text-green-500 mt-1 flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3" /> +12% vs ontem
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm dark:bg-slate-900/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Ticket Médio</CardTitle>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">R$ 185,40</div>
            <p className="text-xs font-bold text-green-500 mt-1 flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3" /> +5% vs média
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm dark:bg-slate-900/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Clientes Atendidos</CardTitle>
            <Users className="w-4 h-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">48</div>
            <p className="text-xs font-bold text-slate-400 mt-1">12 atendimentos ativos agora</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm dark:bg-slate-900/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">NPS Score</CardTitle>
            <Star className="w-4 h-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">82</div>
            <p className="text-xs font-bold text-blue-500 mt-1 uppercase tracking-widest">Zona de Excelência</p>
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

          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <MessageSquare className="w-24 h-24" />
            </div>
            <CardHeader>
              <CardTitle className="text-lg font-black flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-400" />
                Lu-Bot Gerencial
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-white/10 p-3 rounded-lg text-sm font-medium">
                "Olá! Qual a sua dúvida sobre o desempenho da loja hoje?"
              </div>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Pergunte à IA..." 
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 text-xs font-bold outline-none focus:border-blue-400"
                />
                <Button size="icon" className="bg-blue-600 hover:bg-blue-700">
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
