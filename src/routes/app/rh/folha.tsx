import { createFileRoute } from "@tanstack/react-router";
import { 
  FileText, 
  Plus, 
  History, 
  Search, 
  Filter, 
  Download, 
  MoreVertical,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Printer,
  Archive,
  CreditCard,
  DollarSign
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/rh/folha")({
  component: FolhaPagamento,
});

function FolhaPagamento() {
  const mockFolhas = [
    { id: 1, nome: "Juliana Mendes", cargo: "Gerente", salario: 450000, comissao: 85000, descontos: 52000, liquido: 483000, status: "paga" },
    { id: 2, nome: "Marcos Silva", cargo: "Vendedor", salario: 280000, comissao: 125000, descontos: 41000, liquido: 364000, status: "aprovada" },
    { id: 3, nome: "Paula Souza", cargo: "Caixa", salario: 220000, comissao: 0, descontos: 32000, liquido: 188000, status: "rascunho" },
    { id: 4, nome: "Ricardo Nunes", cargo: "Vendedor", salario: 280000, comissao: 45000, descontos: 38000, liquido: 287000, status: "rascunho" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Folha de Pagamento</h1>
            <p className="text-slate-500 font-bold text-sm">Geração de holerites, INSS, IRRF e comissões</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             <Archive className="w-4 h-4 mr-2" /> Histórico
          </Button>
          <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-emerald-100">
            Gerar Folha do Mês
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Custo Total (Junho)", value: "R$ 42.850", sub: "12 Holerites", icon: <TrendingUp className="w-4 h-4 text-emerald-500" /> },
          { label: "Total Comissões", value: "R$ 8.420", sub: "Vendas do Mês", icon: <DollarSign className="w-4 h-4 text-blue-500" /> },
          { label: "Impostos s/ Folha", value: "R$ 12.180", sub: "FGTS + INSS + IRRF", icon: <AlertCircle className="w-4 h-4 text-amber-500" /> },
          { label: "Status da Folha", value: "Rascunho", sub: "Ref. Junho 2026", icon: <History className="w-4 h-4 text-slate-400" /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{s.label}</span>
                <div className="text-slate-300">{s.icon}</div>
              </div>
              <div className="text-2xl font-black text-slate-900">{s.value}</div>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Table */}
      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="relative w-80">
                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                 <Input placeholder="Buscar por funcionário..." className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl" />
              </div>
           </div>
           <div className="flex gap-2">
              <Button variant="outline" className="font-black text-[10px] uppercase rounded-xl border-slate-100 h-10 px-6">
                 <Printer className="w-4 h-4 mr-2" /> Imprimir Todos
              </Button>
           </div>
        </CardHeader>
        <CardContent className="p-0">
           <ScrollArea className="h-[550px]">
              <div className="divide-y divide-slate-50">
                 {mockFolhas.map((f) => (
                   <div key={f.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer group">
                      <div className="flex items-center gap-4">
                         <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                            {f.nome[0]}
                         </div>
                         <div>
                            <h4 className="font-black text-slate-900">{f.nome}</h4>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">{f.cargo}</p>
                         </div>
                      </div>
                      <div className="flex items-center gap-12">
                         <div className="text-right">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Salário + Comis.</span>
                            <span className="text-sm font-black text-slate-900">R$ {((f.salario + f.comissao) / 100).toFixed(2)}</span>
                         </div>
                         <div className="text-right">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Descontos</span>
                            <span className="text-sm font-black text-red-500">- R$ {(f.descontos / 100).toFixed(2)}</span>
                         </div>
                         <div className="text-right">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Líquido</span>
                            <span className="text-sm font-black text-emerald-600">R$ {(f.liquido / 100).toFixed(2)}</span>
                         </div>
                         <Badge className={cn(
                           "font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none",
                           f.status === 'paga' ? "bg-emerald-100 text-emerald-600" :
                           f.status === 'aprovada' ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-400"
                         )}>
                            {f.status}
                         </Badge>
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
  );
}
