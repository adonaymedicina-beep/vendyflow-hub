import { createFileRoute } from "@tanstack/react-router";
import { 
  Calendar, 
  Clock, 
  Search, 
  Filter, 
  MoreVertical,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  History,
  Download,
  Fingerprint,
  ChevronRight,
  ArrowRight,
  User
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/rh/ponto")({
  component: PontoRH,
});

function PontoRH() {
  const mockPonto = [
    { id: 1, nome: "Marcos Silva", data: "Hoje", entrada: "08:00", intervalo_in: "12:00", intervalo_out: "13:00", saida: "17:00", total: "8.0h", status: "ok" },
    { id: 2, nome: "Paula Souza", data: "Hoje", entrada: "08:15", intervalo_in: "12:00", intervalo_out: "13:00", saida: "--:--", total: "--", status: "em_aberto" },
    { id: 3, nome: "Juliana Mendes", data: "Ontem", entrada: "08:00", intervalo_in: "12:00", intervalo_out: "13:30", saida: "18:00", total: "8.5h", status: "extra" },
    { id: 4, nome: "Ricardo Nunes", data: "Ontem", entrada: "--:--", intervalo_in: "--:--", intervalo_out: "--:--", saida: "--:--", total: "0h", status: "falta" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <Fingerprint className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Controle de Ponto</h1>
            <p className="text-slate-500 font-bold text-sm">Registro de jornada e cálculo de horas extras</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             <Download className="w-4 h-4 mr-2" /> Relatório XLSX
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100">
            Ajuste Manual
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
                 <div className="flex items-center gap-4">
                    <div className="relative w-80">
                       <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                       <Input placeholder="Buscar por funcionário..." className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl" />
                    </div>
                 </div>
                 <Badge variant="outline" className="font-bold border-slate-100">Hoje, 14 de Junho</Badge>
              </CardHeader>
              <CardContent className="p-0">
                 <ScrollArea className="h-[500px]">
                    <div className="divide-y divide-slate-50">
                       {mockPonto.map((p) => (
                         <div key={p.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                            <div className="flex items-center gap-4">
                               <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 font-black">
                                  {p.nome[0]}
                               </div>
                               <div>
                                  <h4 className="font-black text-slate-900">{p.nome}</h4>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{p.data}</p>
                               </div>
                            </div>
                            <div className="grid grid-cols-4 gap-6">
                               <div className="text-center">
                                  <p className="text-[8px] font-black uppercase text-slate-300 mb-1">Entrada</p>
                                  <p className="text-xs font-black text-slate-900">{p.entrada}</p>
                               </div>
                               <div className="text-center">
                                  <p className="text-[8px] font-black uppercase text-slate-300 mb-1">Intervalo</p>
                                  <p className="text-xs font-black text-slate-900">{p.intervalo_in} - {p.intervalo_out}</p>
                               </div>
                               <div className="text-center">
                                  <p className="text-[8px] font-black uppercase text-slate-300 mb-1">Saída</p>
                                  <p className="text-xs font-black text-slate-900">{p.saida}</p>
                               </div>
                               <div className="text-center">
                                  <p className="text-[8px] font-black uppercase text-slate-300 mb-1">Total</p>
                                  <span className={cn(
                                    "text-xs font-black px-2 py-0.5 rounded",
                                    p.status === 'extra' ? "bg-amber-100 text-amber-600" :
                                    p.status === 'falta' ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"
                                  )}>{p.total}</span>
                               </div>
                            </div>
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300">
                               <MoreVertical className="w-4 h-4" />
                            </Button>
                         </div>
                       ))}
                    </div>
                 </ScrollArea>
              </CardContent>
           </Card>
        </div>

        <div className="space-y-8">
           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6 border border-slate-50">
              <h3 className="text-lg font-black mb-6">Status da Equipe</h3>
              <div className="space-y-6">
                 <div className="space-y-2">
                    <div className="flex justify-between text-xs font-black uppercase tracking-widest text-slate-400">
                       <span>Presentes</span>
                       <span className="text-emerald-600">8 / 12</span>
                    </div>
                    <Progress value={66} className="h-1.5 bg-slate-100" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 text-center">
                       <p className="text-[10px] font-black uppercase text-blue-400 mb-1">Em Almoço</p>
                       <p className="text-2xl font-black text-blue-900">2</p>
                    </div>
                    <div className="p-4 bg-red-50 rounded-2xl border border-red-100 text-center">
                       <p className="text-[10px] font-black uppercase text-red-400 mb-1">Faltas</p>
                       <p className="text-2xl font-black text-red-900">1</p>
                    </div>
                 </div>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <Clock className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10">Alerta de Horas Extras</h3>
              <div className="space-y-4 relative z-10">
                 <div className="p-4 bg-amber-500/10 rounded-2xl border border-amber-500/20">
                    <p className="text-xs font-bold text-amber-200 leading-relaxed italic">
                      "Juliana Mendes ultrapassou o limite de 10h extras semanais. Verifique a escala de folgas."
                    </p>
                 </div>
                 <Button className="w-full bg-white text-[#0D1B3E] hover:bg-slate-100 h-11 rounded-xl font-black text-xs uppercase tracking-widest">
                    Ver Escala Semanal
                 </Button>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}
