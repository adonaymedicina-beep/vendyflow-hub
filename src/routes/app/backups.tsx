import { createFileRoute } from "@tanstack/react-router";
import { 
  Database, 
  Download, 
  RefreshCw, 
  History, 
  Clock, 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle2, 
  MoreVertical,
  Trash2,
  Lock,
  ArrowRight,
  HardDrive
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/backups")({
  component: Backups,
});

function Backups() {
  const [loading, setLoading] = useState(false);

  const mockBackups = [
    { id: 1, tipo: "automatico", data: "Hoje, 03:30", tamanho: "12.4 MB", status: "sucesso" },
    { id: 2, tipo: "manual", data: "Ontem, 16:45", tamanho: "12.2 MB", status: "sucesso" },
    { id: 3, tipo: "automatico", data: "12/06/2026", tamanho: "11.8 MB", status: "sucesso" },
    { id: 4, tipo: "automatico", data: "11/06/2026", tamanho: "11.5 MB", status: "erro" },
  ];

  const handleManualBackup = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success("Backup realizado com sucesso!");
    }, 2000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Backup & Recuperação</h1>
            <p className="text-slate-500 font-bold text-sm">Segurança total para os dados da sua loja</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            disabled={loading}
            onClick={handleManualBackup}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-indigo-100"
          >
            {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <HardDrive className="w-5 h-5" />}
            Fazer Backup Agora
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50">
                 <CardTitle className="text-lg font-black">Histórico de Backups</CardTitle>
                 <CardDescription className="font-bold">Mantemos seus dados dos últimos 30 dias</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                 <ScrollArea className="h-[500px]">
                    <div className="divide-y divide-slate-50">
                       {mockBackups.map((b) => (
                         <div key={b.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                            <div className="flex items-center gap-4">
                               <div className={cn(
                                 "w-10 h-10 rounded-xl flex items-center justify-center",
                                 b.tipo === 'automatico' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'
                               )}>
                                 {b.tipo === 'automatico' ? <Clock className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                               </div>
                               <div>
                                  <h4 className="font-black text-slate-900 capitalize">{b.tipo}</h4>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{b.data} · {b.tamanho}</p>
                               </div>
                            </div>
                            <div className="flex items-center gap-4">
                               <Badge className={cn(
                                 "font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none",
                                 b.status === 'sucesso' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
                               )}>
                                 {b.status}
                               </Badge>
                               <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300 hover:text-blue-600">
                                 <Download className="w-4 h-4" />
                               </Button>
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

        <div className="space-y-8">
           {/* Auto Backup Info */}
           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-8 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <ShieldCheck className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10">Backup Automático</h3>
              <div className="space-y-6 relative z-10">
                 <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-xs font-bold text-blue-200 leading-relaxed">
                      "Seus dados são protegidos por criptografia de ponta a ponta e salvos diariamente às <span className="text-white font-black">03:30 AM</span>."
                    </p>
                 </div>
                 <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-400 uppercase tracking-widest">Política de Retenção</span>
                    <span className="text-white">30 Dias</span>
                 </div>
                 <Separator className="bg-white/10" />
                 <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span className="text-xs font-bold text-emerald-400">Verificado em conformidade LGPD</span>
                 </div>
              </div>
           </Card>

           {/* Disaster Recovery */}
           <Card className="border-none shadow-sm bg-red-50 rounded-[32px] p-8 border border-red-100">
              <div className="flex items-center gap-3 text-red-600 mb-4">
                 <AlertCircle className="w-6 h-6" />
                 <h3 className="font-black text-sm uppercase tracking-widest">Recuperação Crítica</h3>
              </div>
              <p className="text-xs font-bold text-red-700 leading-relaxed mb-6">
                A restauração de um backup substituirá <span className="font-black">TODOS</span> os dados atuais. Esta ação é irreversível.
              </p>
              <Button variant="outline" className="w-full h-12 rounded-xl font-black text-xs uppercase tracking-widest border-red-200 text-red-600 hover:bg-red-100">
                 <Lock className="w-4 h-4 mr-2" /> Restaurar Backup
              </Button>
           </Card>
        </div>
      </div>
    </div>
  );
}
