import { createFileRoute } from "@tanstack/react-router";
import { TrendingUp, Target, Users, Calendar, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/app/metas/")({
  component: MetasView,
});

function MetasView() {
  const metaLoja = { meta: 25000000, realizado: 18500000, progress: 74 };
  const vendedores = [
    { nome: "Ana Silva", meta: 5000000, realizado: 4200000, progress: 84 },
    { nome: "Bruno Gomes", meta: 5000000, realizado: 3100000, progress: 62 },
    { nome: "Carla Oliveira", meta: 5000000, realizado: 5200000, progress: 100 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Metas</h1>
          <p className="text-slate-500 font-bold text-sm">Gestão de objetivos da loja e equipe</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="font-black h-11 rounded-xl">
            <Calendar className="w-4 h-4 mr-2" /> Junho 2026
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black h-11 rounded-xl">
            <Plus className="w-4 h-4 mr-2" /> Definir Metas
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] overflow-hidden relative">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Target className="w-32 h-32" />
        </div>
        <CardContent className="p-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Meta Global da Loja</span>
              <div className="text-5xl font-black">R$ {(metaLoja.realizado / 100).toLocaleString('pt-BR')}</div>
              <p className="text-sm font-bold text-slate-400">
                Faltam <span className="text-white">R$ {((metaLoja.meta - metaLoja.realizado) / 100).toLocaleString('pt-BR')}</span> para atingir o objetivo
              </p>
            </div>
            <div className="flex-1 max-w-md space-y-4">
               <div className="flex justify-between font-black text-sm uppercase tracking-widest">
                  <span>Progresso Atual</span>
                  <span className="text-blue-400">{metaLoja.progress}%</span>
               </div>
               <Progress value={metaLoja.progress} className="h-4 bg-white/10" />
               <p className="text-[10px] font-black uppercase text-slate-500 text-center tracking-widest">
                 Projeção: 102% ao final do mês
               </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {vendedores.map((v) => (
          <Card key={v.nome} className="border-none shadow-sm bg-white rounded-[24px]">
            <CardContent className="p-6 space-y-4">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center font-black text-slate-400">{v.nome[0]}</div>
                  <h4 className="font-black text-slate-900">{v.nome}</h4>
               </div>
               <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-black uppercase text-slate-400">
                    <span>Meta: R$ {(v.meta / 100).toLocaleString('pt-BR')}</span>
                    <span>{v.progress}%</span>
                  </div>
                  <Progress value={v.progress} className="h-2" />
               </div>
               <div className="text-xl font-black text-slate-900">
                  R$ {(v.realizado / 100).toLocaleString('pt-BR')}
               </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}