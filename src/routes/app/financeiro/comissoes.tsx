import { createFileRoute } from "@tanstack/react-router";
import { Users, Award, CheckCircle2, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/app/financeiro/comissoes")({
  component: ComissoesView,
});

function ComissoesView() {
  const mockVendedores = [
    { id: 1, nome: "Ana Silva", vendas: 45, total: 1560000, comissao: 78000, progress: 85 },
    { id: 2, nome: "Bruno Gomes", vendas: 38, total: 1240000, comissao: 62000, progress: 72 },
    { id: 3, nome: "Carla Oliveira", vendas: 52, total: 1890000, comissao: 94500, progress: 100 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Comissões</h1>
          <p className="text-slate-500 font-bold text-sm">Ranking de vendas e pagamentos</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black h-11 rounded-xl">
           Aprovar Pagamentos
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Total a Pagar", value: "R$ 4.560", icon: <DollarSign className="w-5 h-5" />, color: "text-blue-600" },
          { label: "Vendedores Ativos", value: "12", icon: <Users className="w-5 h-5" />, color: "text-purple-600" },
          { label: "Melhor Performance", value: "Carla Oliveira", icon: <Award className="w-5 h-5" />, color: "text-amber-500" },
        ].map((m, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{m.label}</span>
                <div className={m.color}>{m.icon}</div>
              </div>
              <div className="text-xl font-black text-slate-900">{m.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <CardHeader className="p-8">
          <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-400">Ranking do Mês</CardTitle>
        </CardHeader>
        <CardContent className="p-8 pt-0 space-y-8">
          {mockVendedores.sort((a, b) => b.total - a.total).map((v, i) => (
            <div key={v.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="font-black text-2xl text-slate-200 w-8">#{i + 1}</div>
                  <Avatar className="w-10 h-10 border-2 border-white shadow-sm">
                    <AvatarFallback className="bg-slate-100 text-slate-600 font-black">{v.nome[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h4 className="font-black text-slate-900">{v.nome}</h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{v.vendas} vendas realizadas</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="block font-black text-slate-900 text-lg">R$ {(v.comissao / 100).toFixed(2)}</span>
                  <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest flex items-center justify-end gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Disponível
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-black uppercase text-slate-400">
                  <span>Progresso da Meta</span>
                  <span>{v.progress}%</span>
                </div>
                <Progress value={v.progress} className="h-2 bg-slate-100" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}