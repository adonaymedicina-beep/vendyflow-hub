import { createFileRoute } from "@tanstack/react-router";
import { 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Filter, 
  Download, 
  MoreVertical,
  Calendar,
  FileText,
  CreditCard,
  PieChart as PieChartIcon,
  Search,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/financeiro")({
  component: Financeiro,
});

function Financeiro() {
  const [lancamentos, setLancamentos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLancamentos();
  }, []);

  async function fetchLancamentos() {
    const { data, error } = await supabase
      .from("lancamentos_financeiros")
      .select("*")
      .order("data_vencimento", { ascending: false });
    
    if (data) setLancamentos(data);
    setLoading(false);
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Financeiro</h1>
            <p className="text-slate-500 font-bold text-sm">Gestão de fluxo de caixa, DRE e contas</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             <Download className="w-4 h-4 mr-2" /> Relatórios
          </Button>
          <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-emerald-100">
            <Plus className="w-5 h-5" /> Novo Lançamento
          </Button>
        </div>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-6">
        <TabsList className="bg-white border-none shadow-sm rounded-2xl p-1">
          <TabsTrigger value="dashboard" className="font-black data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-xl">Dashboard</TabsTrigger>
          <TabsTrigger value="lancamentos" className="font-black data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-xl">Lançamentos</TabsTrigger>
          <TabsTrigger value="dre" className="font-black data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-xl">DRE Gerencial</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-8">
           {/* Add your existing dashboard grid here */}
           <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
             {[
               { label: "Saldo em Caixa", value: "R$ 12.450", sub: "Disponível agora", color: "text-blue-600", icon: <CreditCard className="w-4 h-4" /> },
               { label: "Receitas (Mês)", value: "R$ 48.200", sub: "+15% vs mês ant.", color: "text-emerald-600", icon: <ArrowUpRight className="w-4 h-4" /> },
               { label: "Despesas (Mês)", value: "R$ 18.450", sub: "Gasto fixo: 42%", color: "text-red-600", icon: <ArrowDownRight className="w-4 h-4" /> },
               { label: "Lucro Líquido", value: "R$ 29.750", sub: "Margem: 61.7%", color: "text-purple-600", icon: <TrendingUp className="w-4 h-4" /> },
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
        </TabsContent>

        <TabsContent value="lancamentos" className="space-y-6">
          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
            <CardContent className="p-0">
               <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                 <h3 className="font-black text-lg">Todos os Lançamentos</h3>
                 <div className="flex gap-2">
                    <Input placeholder="Buscar..." className="h-10 w-64 bg-slate-50 border-none rounded-xl" />
                    <Button variant="outline" className="font-black">Filtrar</Button>
                 </div>
               </div>
               <ScrollArea className="h-[500px]">
                  <div className="divide-y divide-slate-50">
                    {lancamentos.map(l => (
                      <div key={l.id} className="p-6 flex items-center justify-between hover:bg-slate-50">
                        <div>
                           <p className="font-black text-slate-900">{l.descricao}</p>
                           <p className="text-[10px] font-bold text-slate-400">{l.categoria} · {new Date(l.data_vencimento).toLocaleDateString()}</p>
                        </div>
                        <div className={cn("font-black text-sm", l.tipo === 'receita' ? 'text-emerald-600' : 'text-red-600')}>
                          {l.tipo === 'receita' ? '+' : '-'} R$ {(l.valor / 100).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
               </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dre" className="space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
              <h3 className="font-black text-xl mb-6">Demonstrativo de Resultados</h3>
              <div className="space-y-4 text-sm">
                 <div className="flex justify-between font-bold"><span>Receita Operacional Bruta</span><span>R$ 48.200</span></div>
                 <div className="flex justify-between text-red-500 font-bold"><span>CMV</span><span>- R$ 12.400</span></div>
                 <Separator />
                 <div className="flex justify-between font-black text-lg"><span>Resultado Operacional (EBITDA)</span><span className="text-emerald-600">R$ 35.800</span></div>
              </div>
           </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
