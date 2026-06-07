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
  Printer,
  Loader2,
  Plus,
  Minus
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/app/caixa")({
  component: Caixa,
});

function Caixa() {
  const { tenantId } = useTenant();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  
  const [isMovimentacaoOpen, setIsMovimentacaoOpen] = useState(false);
  const [movType, setMovType] = useState<"sangria" | "suprimento">("sangria");
  const [movValor, setMovValor] = useState("");
  const [movDesc, setMovDesc] = useState("");
  const [saldoInicial, setSaldoInicial] = useState("0,00");

  // Fetch active store
  const { data: loja } = useQuery({
    queryKey: ["loja_principal", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data, error } = await supabase
        .from("lojas")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("is_principal", true)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  // Fetch active session
  const { data: sessao, isLoading: isLoadingSessao } = useQuery({
    queryKey: ["caixa_sessao", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data, error } = await supabase
        .from("caixa_sessoes")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("status", "aberto")
        .order("aberto_em", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  // Fetch movements
  const { data: movimentacoes } = useQuery({
    queryKey: ["caixa_movimentacoes", sessao?.id],
    queryFn: async () => {
      if (!sessao?.id) return [];
      const { data, error } = await supabase
        .from("caixa_movimentacoes")
        .select("*")
        .eq("sessao_id", sessao.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!sessao?.id,
  });

  const openMutation = useMutation({
    mutationFn: async (valor: number) => {
      if (!tenantId || !loja || !user) throw new Error("Dados incompletos");
      const { data, error } = await supabase
        .from("caixa_sessoes")
        .insert({
          tenant_id: tenantId,
          loja_id: loja.id,
          usuario_id: user.id,
          saldo_inicial: valor,
          status: "aberto"
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["caixa_sessao"] });
      toast.success("Caixa aberto com sucesso!");
    }
  });

  const closeMutation = useMutation({
    mutationFn: async () => {
      if (!sessao) return;
      const { error } = await supabase
        .from("caixa_sessoes")
        .update({ status: "fechado", fechado_em: new Date().toISOString() })
        .eq("id", sessao.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["caixa_sessao"] });
      toast.success("Caixa fechado com sucesso!");
    }
  });

  const movMutation = useMutation({
    mutationFn: async (vars: { type: string, valor: number, desc: string }) => {
      if (!tenantId || !loja || !sessao) throw new Error("Dados incompletos");
      const { error } = await supabase
        .from("caixa_movimentacoes")
        .insert({
          tenant_id: tenantId,
          loja_id: loja.id,
          sessao_id: sessao.id,
          tipo: vars.type,
          valor: vars.valor,
          descricao: vars.desc
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["caixa_movimentacoes"] });
      setIsMovimentacaoOpen(false);
      setMovValor("");
      setMovDesc("");
      toast.success("Movimentação registrada!");
    }
  });

  const handleOpenCaixa = () => {
    const valor = Math.round(parseFloat(saldoInicial.replace(",", ".")) * 100);
    openMutation.mutate(valor);
  };

  const handleMovimentacao = (e: React.FormEvent) => {
    e.preventDefault();
    const valor = Math.round(parseFloat(movValor.replace(",", ".")) * 100);
    const finalValor = movType === "sangria" ? -valor : valor;
    movMutation.mutate({ type: movType, valor: finalValor, desc: movDesc });
  };

  if (isLoadingSessao) {
    return <div className="h-64 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>;
  }

  if (!sessao) {
    return (
      <div className="h-[calc(100vh-160px)] flex items-center justify-center animate-in fade-in zoom-in duration-500">
        <Card className="w-full max-w-md border-none shadow-2xl bg-white rounded-[40px] p-10 text-center">
          <div className="w-24 h-24 bg-slate-50 rounded-[32px] flex items-center justify-center mx-auto mb-8 text-slate-300">
            <Lock className="w-12 h-12" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">Caixa Fechado</h2>
          <p className="text-slate-500 font-bold mb-10 text-lg">Inicie uma nova sessão para realizar vendas e movimentações.</p>
          
          <div className="space-y-6 text-left mb-10">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Fundo de Caixa Inicial</label>
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 font-black text-slate-300">R$</div>
                <Input 
                  value={saldoInicial} 
                  onChange={(e) => setSaldoInicial(e.target.value)}
                  className="h-16 pl-12 bg-slate-50 border-none font-black text-2xl rounded-2xl shadow-inner" 
                />
              </div>
            </div>
          </div>

          <Button 
            disabled={openMutation.isPending}
            onClick={handleOpenCaixa}
            className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-xl shadow-xl shadow-blue-100 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            {openMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : "Abrir Caixa Agora"}
          </Button>
        </Card>
      </div>
    );
  }

  const totalEntradas = movimentacoes?.filter(m => m.tipo === 'venda' || m.tipo === 'suprimento').reduce((acc, m) => acc + (m.valor || 0), 0) || 0;
  const totalSaidas = Math.abs(movimentacoes?.filter(m => m.tipo === 'sangria').reduce((acc, m) => acc + (m.valor || 0), 0) || 0);
  const saldoAtual = (sessao.saldo_inicial || 0) + (movimentacoes?.reduce((acc, m) => acc + (m.valor || 0), 0) || 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-emerald-100 rounded-[22px] flex items-center justify-center text-emerald-600 shadow-sm shadow-emerald-50">
            <Unlock className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Caixa Aberto</h1>
            <div className="flex items-center gap-3 text-slate-400 font-bold text-sm mt-1">
              <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {new Date(sessao.aberto_em).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
              <span className="flex items-center gap-1.5"><DollarSign className="w-4 h-4" /> ID: {sessao.id.substring(0, 8)}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black gap-2 h-12 px-6 rounded-xl border-slate-200 bg-white hover:bg-slate-50 transition-all">
            <History className="w-4 h-4" /> Histórico
          </Button>
          <Button 
            onClick={() => closeMutation.mutate()} 
            variant="destructive" 
            className="font-black gap-2 h-12 px-6 rounded-xl shadow-lg shadow-red-100 transition-all hover:scale-[1.02]"
          >
            <Lock className="w-4 h-4" /> Fechar Caixa
          </Button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-none shadow-sm bg-white rounded-[28px] overflow-hidden">
              <CardContent className="p-7">
                <span className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400 block mb-2">Entradas Hoje</span>
                <div className="text-3xl font-black text-slate-900">R$ {(totalEntradas / 100).toLocaleString('pt-BR')}</div>
                <div className="flex items-center gap-1.5 text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-4 bg-emerald-50 w-fit px-2.5 py-1 rounded-lg">
                  <Plus className="w-3 h-3" /> Vendas + Suprimentos
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm bg-white rounded-[28px] overflow-hidden">
              <CardContent className="p-7">
                <span className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400 block mb-2">Total Sangrias</span>
                <div className="text-3xl font-black text-red-500">R$ {(totalSaidas / 100).toLocaleString('pt-BR')}</div>
                <div className="flex items-center gap-1.5 text-[10px] font-black text-red-500 uppercase tracking-widest mt-4 bg-red-50 w-fit px-2.5 py-1 rounded-lg">
                  <Minus className="w-3 h-3" /> Retiradas Manuais
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[28px] overflow-hidden relative">
              <div className="absolute -right-4 -bottom-4 opacity-10">
                <DollarSign className="w-32 h-32" />
              </div>
              <CardContent className="p-7 relative z-10">
                <span className="text-[10px] font-black uppercase tracking-[0.15em] text-white/50 block mb-2">Saldo em Caixa (Z)</span>
                <div className="text-3xl font-black">R$ {(saldoAtual / 100).toLocaleString('pt-BR')}</div>
                <div className="flex items-center gap-1.5 text-[10px] font-black text-blue-400 uppercase tracking-widest mt-4 bg-white/5 w-fit px-2.5 py-1 rounded-lg border border-white/10">
                  <Calculator className="w-3 h-3" /> Inclui fundo inicial
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Movements List */}
          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-50 p-8">
              <div>
                <CardTitle className="text-xl font-black text-slate-900">Movimentações do Turno</CardTitle>
                <CardDescription className="font-bold">Fluxo detalhado de entradas e saídas.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="font-black text-blue-600 text-xs uppercase tracking-widest hover:bg-blue-50">Exportar Log</Button>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[450px]">
                <div className="divide-y divide-slate-50">
                  {movimentacoes && movimentacoes.length > 0 ? (
                    movimentacoes.map((move) => (
                      <div key={move.id} className="p-8 flex items-center justify-between hover:bg-slate-50/50 transition-all group">
                        <div className="flex items-center gap-5">
                          <div className={cn(
                            "w-12 h-12 rounded-2xl flex items-center justify-center transition-all",
                            move.tipo === 'venda' ? 'bg-emerald-50 text-emerald-600' : 
                            move.tipo === 'sangria' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                          )}>
                            {move.tipo === 'venda' ? <DollarSign className="w-6 h-6" /> : 
                             move.tipo === 'sangria' ? <ArrowDownRight className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
                          </div>
                          <div>
                            <p className="text-base font-black text-slate-900">{move.descricao || (move.tipo === 'venda' ? 'Venda PDV' : move.tipo)}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.1em]">{new Date(move.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                              <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                              <Badge variant="outline" className="h-4 p-0 font-black text-[10px] uppercase tracking-widest text-slate-300 border-none">{move.tipo}</Badge>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={cn(
                            "text-lg font-black",
                            move.valor < 0 ? 'text-red-500' : 'text-slate-900'
                          )}>
                            {move.valor < 0 ? '-' : '+'} R$ {(Math.abs(move.valor) / 100).toLocaleString('pt-BR')}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-20 text-center">
                      <History className="w-12 h-12 text-slate-100 mx-auto mb-4" />
                      <p className="text-slate-400 font-bold">Nenhuma movimentação registrada.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Actions */}
        <div className="space-y-8">
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
            <CardTitle className="text-lg font-black mb-8 tracking-tight">Operações Rápidas</CardTitle>
            <div className="grid grid-cols-2 gap-4">
              <Button 
                onClick={() => { setMovType("sangria"); setIsMovimentacaoOpen(true); }}
                variant="outline" 
                className="h-28 flex-col gap-3 rounded-[24px] font-black text-[10px] uppercase tracking-widest border-slate-100 hover:border-red-200 hover:text-red-500 hover:bg-red-50 transition-all shadow-sm"
              >
                <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
                  <ArrowDownRight className="w-5 h-5 text-red-500" />
                </div>
                Sangria
              </Button>
              <Button 
                onClick={() => { setMovType("suprimento"); setIsMovimentacaoOpen(true); }}
                variant="outline" 
                className="h-28 flex-col gap-3 rounded-[24px] font-black text-[10px] uppercase tracking-widest border-slate-100 hover:border-emerald-200 hover:text-emerald-500 hover:bg-emerald-50 transition-all shadow-sm"
              >
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center">
                  <ArrowUpRight className="w-5 h-5 text-emerald-500" />
                </div>
                Suprimento
              </Button>
              <Button variant="outline" className="col-span-2 h-16 gap-3 rounded-2xl font-black text-xs uppercase tracking-widest border-slate-100 hover:bg-slate-50 transition-all">
                <Printer className="w-5 h-5" />
                Imprimir Relatório Z
              </Button>
            </div>
          </Card>

          <Card className="border-none shadow-sm bg-amber-50 rounded-[32px] p-8 border border-amber-100 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-5 text-amber-600">
              <AlertCircle className="w-24 h-24" />
            </div>
            <div className="flex items-center gap-3 text-amber-600 mb-5 relative z-10">
              <AlertCircle className="w-6 h-6" />
              <h3 className="font-black text-xs uppercase tracking-[0.2em]">Dica de Segurança</h3>
            </div>
            <p className="text-sm font-bold text-amber-700/80 leading-relaxed mb-8 relative z-10">
              Evite acumular valores altos em dinheiro no PDV. Realize sangrias periódicas para o cofre ou depósito bancário.
            </p>
            <Separator className="bg-amber-200/50 mb-8" />
            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-amber-500/60">
                <span>Operador</span>
                <span className="text-amber-800">{user?.email?.split('@')[0] || 'Usuário'}</span>
              </div>
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-amber-500/60">
                <span>Unidade</span>
                <span className="text-amber-800">{loja?.nome || 'Principal'}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Movimentação Dialog */}
      <Dialog open={isMovimentacaoOpen} onOpenChange={setIsMovimentacaoOpen}>
        <DialogContent className="max-w-md rounded-[32px] border-none shadow-2xl p-0 overflow-hidden">
          <form onSubmit={handleMovimentacao}>
            <DialogHeader className="p-8 pb-0">
              <DialogTitle className="text-2xl font-black text-slate-900">
                Registrar {movType === "sangria" ? "Sangria" : "Suprimento"}
              </DialogTitle>
              <DialogDescription className="font-bold text-slate-500">
                {movType === "sangria" 
                  ? "Retirada de dinheiro do caixa (ex: depósito, pagamento)." 
                  : "Entrada de dinheiro extra (ex: troco inicial)."}
              </DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Valor (R$)</label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-300">R$</div>
                  <Input 
                    required
                    value={movValor}
                    onChange={(e) => setMovValor(e.target.value)}
                    placeholder="0,00"
                    className="h-14 pl-12 bg-slate-50 border-none font-black text-xl rounded-2xl" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Motivo / Descrição</label>
                <Input 
                  required
                  value={movDesc}
                  onChange={(e) => setMovDesc(e.target.value)}
                  placeholder="Ex: Retirada para depósito"
                  className="h-14 bg-slate-50 border-none font-bold rounded-2xl" 
                />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50/50 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={() => setIsMovimentacaoOpen(false)} className="font-black text-slate-500">Cancelar</Button>
              <Button 
                type="submit" 
                disabled={movMutation.isPending}
                className={cn(
                  "font-black px-8 h-12 rounded-xl shadow-lg",
                  movType === "sangria" ? "bg-red-500 hover:bg-red-600 shadow-red-100" : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-100"
                )}
              >
                {movMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : `Confirmar ${movType}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
