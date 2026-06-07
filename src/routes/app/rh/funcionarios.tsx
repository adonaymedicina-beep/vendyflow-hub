import { createFileRoute } from "@tanstack/react-router";
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  FileText, 
  Calendar, 
  AlertCircle,
  MoreVertical,
  Mail,
  Smartphone,
  Briefcase,
  Clock,
  ShieldCheck,
  ChevronRight,
  UserCog
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/rh/funcionarios")({
  component: FuncionariosRH,
});

function FuncionariosRH() {
  const mockFuncionarios = [
    { id: 1, nome: "Juliana Mendes", cargo: "Gerente", depto: "Vendas", status: "ativo", admissao: "10/01/2024", salario: 450000 },
    { id: 2, nome: "Marcos Silva", cargo: "Vendedor", depto: "Vendas", status: "ativo", admissao: "15/03/2024", salario: 280000 },
    { id: 3, nome: "Paula Souza", cargo: "Caixa", depto: "Financeiro", status: "ferias", admissao: "20/02/2023", salario: 220000 },
    { id: 4, nome: "Ricardo Nunes", cargo: "Vendedor", depto: "Vendas", status: "afastado", admissao: "05/05/2024", salario: 280000 },
  ];

  const statusMap = {
    ativo: { label: "Ativo", color: "bg-emerald-100 text-emerald-600" },
    ferias: { label: "Férias", color: "bg-blue-100 text-blue-600" },
    afastado: { label: "Afastado", color: "bg-amber-100 text-amber-600" },
    demitido: { label: "Demitido", color: "bg-red-100 text-red-600" },
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <UserCog className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Funcionários</h1>
            <p className="text-slate-500 font-bold text-sm">Gestão de talentos e documentos do RH</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             Cargos & Deptos
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100">
            <UserPlus className="w-5 h-5" /> Admitir Funcionário
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Total Equipe", value: "12", sub: "8 ativos hoje", icon: <Users className="w-4 h-4" /> },
          { label: "Folha Estimada", value: "R$ 32.450", sub: "Ref. Junho", icon: <FileText className="w-4 h-4" /> },
          { label: "Em Férias", value: "2", sub: "Paula e Carlos", icon: <Calendar className="w-4 h-4" /> },
          { label: "Documentos", value: "3", sub: "Vencendo em 7d", icon: <AlertCircle className="w-4 h-4 text-red-500" /> },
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

      {/* Main List */}
      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input placeholder="Buscar por nome ou CPF..." className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl" />
            </div>
            <Button variant="outline" size="icon" className="h-11 w-11 rounded-xl border-slate-100">
               <Filter className="w-4 h-4 text-slate-400" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[600px]">
            <div className="divide-y divide-slate-50">
              {mockFuncionarios.map((f) => (
                <div key={f.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                      {f.nome[0]}
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900">{f.nome}</h4>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">{f.cargo} · {f.depto}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-12">
                     <div className="text-right">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Admissão</span>
                        <span className="text-sm font-black text-slate-900">{f.admissao}</span>
                     </div>
                     <div className="text-right">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Salário Base</span>
                        <span className="text-sm font-black text-slate-900">R$ {(f.salario / 100).toFixed(2)}</span>
                     </div>
                     <Badge className={cn("font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none", statusMap[f.status as keyof typeof statusMap].color)}>
                        {statusMap[f.status as keyof typeof statusMap].label}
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
