import { createFileRoute } from "@tanstack/react-router";
import { 
  FileText, 
  Plus, 
  History, 
  Search, 
  Filter, 
  Download, 
  MoreVertical,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Printer,
  Archive,
  CreditCard,
  DollarSign,
  Loader2,
  Calculator
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { calculateINSS, calculateIRRF, calculateFGTS } from "@/lib/payroll-utils";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/app/rh/folha")({
  component: FolhaPagamento,
});

function FolhaPagamento() {
  const [searchTerm, setSearchTerm] = useState("");
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const { data: membership } = useQuery({
    queryKey: ['user-membership'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Não autenticado");
      const { data } = await supabase
        .from('tenant_members')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();
      return data;
    }
  });

  const { data: folhas, isLoading } = useQuery({
    queryKey: ['folhas-pagamento', currentMonth, currentYear, searchTerm, membership?.tenant_id],
    queryFn: async () => {
      if (!membership?.tenant_id) return [];
      let query = supabase
        .from('folhas_pagamento')
        .select(`
          *,
          funcionarios (
            id,
            nome,
            cargo
          )
        `)
        .eq('mes', currentMonth)
        .eq('ano', currentYear)
        .eq('tenant_id', membership.tenant_id);
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!membership?.tenant_id
  });

  const gerarFolha = useMutation({
    mutationFn: async () => {
      if (!membership?.tenant_id) return;

      const { data: funcionarios } = await supabase
        .from('funcionarios')
        .select('*')
        .eq('status', 'ativo')
        .eq('tenant_id', membership.tenant_id);

      if (!funcionarios) return;

      // Período do mês atual
      const inicio = new Date(currentYear, currentMonth - 1, 1).toISOString();
      const fim = new Date(currentYear, currentMonth, 0, 23, 59, 59).toISOString();

      for (const f of funcionarios) {
        // Skip se já existe folha do mês
        const { data: existente } = await supabase
          .from('folhas_pagamento')
          .select('id')
          .eq('tenant_id', membership.tenant_id)
          .eq('funcionario_id', f.id)
          .eq('mes', currentMonth)
          .eq('ano', currentYear)
          .maybeSingle();
        if (existente) continue;

        // Horas trabalhadas no mês (a partir de registros_ponto)
        const { data: pontos } = await supabase
          .from('registros_ponto')
          .select('total_horas')
          .eq('funcionario_id', f.id)
          .eq('tenant_id', membership.tenant_id)
          .gte('data', inicio.slice(0, 10))
          .lte('data', fim.slice(0, 10));
        const horasTrabalhadas = (pontos || []).reduce((acc, p) => acc + Number(p.total_horas || 0), 0);
        const horasExtras = (pontos || []).reduce((acc, p) => acc + Math.max(0, Number(p.total_horas || 0) - 8), 0);
        const valorHoraExtra = Math.round((f.salario_base / 220) * 1.5 * horasExtras);

        // Comissões aprovadas no período
        const { data: coms } = await supabase
          .from('comissoes')
          .select('valor')
          .eq('vendedor_id', f.id)
          .eq('tenant_id', membership.tenant_id)
          .eq('status', 'aprovada')
          .gte('created_at', inicio)
          .lte('created_at', fim);
        const totalComissoes = (coms || []).reduce((acc, c) => acc + Number(c.valor || 0), 0);

        const totalProventos = f.salario_base + valorHoraExtra + totalComissoes;
        const inss = calculateINSS(totalProventos);
        const irrf = calculateIRRF(totalProventos, inss);
        const totalDeducoes = inss + irrf;
        const liquido = totalProventos - totalDeducoes;

        const { error } = await supabase.from('folhas_pagamento').insert({
          tenant_id: membership.tenant_id,
          funcionario_id: f.id,
          mes: currentMonth,
          ano: currentYear,
          salario_base: f.salario_base,
          horas_trabalhadas: horasTrabalhadas,
          horas_extras: horasExtras,
          valor_horas_extras: valorHoraExtra,
          comissoes: totalComissoes,
          total_proventos: totalProventos,
          inss,
          irrf,
          total_deducoes: totalDeducoes,
          salario_liquido: liquido,
          status: 'rascunho',
        });
        if (error) console.error("Erro ao gerar folha para", f.nome, error);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folhas-pagamento'] });
      toast.success("Folha gerada com sucesso!");
      setIsGenerating(false);
    },
    onError: (e: Error) => toast.error("Erro: " + e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const update: { status: string; pago_em?: string } = { status };
      if (status === 'paga') update.pago_em = format(new Date(), 'yyyy-MM-dd');
      const { error } = await supabase.from('folhas_pagamento').update(update).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      queryClient.invalidateQueries({ queryKey: ['folhas-pagamento'] });
      toast.success(vars.status === 'aprovada' ? "Folha aprovada!" : "Folha marcada como paga!");
    },
    onError: (e: Error) => toast.error("Erro: " + e.message),
  });

  const [holerite, setHolerite] = useState<any>(null);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Folha de Pagamento</h1>
            <p className="text-slate-500 font-bold text-sm">Geração de holerites, INSS, IRRF e comissões</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             <Archive className="w-4 h-4 mr-2" /> Histórico
          </Button>
          <Button 
            onClick={() => setIsGenerating(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-emerald-100"
          >
            Gerar Folha do Mês
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Custo Total (Junho)", value: "R$ 42.850", sub: "12 Holerites", icon: <TrendingUp className="w-4 h-4 text-emerald-500" /> },
          { label: "Total Comissões", value: "R$ 8.420", sub: "Vendas do Mês", icon: <DollarSign className="w-4 h-4 text-blue-500" /> },
          { label: "Impostos s/ Folha", value: "R$ 12.180", sub: "FGTS + INSS + IRRF", icon: <AlertCircle className="w-4 h-4 text-amber-500" /> },
          { label: "Status da Folha", value: "Rascunho", sub: "Ref. Junho 2026", icon: <History className="w-4 h-4 text-slate-400" /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{s.label}</span>
                <div className="text-slate-300">{s.icon}</div>
              </div>
              <div className="text-2xl font-black text-slate-900">{s.value}</div>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Table */}
      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="relative w-80">
                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                 <Input placeholder="Buscar por funcionário..." className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl" />
              </div>
           </div>
           <div className="flex gap-2">
              <Button variant="outline" className="font-black text-[10px] uppercase rounded-xl border-slate-100 h-10 px-6">
                 <Printer className="w-4 h-4 mr-2" /> Imprimir Todos
              </Button>
           </div>
        </CardHeader>
        <CardContent className="p-0">
            <ScrollArea className="h-[550px]">
               {isLoading ? (
                 <div className="flex items-center justify-center p-12">
                   <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
                 </div>
               ) : (
                 <div className="divide-y divide-slate-50">
                    {folhas?.map((f) => (
                      <div key={f.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer group">
                         <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors uppercase">
                               {f.funcionarios?.nome?.[0] || '?'}
                            </div>
                            <div>
                               <h4 className="font-black text-slate-900">{f.funcionarios?.nome}</h4>
                               <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">{f.funcionarios?.cargo}</p>
                            </div>
                         </div>
                         <div className="flex items-center gap-12">
                            <div className="text-right">
                               <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Salário + Comis.</span>
                               <span className="text-sm font-black text-slate-900">R$ {(((f.salario_base || 0) + (f.comissoes || 0)) / 100).toFixed(2)}</span>
                            </div>
                            <div className="text-right">
                               <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Descontos</span>
                               <span className="text-sm font-black text-red-500">- R$ {(f.total_deducoes / 100).toFixed(2)}</span>
                            </div>
                            <div className="text-right">
                               <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Líquido</span>
                               <span className="text-sm font-black text-emerald-600">R$ {(f.salario_liquido / 100).toFixed(2)}</span>
                            </div>
                            <Badge className={cn(
                              "font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none",
                              f.status === 'paga' ? "bg-emerald-100 text-emerald-600" :
                              f.status === 'aprovada' ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-400"
                            )}>
                               {f.status}
                            </Badge>
                            <div className="flex items-center gap-1">
                              {f.status === 'rascunho' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="font-black text-[10px] uppercase rounded-lg h-9"
                                  onClick={() => updateStatus.mutate({ id: f.id, status: 'aprovada' })}
                                >
                                  Aprovar
                                </Button>
                              )}
                              {f.status === 'aprovada' && (
                                <Button
                                  size="sm"
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] uppercase rounded-lg h-9"
                                  onClick={() => updateStatus.mutate({ id: f.id, status: 'paga' })}
                                >
                                  Marcar Paga
                                </Button>
                              )}
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-9 w-9 text-slate-400 hover:text-slate-900"
                                onClick={() => setHolerite(f)}
                                title="Imprimir holerite"
                              >
                                <Printer className="w-4 h-4" />
                              </Button>
                            </div>
                         </div>
                      </div>
                    ))}
                    {folhas?.length === 0 && (
                      <div className="p-12 text-center text-slate-400 font-bold">Nenhuma folha gerada para este mês.</div>
                    )}
                 </div>
               )}
            </ScrollArea>
         </CardContent>
      </Card>

      {/* Generation Confirmation Dialog */}
      <Dialog open={isGenerating} onOpenChange={setIsGenerating}>
        <DialogContent className="rounded-[32px] border-none shadow-2xl p-8 max-w-md">
          <DialogHeader className="text-center">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <Calculator className="w-8 h-8" />
            </div>
            <DialogTitle className="text-2xl font-black text-slate-900">Gerar Folha do Mês</DialogTitle>
            <DialogDescription className="text-slate-500 font-bold mt-2">
              Isso irá gerar rascunhos de holerites para todos os funcionários ativos com base no salário contratual.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 mt-4">
            <div className="flex gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <p className="text-[10px] font-bold text-amber-700 leading-relaxed uppercase tracking-wider">
                Aviso: Os cálculos de INSS e IRRF são estimativas. Recomenda-se conferência contábil antes do pagamento.
              </p>
            </div>
          </div>
          <DialogFooter className="mt-8 gap-3 sm:justify-center">
            <Button variant="outline" className="rounded-xl font-black h-12 px-8" onClick={() => setIsGenerating(false)}>Cancelar</Button>
            <Button 
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-black h-12 px-8 rounded-xl shadow-lg shadow-emerald-100"
              onClick={() => gerarFolha.mutate()}
              disabled={gerarFolha.isPending}
            >
              {gerarFolha.isPending ? "Processando..." : "Confirmar Geração"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!holerite} onOpenChange={(o) => !o && setHolerite(null)}>
        <DialogContent className="max-w-2xl rounded-2xl p-0 overflow-hidden">
          <div className="p-8 holerite-print">
            <style>{`@media print { .no-print { display: none !important } body { background: white } }`}</style>
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-6">
              <div>
                <h2 className="text-2xl font-black">Recibo de Pagamento</h2>
                <p className="text-sm font-bold text-slate-500">Referência: {holerite?.mes}/{holerite?.ano}</p>
              </div>
              <div className="text-right text-xs font-bold text-slate-500">
                Emitido em {format(new Date(), 'dd/MM/yyyy')}
              </div>
            </div>
            <div className="mb-6">
              <p className="text-xs font-bold text-slate-400 uppercase">Funcionário</p>
              <p className="text-lg font-black">{holerite?.funcionarios?.nome}</p>
              <p className="text-sm font-bold text-slate-500">{holerite?.funcionarios?.cargo}</p>
            </div>
            <table className="w-full mb-4 text-sm">
              <thead className="bg-slate-100">
                <tr><th className="text-left p-2 font-black">Proventos</th><th className="text-right p-2 font-black">Valor</th></tr>
              </thead>
              <tbody>
                <tr><td className="p-2">Salário Base</td><td className="text-right p-2 font-bold">R$ {((holerite?.salario_base || 0) / 100).toFixed(2)}</td></tr>
                <tr><td className="p-2">Horas Extras ({Number(holerite?.horas_extras || 0).toFixed(1)}h)</td><td className="text-right p-2 font-bold">R$ {((holerite?.valor_horas_extras || 0) / 100).toFixed(2)}</td></tr>
                <tr><td className="p-2">Comissões</td><td className="text-right p-2 font-bold">R$ {((holerite?.comissoes || 0) / 100).toFixed(2)}</td></tr>
                <tr className="border-t font-black"><td className="p-2">Total Proventos</td><td className="text-right p-2">R$ {((holerite?.total_proventos || 0) / 100).toFixed(2)}</td></tr>
              </tbody>
            </table>
            <table className="w-full mb-4 text-sm">
              <thead className="bg-slate-100">
                <tr><th className="text-left p-2 font-black">Deduções</th><th className="text-right p-2 font-black">Valor</th></tr>
              </thead>
              <tbody>
                <tr><td className="p-2">INSS</td><td className="text-right p-2 font-bold text-red-600">- R$ {((holerite?.inss || 0) / 100).toFixed(2)}</td></tr>
                <tr><td className="p-2">IRRF</td><td className="text-right p-2 font-bold text-red-600">- R$ {((holerite?.irrf || 0) / 100).toFixed(2)}</td></tr>
                <tr className="border-t font-black"><td className="p-2">Total Deduções</td><td className="text-right p-2 text-red-600">- R$ {((holerite?.total_deducoes || 0) / 100).toFixed(2)}</td></tr>
              </tbody>
            </table>
            <div className="bg-emerald-600 text-white p-4 rounded-xl flex justify-between items-center">
              <span className="font-black text-lg">Salário Líquido</span>
              <span className="font-black text-2xl">R$ {((holerite?.salario_liquido || 0) / 100).toFixed(2)}</span>
            </div>
            <div className="mt-6 pt-6 border-t text-xs text-slate-500">
              <p className="font-bold">FGTS (informativo, 8%): R$ {(((holerite?.total_proventos || 0) * 0.08) / 100).toFixed(2)}</p>
              <div className="mt-12 pt-4 border-t border-slate-400 text-center">
                Assinatura do Funcionário
              </div>
            </div>
          </div>
          <DialogFooter className="px-8 pb-6 no-print">
            <Button variant="outline" onClick={() => setHolerite(null)}>Fechar</Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => window.print()}>
              <Printer className="w-4 h-4 mr-2" /> Imprimir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
