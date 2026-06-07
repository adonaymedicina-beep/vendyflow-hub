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
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/financeiro")({
  component: Financeiro,
});

function Financeiro() {
  const { tenantId } = useTenant();
  const [lancamentos, setLancamentos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newLancamento, setNewLancamento] = useState({
    descricao: "",
    valor: "",
    tipo: "despesa",
    categoria: "Outros",
    data_vencimento: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    if (tenantId) fetchLancamentos();
  }, [tenantId]);

  async function fetchLancamentos() {
    const { data, error } = await supabase
      .from("lancamentos_financeiros")
      .select("*")
      .order("data_vencimento", { ascending: false });
    
    if (data) setLancamentos(data);
    setLoading(false);
  }

  async function handleAddLancamento() {
    if (!tenantId) return;

    const valorNum = Math.round(parseFloat(newLancamento.valor.replace(',', '.')) * 100);
    
    const { error } = await supabase
      .from("lancamentos_financeiros")
      .insert([{
        tenant_id: tenantId,
        descricao: newLancamento.descricao,
        tipo: newLancamento.tipo,
        categoria: newLancamento.categoria,
        data_vencimento: newLancamento.data_vencimento,
        valor: valorNum
      }]);

    if (!error) {
      setIsDialogOpen(false);
      fetchLancamentos();
      setNewLancamento({
        descricao: "",
        valor: "",
        tipo: "despesa",
        categoria: "Outros",
        data_vencimento: new Date().toISOString().split('T')[0]
      });
    }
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
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-emerald-100">
                <Plus className="w-5 h-5" /> Novo Lançamento
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-[32px] border-none shadow-2xl p-8">
              <DialogHeader>
                <DialogTitle className="text-2xl font-black text-slate-900">Novo Lançamento</DialogTitle>
                <p className="text-slate-500 font-bold text-sm">Adicione uma entrada ou saída financeira</p>
              </DialogHeader>
              <div className="grid gap-6 py-6">
                <div className="grid gap-2">
                  <Label htmlFor="desc" className="font-black text-xs uppercase tracking-widest text-slate-400">Descrição</Label>
                  <Input 
                    id="desc" 
                    placeholder="Ex: Aluguel, Venda #102..." 
                    className="h-12 bg-slate-50 border-none rounded-xl font-bold" 
                    value={newLancamento.descricao}
                    onChange={e => setNewLancamento({...newLancamento, descricao: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label className="font-black text-xs uppercase tracking-widest text-slate-400">Tipo</Label>
                    <Select value={newLancamento.tipo} onValueChange={v => setNewLancamento({...newLancamento, tipo: v})}>
                      <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl font-bold">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-100">
                        <SelectItem value="receita" className="font-bold text-emerald-600">Entrada (+)</SelectItem>
                        <SelectItem value="despesa" className="font-bold text-red-600">Saída (-)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="valor" className="font-black text-xs uppercase tracking-widest text-slate-400">Valor (R$)</Label>
                    <Input 
                      id="valor" 
                      placeholder="0,00" 
                      className="h-12 bg-slate-50 border-none rounded-xl font-bold" 
                      value={newLancamento.valor}
                      onChange={e => setNewLancamento({...newLancamento, valor: e.target.value})}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label className="font-black text-xs uppercase tracking-widest text-slate-400">Categoria</Label>
                    <Select value={newLancamento.categoria} onValueChange={v => setNewLancamento({...newLancamento, categoria: v})}>
                      <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl font-bold">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-100">
                        <SelectItem value="Vendas" className="font-bold">Vendas</SelectItem>
                        <SelectItem value="Aluguel" className="font-bold">Aluguel</SelectItem>
                        <SelectItem value="Estoque" className="font-bold">Estoque</SelectItem>
                        <SelectItem value="RH" className="font-bold">RH / Equipe</SelectItem>
                        <SelectItem value="Infra" className="font-bold">Infraestrutura</SelectItem>
                        <SelectItem value="Marketing" className="font-bold">Marketing</SelectItem>
                        <SelectItem value="Outros" className="font-bold">Outros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label className="font-black text-xs uppercase tracking-widest text-slate-400">Vencimento</Label>
                    <Input 
                      type="date" 
                      className="h-12 bg-slate-50 border-none rounded-xl font-bold"
                      value={newLancamento.data_vencimento}
                      onChange={e => setNewLancamento({...newLancamento, data_vencimento: e.target.value})}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button 
                  onClick={handleAddLancamento}
                  className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl shadow-lg shadow-emerald-100"
                >
                  Salvar Lançamento
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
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
           <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
              <div className="flex justify-between items-end mb-10">
                <div>
                  <h3 className="font-black text-2xl text-slate-900">Demonstrativo de Resultados (DRE)</h3>
                  <p className="text-slate-500 font-bold text-sm">Visão gerencial de performance · Junho 2026</p>
                </div>
                <Button variant="outline" className="font-black gap-2 h-11 rounded-xl">
                  <Download className="w-4 h-4" /> Exportar PDF
                </Button>
              </div>

              <div className="space-y-1">
                 {/* Receitas */}
                 <div className="group">
                    <div className="flex justify-between items-center p-4 bg-slate-50/50 rounded-xl group-hover:bg-slate-50 transition-colors">
                      <span className="font-black text-slate-700 uppercase tracking-wider text-xs">1. Receita Operacional Bruta</span>
                      <span className="font-black text-slate-900">R$ 48.200,00</span>
                    </div>
                    <div className="pl-8 space-y-2 mt-2 mb-4">
                       <div className="flex justify-between text-xs font-bold text-slate-400"><span>Vendas PDV</span><span>R$ 42.150,00</span></div>
                       <div className="flex justify-between text-xs font-bold text-slate-400"><span>Crediário / Boletos</span><span>R$ 6.050,00</span></div>
                    </div>
                 </div>

                 {/* Deduções */}
                 <div className="group">
                    <div className="flex justify-between items-center p-4 rounded-xl">
                      <span className="font-black text-slate-500 uppercase tracking-wider text-xs">2. Deduções e Impostos</span>
                      <span className="font-black text-red-500">- R$ 3.200,00</span>
                    </div>
                 </div>

                 <Separator className="my-4" />
                 
                 <div className="flex justify-between items-center p-4 bg-emerald-50 rounded-xl mb-6">
                    <span className="font-black text-emerald-800 uppercase tracking-wider text-sm">Receita Operacional Líquida</span>
                    <span className="font-black text-emerald-600 text-lg">R$ 45.000,00</span>
                 </div>

                 {/* Custos */}
                 <div className="group">
                    <div className="flex justify-between items-center p-4 rounded-xl">
                      <span className="font-black text-slate-700 uppercase tracking-wider text-xs">3. Custos de Mercadorias (CMV)</span>
                      <span className="font-black text-red-500">- R$ 12.400,00</span>
                    </div>
                 </div>

                 <div className="flex justify-between items-center p-4 border border-slate-100 rounded-xl mb-6">
                    <span className="font-black text-slate-900 uppercase tracking-wider text-sm">Lucro Bruto</span>
                    <span className="font-black text-slate-900 text-lg">R$ 32.600,00</span>
                 </div>

                 {/* Despesas */}
                 <div className="group">
                    <div className="flex justify-between items-center p-4 rounded-xl">
                      <span className="font-black text-slate-700 uppercase tracking-wider text-xs">4. Despesas Operacionais</span>
                      <span className="font-black text-red-500">- R$ 8.450,00</span>
                    </div>
                    <div className="pl-8 space-y-2 mt-2 mb-4">
                       <div className="flex justify-between text-xs font-bold text-slate-400"><span>Aluguel e Infra</span><span>R$ 3.500,00</span></div>
                       <div className="flex justify-between text-xs font-bold text-slate-400"><span>Equipe e RH</span><span>R$ 4.200,00</span></div>
                       <div className="flex justify-between text-xs font-bold text-slate-400"><span>Marketing</span><span>R$ 750,00</span></div>
                    </div>
                 </div>

                 <Separator className="my-6" />

                 <div className="flex justify-between items-center p-6 bg-slate-900 text-white rounded-[24px] shadow-xl shadow-slate-200">
                    <div>
                      <span className="font-black uppercase tracking-[0.2em] text-[10px] text-slate-400 block mb-1">Lucro Líquido do Exercício</span>
                      <span className="text-3xl font-black">R$ 24.150,00</span>
                    </div>
                    <div className="text-right">
                       <span className="font-black text-emerald-400 text-sm block">Margem: 50.1%</span>
                       <Badge className="bg-emerald-500/20 text-emerald-400 border-none font-black text-[10px] mt-2">PERFORMANCE EXCELENTE</Badge>
                    </div>
                 </div>
              </div>
           </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
