/**
 * VENDY360-DOC — Portal do Contador
 * Arquivo: src/routes/app/portal-contador.tsx
 *
 * Painel de acesso e relatórios entregues ao contador externo.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { 
  Building2, 
  BarChart3, 
  FileText, 
  Download, 
  Search, 
  Calendar, 
  AlertCircle,
  TrendingUp,
  DollarSign,
  Briefcase,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  PieChart as PieChartIcon,
  Archive,
  ArrowRight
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

export const Route = createFileRoute("/app/portal-contador")({
  component: PortalContador,
});

const fiscalData = [
  { name: "Jan", sales: 125000, taxes: 7500 },
  { name: "Fev", sales: 110000, taxes: 6600 },
  { name: "Mar", sales: 145000, taxes: 8700 },
  { name: "Abr", sales: 132000, taxes: 7920 },
  { name: "Mai", sales: 158000, taxes: 9480 },
  { name: "Jun", sales: 142000, taxes: 8520 },
];

function PortalContador() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Portal do Contador</h1>
            <p className="text-slate-500 font-bold text-sm">Acesso restrito para auditoria, impostos e fiscal</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             <Archive className="w-4 h-4 mr-2" /> Exportar XML (NFe)
          </Button>
          <Button className="bg-slate-900 hover:bg-slate-800 text-white font-black gap-2 h-12 rounded-xl shadow-lg">
            Download Relatório Anual
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
           {/* Fiscal Dashboard */}
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50">
                 <CardTitle className="text-lg font-black flex items-center gap-2">
                   <BarChart3 className="w-5 h-5 text-blue-600" /> Desempenho Fiscal (2026)
                 </CardTitle>
                 <CardDescription className="font-bold">Faturamento bruto vs Impostos calculados</CardDescription>
              </CardHeader>
              <CardContent className="p-8 h-[350px]">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={fiscalData}>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                       <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                       <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                       <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.05)'}} />
                       <Bar dataKey="sales" fill="#0f172a" radius={[4, 4, 0, 0]} />
                       <Bar dataKey="taxes" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                 </ResponsiveContainer>
              </CardContent>
           </Card>

           {/* Documents Section */}
           <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
              <h3 className="text-lg font-black mb-8 flex items-center gap-2">
                 <FileText className="w-5 h-5 text-blue-600" /> Documentos do Mês
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {[
                   { t: "Notas Fiscais (XML)", d: "142 arquivos · 12MB", icon: <FileText className="w-5 h-5" /> },
                   { t: "Extratos Bancários", d: "4 arquivos (PDF) · 2MB", icon: <DollarSign className="w-5 h-5" /> },
                   { t: "Gia / Sped Parcial", d: "Arquivo gerado hoje", icon: <Archive className="w-5 h-5" /> },
                   { t: "Comprovantes Despesa", d: "85 digitalizações", icon: <Briefcase className="w-5 h-5" /> },
                 ].map((doc, i) => (
                   <div key={i} className="p-5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between hover:border-blue-200 transition-all cursor-pointer group">
                      <div className="flex items-center gap-4">
                         <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 group-hover:text-blue-600 shadow-sm transition-colors">
                            {doc.icon}
                         </div>
                         <div>
                            <p className="text-sm font-black text-slate-900">{doc.t}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{doc.d}</p>
                         </div>
                      </div>
                      <Download className="w-4 h-4 text-slate-300 group-hover:text-blue-600" />
                   </div>
                 ))}
              </div>
           </Card>
        </div>

        <div className="space-y-8">
           {/* Fiscal Alerts */}
           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <AlertCircle className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-400" /> Vencimentos Fiscais
              </h3>
              <div className="space-y-4 relative z-10">
                 {[
                   { t: "DAS Simples Nacional", d: "Vence em 20/06", v: "R$ 8.520", status: "pendente" },
                   { t: "FGTS Mensal", d: "Vence em 07/07", v: "R$ 3.240", status: "em dia" },
                   { t: "Alvará Sanitário", d: "Expira em 15 dias", v: "--", status: "crítico" },
                 ].map((tax, i) => (
                   <div key={i} className="p-4 bg-white/5 rounded-2xl border border-white/10">
                      <div className="flex justify-between items-start mb-1">
                         <p className="text-sm font-black">{tax.t}</p>
                         <Badge className={cn(
                           "text-[8px] font-black border-none uppercase",
                           tax.status === 'pendente' ? "bg-amber-500" :
                           tax.status === 'crítico' ? "bg-red-500" : "bg-emerald-500"
                         )}>{tax.status}</Badge>
                      </div>
                      <div className="flex justify-between items-end mt-2">
                         <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{tax.d}</p>
                         <p className="text-xs font-black text-blue-400">{tax.v}</p>
                      </div>
                   </div>
                 ))}
                 <Button className="w-full bg-blue-600 hover:bg-blue-700 h-12 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg">
                    Agendar Pagamentos
                 </Button>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6 border border-slate-50">
              <h3 className="text-lg font-black mb-6">Informações do Contador</h3>
              <div className="space-y-6">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black">
                       RC
                    </div>
                    <div>
                       <p className="text-sm font-black text-slate-900">Roberto Contabilidade</p>
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">CRC: SP-123456/O</p>
                    </div>
                 </div>
                 <Separator className="bg-slate-50" />
                 <div className="space-y-4">
                    <div className="flex justify-between text-xs font-bold">
                       <span className="text-slate-400 uppercase tracking-widest">Último Acesso</span>
                       <span className="text-slate-900">Hoje, 09:15</span>
                    </div>
                    <div className="flex justify-between text-xs font-bold">
                       <span className="text-slate-400 uppercase tracking-widest">Status de Acesso</span>
                       <Badge className="bg-emerald-100 text-emerald-600 font-black text-[9px] border-none uppercase">Ativo</Badge>
                    </div>
                 </div>
                 <Button variant="outline" className="w-full h-11 rounded-xl font-black text-xs uppercase tracking-widest border-slate-100 text-red-500 hover:bg-red-50 hover:border-red-100">
                    Revogar Acesso
                 </Button>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}

// Corrigindo import Separator
import { Separator } from "@/components/ui/separator";
