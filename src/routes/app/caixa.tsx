import { createFileRoute } from "@tanstack/react-router";
import { 
  Calculator, 
  ArrowUpRight, 
  ArrowDownRight, 
  History, 
  Lock, 
  Unlock, 
  DollarSign, 
  AlertCircle,
  Clock,
  User,
  MoreVertical,
  Printer,
  ChevronRight
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/caixa")({
  component: Caixa,
});

function Caixa() {
  const [isOpened, setIsOpened] = useState(true);
  const [loading, setLoading] = useState(false);

  const mockMovements = [
    { id: 1, type: "venda", valor: 18990, desc: "Venda #1024 (Cartão)", time: "14:20" },
    { id: 2, type: "venda", valor: 4500, desc: "Venda #1025 (PIX)", time: "14:35" },
    { id: 3, type: "sangria", valor: -5000, desc: "Retirada para depósito", time: "15:00" },
    { id: 4, type: "suprimento", valor: 2000, desc: "Troco adicional", time: "15:30" },
    { id: 5, type: "venda", valor: 12990, desc: "Venda #1026 (Dinheiro)", time: "16:05" },
  ];

  const handleOpenCaixa = () => {
    setLoading(true);
    setTimeout(() => {
      setIsOpened(true);
      setLoading(false);
      toast.success("Caixa aberto com sucesso!");
    }, 1000);
  };

  const handleCloseCaixa = () => {
    setLoading(true);
    setTimeout(() => {
      setIsOpened(false);
      setLoading(false);
      toast.success("Caixa fechado e conferido!");
    }, 1500);
  };

  if (!isOpened) {
    return (
      <div className="h-[calc(100vh-160px)] flex items-center justify-center animate-in fade-in zoom-in duration-500">
        <Card className="w-full max-w-md border-none shadow-2xl bg-white rounded-[32px] p-8 text-center">
          <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-8 text-slate-400">
            <Lock className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-2">Caixa Fechado</h2>
          <p className="text-slate-500 font-bold mb-8">Abra uma nova sessão para começar a vender.</p>
          
          <div className="space-y-6 text-left mb-8">
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Saldo Inicial em Dinheiro</label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <Input defaultValue="100,00" className="h-14 pl-12 bg-slate-50 border-none font-black text-lg rounded-2xl" />
              </div>
            </div>
          </div>

          <Button 
            disabled={loading}
            onClick={handleOpenCaixa}
            className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg shadow-lg shadow-blue-100"
          >
            {loading ? "Abrindo..." : "Abrir Caixa Agora"}
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
            <Unlock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Caixa Ativo</h1>
            <div className="flex items-center gap-2 text-slate-500 font-bold text-sm">
              <Clock className="w-4 h-4" /> Aberto às 08:30 por Admin
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black gap-2 h-12 rounded-xl border-none shadow-sm bg-white">
            <History className="w-4 h-4" /> Histórico
          </Button>
          <Button onClick={handleCloseCaixa} variant="destructive" className="font-black gap-2 h-12 rounded-xl shadow-lg shadow-red-100">
            <Lock className="w-4 h-4" /> Fechar Caixa
          </Button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-none shadow-sm bg-white">
              <CardContent className="pt-6">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Total em Dinheiro</span>
                <div className="text-2xl font-black text-slate-900 mt-1">R$ 1.250,00</div>
                <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 uppercase tracking-widest mt-2">
                  <ArrowUpRight className="w-3 h-3" /> Suprimentos: R$ 200,00
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm bg-white">
              <CardContent className="pt-6">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Total em PIX/Cartão</span>
                <div className="text-2xl font-black text-slate-900 mt-1">R$ 4.890,00</div>
                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">
                  <Calculator className="w-3 h-3" /> 18 Transações
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm bg-blue-600 text-white">
              <CardContent className="pt-6">
                <span className="text-xs font-black uppercase tracking-widest text-white/60">Saldo Atual (Z)</span>
                <div className="text-2xl font-black mt-1">R$ 6.140,00</div>
                <div className="flex items-center gap-1 text-[10px] font-bold text-white/60 uppercase tracking-widest mt-2">
                  <ArrowDownRight className="w-3 h-3" /> Sangrias: R$ 50,00
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Movements List */}
          <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-50 p-6">
              <CardTitle className="text-lg font-black">Movimentações Recentes</CardTitle>
              <Button variant="ghost" size="sm" className="font-bold text-blue-600">Ver Todas</Button>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[450px]">
                <div className="divide-y divide-slate-50">
                  {mockMovements.map((move) => (
                    <div key={move.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center",
                          move.type === 'venda' ? 'bg-emerald-50 text-emerald-600' : 
                          move.type === 'sangria' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                        )}>
                          {move.type === 'venda' ? <DollarSign className="w-5 h-5" /> : 
                           move.type === 'sangria' ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900">{move.desc}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{move.time} · {move.type}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={cn(
                          "text-sm font-black",
                          move.valor < 0 ? 'text-red-500' : 'text-slate-900'
                        )}>
                          {move.valor < 0 ? '-' : '+'} R$ {(Math.abs(move.valor) / 100).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Actions */}
        <div className="space-y-8">
          <Card className="border-none shadow-sm bg-white rounded-3xl p-6">
            <CardTitle className="text-lg font-black mb-6">Ações Rápidas</CardTitle>
            <div className="grid grid-cols-2 gap-4">
              <Button variant="outline" className="h-24 flex-col gap-2 rounded-2xl font-black text-xs uppercase border-slate-100 hover:border-red-200 hover:text-red-500 transition-all">
                <ArrowDownRight className="w-6 h-6 text-red-500" />
                Sangria
              </Button>
              <Button variant="outline" className="h-24 flex-col gap-2 rounded-2xl font-black text-xs uppercase border-slate-100 hover:border-emerald-200 hover:text-emerald-500 transition-all">
                <ArrowUpRight className="w-6 h-6 text-emerald-500" />
                Suprimento
              </Button>
              <Button variant="outline" className="col-span-2 h-16 gap-2 rounded-2xl font-black text-sm uppercase border-slate-100 hover:border-blue-200 hover:text-blue-600 transition-all">
                <Printer className="w-5 h-5" />
                Imprimir Relatório Z
              </Button>
            </div>
          </Card>

          <Card className="border-none shadow-sm bg-amber-50 rounded-3xl p-6 border border-amber-100">
            <div className="flex items-center gap-3 text-amber-600 mb-4">
              <AlertCircle className="w-6 h-6" />
              <h3 className="font-black text-sm uppercase tracking-widest">Conferência</h3>
            </div>
            <p className="text-xs font-bold text-amber-700 leading-relaxed mb-6">
              Lembre-se de realizar a sangria de valores altos para manter a segurança do PDV.
            </p>
            <Separator className="bg-amber-100 mb-6" />
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-amber-400">
                <span>Operador Atual</span>
                <span className="text-amber-700">Admin</span>
              </div>
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-amber-400">
                <span>Loja Ativa</span>
                <span className="text-amber-700">Loja 01</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
