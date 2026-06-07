import { createFileRoute } from "@tanstack/react-router";
import { CreditCard, Search, DollarSign, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/financeiro/contas-receber")({
  component: ContasReceber,
});

function ContasReceber() {
  const mockParcelas = [
    { id: 1, cliente: "Mariana Costa", parcela: "1/3", valor: 12500, vencimento: "20/06/2026", status: "pendente" },
    { id: 2, cliente: "Fernanda Lima", parcela: "2/2", valor: 45000, vencimento: "15/06/2026", status: "pago" },
    { id: 3, cliente: "Juliana Silva", parcela: "1/5", valor: 8500, vencimento: "12/06/2026", status: "vencido" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Contas a Receber</h1>
          <p className="text-slate-500 font-bold text-sm">Gestão de crediário e parcelas</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "A Vencer", value: "R$ 8.420", color: "text-blue-600", icon: <Clock /> },
          { label: "Recebido", value: "R$ 4.560", color: "text-emerald-600", icon: <CheckCircle2 /> },
          { label: "Vencido", value: "R$ 1.250", color: "text-red-600", icon: <AlertCircle /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm">
            <CardContent className="pt-6">
               <div className="flex items-center justify-between mb-2">
                 <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{s.label}</span>
                 <div className={s.color}>{s.icon}</div>
               </div>
               <div className={cn("text-2xl font-black", s.color)}>{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <div className="p-6 border-b border-slate-50">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input placeholder="Buscar por cliente..." className="pl-9 h-11 bg-slate-50 border-none rounded-xl" />
          </div>
        </div>
        <ScrollArea className="h-[400px]">
          <div className="divide-y divide-slate-50">
            {mockParcelas.map((p) => (
              <div key={p.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center font-black">{p.cliente[0]}</div>
                  <div>
                    <h4 className="font-black text-slate-900">{p.cliente}</h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Parcela {p.parcela}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="block text-sm font-black">R$ {(p.valor / 100).toFixed(2)}</span>
                  <span className="text-[10px] font-bold text-slate-400">Vence em {p.vencimento}</span>
                </div>
                <Badge className={cn("font-black uppercase tracking-widest text-[9px]", p.status === 'pago' ? "bg-emerald-100 text-emerald-600" : p.status === 'vencido' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600")}>
                  {p.status}
                </Badge>
              </div>
            ))}
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
}