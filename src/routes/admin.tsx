import { createFileRoute } from "@tanstack/react-router";
import { 
  BarChart3, 
  Users, 
  Building2, 
  DollarSign, 
  Settings, 
  ShieldCheck, 
  Search, 
  Filter, 
  MoreVertical,
  ArrowUpRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Lock,
  PauseCircle,
  PlayCircle,
  Clock,
  Database,
  Smartphone,
  Mail,
  MoreHorizontal
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from "recharts";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  component: AdminPlatform,
});

const mrrData = [
  { name: "Starter", value: 12450 },
  { name: "Pro", value: 38900 },
  { name: "Enterprise", value: 24500 },
];

const mockTenants = [
  { id: 1, nome: "Boutique Elegance", plano: "profissional", status: "ativo", mrr: 24990, trial: "N/A", ult_login: "Há 12 min" },
  { id: 2, nome: "Calçados Estilo", plano: "starter", status: "trial", mrr: 0, trial: "Expira em 3d", ult_login: "Ontem" },
  { id: 3, nome: "Outlet Modas", plano: "empresarial", status: "ativo", mrr: 39990, trial: "N/A", ult_login: "Há 2h" },
  { id: 4, nome: "Fashion Kids", plano: "profissional", status: "suspended", mrr: 0, trial: "Expirado", ult_login: "Há 5 dias" },
];

function AdminPlatform() {
  return (
    <div className="min-h-screen bg-slate-50 p-8 space-y-8 animate-in fade-in duration-500">
      {/* Platform Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Platform Admin</h1>
            <p className="text-slate-500 font-bold text-sm">Controle global da plataforma Vendy360</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200 bg-white">
             Configurações Globais
          </Button>
          <Button className="bg-slate-900 hover:bg-slate-800 text-white font-black gap-2 h-12 rounded-xl shadow-lg">
            Broadcast WPP
          </Button>
        </div>
      </div>

      {/* Admin Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "MRR Total", value: "R$ 75.840", sub: "+12% vs mês ant.", color: "text-blue-600", icon: <DollarSign className="w-4 h-4" /> },
          { label: "Tenants Ativos", value: "48 / 60", sub: "Slots ocupados", color: "text-emerald-600", icon: <Building2 className="w-4 h-4" /> },
          { label: "Trial em Aberto", value: "112", sub: "Potencial: R$ 16k", color: "text-amber-600", icon: <Clock className="w-4 h-4" /> },
          { label: "Churn Rate", value: "2.4%", sub: "Rolling 30 dias", color: "text-red-600", icon: <TrendingUp className="w-4 h-4" /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white rounded-[24px]">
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
        {/* Tenants Management */}
        <div className="lg:col-span-2 space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
                 <div>
                    <CardTitle className="text-lg font-black">Gestão de Tenants</CardTitle>
                    <CardDescription className="font-bold">Todos os lojistas cadastrados</CardDescription>
                 </div>
                 <div className="flex gap-4">
                    <div className="relative w-64">
                       <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                       <Input placeholder="Buscar loja..." className="pl-9 h-11 bg-slate-50 border-none font-bold rounded-xl" />
                    </div>
                    <Button variant="outline" size="icon" className="h-11 w-11 rounded-xl border-slate-100">
                       <Filter className="w-4 h-4 text-slate-400" />
                    </Button>
                 </div>
              </CardHeader>
              <CardContent className="p-0">
                 <ScrollArea className="h-[600px]">
                    <div className="divide-y divide-slate-50">
                       {mockTenants.map((t) => (
                         <div key={t.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer group">
                            <div className="flex items-center gap-4">
                               <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black">
                                  {t.nome[0]}
                               </div>
                               <div>
                                  <h4 className="font-black text-slate-900">{t.nome}</h4>
                                  <div className="flex items-center gap-2 mt-1">
                                     <Badge variant="outline" className="font-black text-[8px] uppercase border-slate-200">
                                        {t.plano}
                                     </Badge>
                                     <span className="text-[10px] font-bold text-slate-300 uppercase">Login: {t.ult_login}</span>
                                  </div>
                               </div>
                            </div>
                            <div className="flex items-center gap-12">
                               <div className="text-right">
                                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1">MRR Atual</p>
                                  <p className="text-sm font-black text-slate-900">R$ {(t.mrr / 100).toFixed(2)}</p>
                               </div>
                               <div className="text-right w-24">
                                  <Badge className={cn(
                                    "font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none w-full justify-center",
                                    t.status === 'ativo' ? 'bg-emerald-100 text-emerald-600' :
                                    t.status === 'trial' ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'
                                  )}>
                                     {t.status}
                                  </Badge>
                                  <p className="text-[8px] font-black text-slate-400 uppercase mt-1 text-center">{t.trial}</p>
                               </div>
                               <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300">
                                 <MoreHorizontal className="w-4 h-4" />
                               </Button>
                            </div>
                         </div>
                       ))}
                    </div>
                 </ScrollArea>
              </CardContent>
           </Card>
        </div>

        {/* Sidebar Platform */}
        <div className="space-y-8">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-6">
                 <CardTitle className="text-lg font-black">Distribuição de Receita</CardTitle>
              </CardHeader>
              <CardContent className="h-[250px] p-6">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mrrData}>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                       <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                       <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                       <Tooltip cursor={{fill: '#f8fafc'}} />
                       <Bar dataKey="value" fill="#0f172a" radius={[4, 4, 0, 0]} />
                    </BarChart>
                 </ResponsiveContainer>
              </CardContent>
           </Card>

           <Card className="border-none shadow-sm bg-blue-600 text-white rounded-[32px] p-8 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <AlertCircle className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10">Alertas do Sistema</h3>
              <div className="space-y-4 relative z-10">
                 {[
                   { t: "Database Latency", v: "142ms", status: "degraded" },
                   { t: "Z-API Admin", v: "Connected", status: "ok" },
                   { t: "Abacatepay Webhook", v: "Healthy", status: "ok" },
                 ].map((h, i) => (
                   <div key={i} className="flex justify-between items-center p-3 bg-white/10 rounded-xl border border-white/10">
                      <span className="text-xs font-bold">{h.t}</span>
                      <Badge className={cn(
                        "text-[8px] font-black border-none uppercase",
                        h.status === 'degraded' ? "bg-amber-500" : "bg-emerald-500"
                      )}>{h.v}</Badge>
                   </div>
                 ))}
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-white rounded-[32px] p-8 border border-slate-50">
              <h3 className="text-lg font-black mb-6">Próximos da Waitlist</h3>
              <div className="space-y-4">
                 {[
                   { n: "Boutique Chic", s: "Moda Feminina", t: "Há 2h" },
                   { n: "Outlet Kids", s: "Infantil", t: "Há 4h" },
                 ].map((w, i) => (
                   <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div>
                         <p className="text-sm font-black text-slate-900">{w.n}</p>
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{w.s}</p>
                      </div>
                      <Button variant="ghost" size="sm" className="font-black text-[10px] uppercase text-blue-600">Notificar</Button>
                   </div>
                 ))}
                 <Button variant="outline" className="w-full h-11 rounded-xl font-black text-xs uppercase tracking-widest border-slate-100">Ver Todos (124)</Button>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}
