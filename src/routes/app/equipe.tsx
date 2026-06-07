import { createFileRoute } from "@tanstack/react-router";
import { 
  ShieldCheck, 
  UserPlus, 
  Search, 
  Filter, 
  Lock, 
  Unlock, 
  MoreVertical,
  Mail,
  Shield,
  Clock,
  ChevronRight,
  Eye,
  EyeOff,
  UserCog
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/equipe")({
  component: Equipe,
});

function Equipe() {
  const mockEquipe = [
    { id: 1, nome: "Admin Vendy", role: "admin", email: "admin@vendy360.com", status: "ativo", ult_acesso: "Agora" },
    { id: 2, nome: "Juliana Gerente", role: "gerente", email: "juliana@loja.com", status: "ativo", ult_acesso: "Há 1h" },
    { id: 3, nome: "Marcos Vendedor", role: "vendedor", email: "marcos@loja.com", status: "ausente", ult_acesso: "Ontem" },
    { id: 4, nome: "Paula Caixa", role: "caixa", email: "paula@loja.com", status: "ativo", ult_acesso: "Há 15 min" },
  ];

  const roleMap = {
    admin: { label: "Administrador", color: "bg-red-100 text-red-600", icon: <Shield className="w-3 h-3" /> },
    gerente: { label: "Gerente", color: "bg-blue-100 text-blue-600", icon: <UserCog className="w-3 h-3" /> },
    vendedor: { label: "Vendedor", color: "bg-emerald-100 text-emerald-600", icon: <ShieldCheck className="w-3 h-3" /> },
    caixa: { label: "Caixa", color: "bg-amber-100 text-amber-600", icon: <Lock className="w-3 h-3" /> },
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-600">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Equipe & Acessos</h1>
            <p className="text-slate-500 font-bold text-sm">Gerencie usuários, cargos e permissões da sua loja</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             Cargos
          </Button>
          <Button className="bg-slate-900 hover:bg-slate-800 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-slate-200">
            <UserPlus className="w-5 h-5" /> Convidar Membro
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
                       <Input placeholder="Buscar por nome ou email..." className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl" />
                    </div>
                 </div>
              </CardHeader>
              <CardContent className="p-0">
                 <ScrollArea className="h-[500px]">
                    <div className="divide-y divide-slate-50">
                       {mockEquipe.map((m) => (
                         <div key={m.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                            <div className="flex items-center gap-4">
                               <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black">
                                  {m.nome[0]}
                               </div>
                               <div>
                                  <h4 className="font-black text-slate-900 flex items-center gap-2">
                                     {m.nome}
                                     <Badge className={cn("font-black text-[9px] uppercase tracking-widest px-2 py-0.5 border-none flex items-center gap-1", roleMap[m.role as keyof typeof roleMap].color)}>
                                        {roleMap[m.role as keyof typeof roleMap].icon}
                                        {roleMap[m.role as keyof typeof roleMap].label}
                                     </Badge>
                                  </h4>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 mt-0.5">
                                     <Mail className="w-3 h-3" /> {m.email}
                                  </p>
                               </div>
                            </div>
                            <div className="flex items-center gap-8">
                               <div className="text-right">
                                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1">Último Acesso</p>
                                  <p className="text-sm font-black text-slate-900">{m.ult_acesso}</p>
                               </div>
                               <Badge className={cn(
                                 "font-black text-[10px] uppercase tracking-widest px-3 py-1 border-none",
                                 m.status === 'ativo' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'
                               )}>
                                 {m.status}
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

        <div className="space-y-8">
           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <Lock className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10 flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-400" /> Permissões Rápidas
              </h3>
              <div className="space-y-4 relative z-10">
                 {[
                   { t: "Ver Financeiro", role: "Gerente+" },
                   { t: "Dar Descontos > 10%", role: "Admin" },
                   { t: "Fechar Caixa", role: "Vendedor+" },
                   { t: "Excluir Produtos", role: "Admin" },
                 ].map((p, i) => (
                   <div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                      <span className="text-xs font-bold">{p.t}</span>
                      <Badge className="bg-blue-600 text-[8px] font-black border-none uppercase">{p.role}</Badge>
                   </div>
                 ))}
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
              <h3 className="text-lg font-black mb-6">Logs de Segurança</h3>
              <div className="space-y-4">
                 {[
                   { t: "Login realizado", d: "Marcos Vendedor", time: "Há 10 min" },
                   { t: "Alteração de preço", d: "Juliana Gerente", time: "Há 45 min" },
                   { t: "Acesso negado (PDV)", d: "IP: 187.xx.xx.xx", time: "Há 2h" },
                 ].map((log, i) => (
                   <div key={i} className="flex gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center flex-shrink-0">
                         <Clock className="w-4 h-4 text-slate-400" />
                      </div>
                      <div>
                         <p className="text-xs font-black text-slate-900">{log.t}</p>
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{log.d} · {log.time}</p>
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
