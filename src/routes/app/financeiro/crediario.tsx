import { createFileRoute } from "@tanstack/react-router";
import { 
  CreditCard, 
  Search, 
  Filter, 
  MoreVertical, 
  Calendar, 
  DollarSign, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Download, 
  Printer, 
  Smartphone,
  Plus,
  ArrowUpRight,
  History,
  QrCode,
  FileText
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/financeiro/crediario")({
  component: CrediarioRH,
});

function CrediarioRH() {
  const mockBoletos = [
    { id: 1, cliente: "Mariana Costa", parcela: "1/3", valor: 12500, vencimento: "20/06/2026", status: "enviado", venda: "#1024" },
    { id: 2, cliente: "Fernanda Lima", parcela: "2/2", valor: 45000, vencimento: "15/06/2026", status: "pago", venda: "#1015" },
    { id: 3, cliente: "Juliana Silva", parcela: "1/5", valor: 8500, vencimento: "12/06/2026", status: "vencido", venda: "#0998" },
    { id: 4, cliente: "Ana Beatriz", parcela: "3/3", valor: 15600, vencimento: "25/06/2026", status: "pendente", venda: "#1042" },
  ];

  const statusMap = {
    pendente: { label: "Pendente", color: "bg-blue-100 text-blue-600" },
    enviado: { label: "Enviado WPP", color: "bg-amber-100 text-amber-600" },
    pago: { label: "Recebido", color: "bg-emerald-100 text-emerald-600" },
    vencido: { label: "Vencido", color: "bg-red-100 text-red-600" },
    cancelado: { label: "Cancelado", color: "bg-slate-100 text-slate-400" },
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Crediário & Boletos</h1>
            <p className="text-slate-500 font-bold text-sm">Gestão de cobranças automáticas via Asaas</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             Configurar Asaas
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100">
            <Plus className="w-5 h-5" /> Nova Cobrança
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Total a Receber", value: "R$ 15.420", sub: "Próximos 30 dias", color: "text-blue-600", icon: <DollarSign className="w-4 h-4" /> },
          { label: "Inadimplência", value: "R$ 1.250", sub: "3 parcelas atrasadas", color: "text-red-600", icon: <AlertCircle className="w-4 h-4" /> },
          { label: "Recebido (Mês)", value: "R$ 8.450", sub: "Via Boleto/PIX", color: "text-emerald-600", icon: <CheckCircle2 className="w-4 h-4" /> },
          { label: "Taxa de Pagamento", value: "88%", sub: "Pagos no vencimento", color: "text-purple-600", icon: <History className="w-4 h-4" /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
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
        <div className="lg:col-span-2 space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
                 <div className="flex items-center gap-4">
                    <div className="relative w-80">
                       <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                       <Input placeholder="Buscar por cliente ou venda..." className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl" />
                    </div>
                 </div>
                 <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="font-black text-[10px] uppercase rounded-xl border-slate-100">Filtrar</Button>
                 </div>
              </CardHeader>
              <CardContent className="p-0">
                 <ScrollArea className="h-[500px]">
                    <div className="divide-y divide-slate-50">
                       {mockBoletos.map((b) => (
                         <div key={b.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer group">
                            <div className="flex items-center gap-4">
                               <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black">
                                  {b.cliente[0]}
                               </div>
                               <div>
                                  <h4 className="font-black text-slate-900">{b.cliente}</h4>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Parcela {b.parcela} · Venda {b.venda}</p>
                               </div>
                            </div>
                            <div className="flex items-center gap-8">
                               <div className="text-right">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Vencimento</span>
                                  <span className="text-sm font-black text-slate-900">{b.vencimento}</span>
                               </div>
                               <div className="text-right">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Valor</span>
                                  <span className="text-sm font-black text-slate-900">R$ {(b.valor / 100).toFixed(2)}</span>
                               </div>
                               <Badge className={cn("font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none", statusMap[b.status as keyof typeof statusMap].color)}>
                                  {statusMap[b.status as keyof typeof statusMap].label}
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
           {/* Whatsapp Automation Card */}
           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <Smartphone className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10 flex items-center gap-2">
                <QrCode className="w-5 h-5 text-blue-400" /> Cobrança Inteligente
              </h3>
              <div className="space-y-4 relative z-10">
                 <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-xs font-bold text-blue-100 leading-relaxed">
                      "Automatize o envio de lembretes de pagamento via <span className="text-white font-black underline">WhatsApp</span> 3 dias antes do vencimento."
                    </p>
                 </div>
                 <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-400 uppercase tracking-widest">Status de Automação</span>
                    <Badge className="bg-emerald-500 text-[9px] font-black border-none uppercase">ATIVO</Badge>
                 </div>
                 <Button className="w-full bg-blue-600 hover:bg-blue-700 h-12 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-900">
                    Ver Configurações WPP
                 </Button>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
              <h3 className="text-lg font-black mb-6">Ações em Lote</h3>
              <div className="space-y-3">
                 <Button variant="outline" className="w-full h-11 rounded-xl font-black text-xs uppercase tracking-widest border-slate-100 flex items-center justify-center gap-2">
                    <FileText className="w-4 h-4" /> Exportar Planilha de Cobrança
                 </Button>
                 <Button variant="outline" className="w-full h-11 rounded-xl font-black text-xs uppercase tracking-widest border-slate-100 flex items-center justify-center gap-2">
                    <Printer className="w-4 h-4" /> Imprimir Carnê Selecionado
                 </Button>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-amber-50 rounded-[32px] p-6 border border-amber-100">
              <div className="flex items-center gap-3 text-amber-600 mb-4">
                 <AlertCircle className="w-6 h-6" />
                 <h3 className="font-black text-sm uppercase tracking-widest">Alerta de Risco</h3>
              </div>
              <p className="text-xs font-bold text-amber-700 leading-relaxed">
                Você possui <span className="font-black">R$ 1.250,00</span> em parcelas vencidas há mais de 15 dias. Recomendamos o envio de uma proposta de acordo via Lu-Bot.
              </p>
           </Card>
        </div>
      </div>
    </div>
  );
}
