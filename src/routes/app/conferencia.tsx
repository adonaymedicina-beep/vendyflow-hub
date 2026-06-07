import { createFileRoute } from "@tanstack/react-router";
import { 
  Scan, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  History, 
  Printer, 
  ChevronRight,
  Camera,
  Layers,
  Box,
  AlertTriangle,
  RotateCcw
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/conferencia")({
  component: Conferencia,
});

function Conferencia() {
  const [isScanning, setIsScanning] = useState(false);
  const [step, setStep] = useState<"init" | "scanning" | "summary">("init");

  const mockAuditoria = [
    { id: 1, produto: "Vestido Midi Floral", variant: "P / Azul", esperado: 12, conferido: 12, status: "ok" },
    { id: 2, produto: "Calça Jeans Slim", variant: "42 / Preto", esperado: 8, conferido: 7, status: "divergente" },
    { id: 3, produto: "Blusa Seda", variant: "M / Branco", esperado: 15, conferido: 15, status: "ok" },
    { id: 4, produto: "T-shirt Básica", variant: "G / Rosa", esperado: 20, conferido: 22, status: "sobra" },
  ];

  const handleStart = () => {
    setStep("scanning");
    setIsScanning(true);
    toast.info("Iniciando sessão de conferência...");
  };

  if (step === "init") {
    return (
      <div className="h-[calc(100vh-160px)] flex items-center justify-center animate-in fade-in zoom-in duration-500">
        <Card className="w-full max-w-md border-none shadow-2xl bg-white rounded-[32px] p-8 text-center">
          <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-8 text-emerald-600">
            <Scan className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-2">Conferência</h2>
          <p className="text-slate-500 font-bold mb-8 italic">Bipe produtos para realizar inventário ou auditoria de estoque.</p>
          
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-left">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Última Conferência</span>
              <div className="text-sm font-black text-slate-900 leading-tight">12/06/2026 · Loja 01</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-left">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Status</span>
              <div className="text-sm font-black text-emerald-600 leading-tight flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Concluído
              </div>
            </div>
          </div>

          <Button 
            onClick={handleStart}
            className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg shadow-lg shadow-blue-100"
          >
            Iniciar Auditoria
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => setStep("init")} className="h-12 w-12 rounded-xl text-slate-400">
             <RotateCcw className="w-6 h-6" />
          </Button>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Sessão Ativa</h1>
            <p className="text-slate-500 font-bold text-sm">Escaneando Loja Principal · 14 de Junho</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="h-12 px-6 rounded-xl font-black border-none shadow-sm bg-white">
            <Printer className="w-5 h-5 mr-2" /> Relatório Parcial
          </Button>
          <Button onClick={() => { toast.success("Conferência finalizada!"); setStep("init"); }} className="h-12 px-6 rounded-xl font-black bg-blue-600 text-white shadow-lg shadow-blue-100">
            Finalizar e Ajustar Estoque
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
           {/* Scanning Interface */}
           <Card className="border-none shadow-sm bg-slate-900 rounded-[32px] overflow-hidden aspect-video flex flex-col items-center justify-center text-white relative">
              <div className="absolute inset-0 border-[40px] border-slate-900/50 flex items-center justify-center">
                 <div className="w-64 h-64 border-2 border-blue-500 rounded-3xl relative">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-0.5 bg-blue-500 animate-[bounce_2s_infinite]"></div>
                 </div>
              </div>
              <Camera className="w-12 h-12 text-blue-500 opacity-50 mb-4" />
              <p className="text-sm font-black uppercase tracking-widest text-white/50 animate-pulse">Aguardando código de barras...</p>
           </Card>

           {/* Items List */}
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
                 <CardTitle className="text-lg font-black">Itens Conferidos</CardTitle>
                 <div className="flex items-center gap-4">
                    <Input placeholder="Digitar EAN manual..." className="w-48 h-10 bg-slate-50 border-none font-bold text-xs" />
                    <Button variant="outline" className="h-10 px-4 rounded-xl font-bold border-slate-100">Adicionar</Button>
                 </div>
              </CardHeader>
              <CardContent className="p-0">
                 <ScrollArea className="h-[400px]">
                    <div className="divide-y divide-slate-50">
                       {mockAuditoria.map((item) => (
                         <div key={item.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                            <div className="flex items-center gap-4">
                               <div className={cn(
                                 "w-10 h-10 rounded-xl flex items-center justify-center",
                                 item.status === 'ok' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                               )}>
                                 {item.status === 'ok' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                               </div>
                               <div>
                                  <h4 className="font-black text-slate-900">{item.produto}</h4>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.variant}</p>
                               </div>
                            </div>
                            <div className="flex items-center gap-8">
                               <div className="text-center">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Esperado</span>
                                  <span className="text-sm font-black text-slate-900">{item.esperado}</span>
                               </div>
                               <div className="text-center">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Conferido</span>
                                  <span className={cn(
                                    "text-sm font-black px-3 py-1 rounded-lg bg-slate-100",
                                    item.conferido !== item.esperado && "text-red-500 bg-red-50"
                                  )}>{item.conferido}</span>
                               </div>
                            </div>
                         </div>
                       ))}
                    </div>
                 </ScrollArea>
              </CardContent>
           </Card>
        </div>

        <div className="space-y-8">
           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
              <h3 className="text-lg font-black mb-6">Resumo Parcial</h3>
              <div className="space-y-6">
                 <div className="space-y-2">
                    <div className="flex justify-between text-xs font-black uppercase tracking-widest">
                       <span className="text-slate-400">Concluído</span>
                       <span className="text-blue-600">65%</span>
                    </div>
                    <Progress value={65} className="h-2 bg-slate-100" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                       <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block mb-1">Corretos</span>
                       <div className="text-2xl font-black text-emerald-600">142</div>
                    </div>
                    <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
                       <span className="text-[10px] font-black uppercase tracking-widest text-red-400 block mb-1">Divergentes</span>
                       <div className="text-2xl font-black text-red-600">14</div>
                    </div>
                 </div>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <History className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-4 relative z-10">Últimas Atividades</h3>
              <div className="space-y-4 relative z-10">
                 {[
                   { t: "Vendido sem conferir", d: "Calça Jeans Slim (1 un)", time: "Há 12 min" },
                   { t: "Entrada via NF", d: "Lote Vestidos Verão (40 un)", time: "Há 45 min" },
                 ].map((act, i) => (
                   <div key={i} className="p-3 bg-white/5 rounded-xl border border-white/10">
                      <p className="text-sm font-black">{act.t}</p>
                      <div className="flex justify-between items-end mt-1">
                        <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{act.d}</p>
                        <p className="text-[10px] font-black text-blue-400">{act.time}</p>
                      </div>
                   </div>
                 ))}
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}
