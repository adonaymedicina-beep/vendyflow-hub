import React, { useState, useEffect } from 'react';
import { QrCode, Banknote, CreditCard, FileText, Wallet, ChevronRight, ChevronLeft, Plus, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface PagamentoStageProps {
  totalVenda: number;
  pagamentos: any[];
  setPagamentos: (pagamentos: any[]) => void;
  onContinue: () => void;
  onBack: () => void;
  cliente: any | null;
  taxas: any[];
}

export const PagamentoStage: React.FC<PagamentoStageProps> = ({ 
  totalVenda, 
  pagamentos, 
  setPagamentos, 
  onContinue, 
  onBack,
  cliente,
  taxas
}) => {
  const [forma, setForma] = useState<string>("pix");
  const [valorInput, setValorInput] = useState("");
  const [parcelas, setParcelas] = useState(1);
  const [maquininhaId, setMaquininhaId] = useState("");

  const totalPago = pagamentos.reduce((acc, p) => acc + p.valor, 0);
  const faltante = Math.max(0, totalVenda - totalPago);

  useEffect(() => {
    setValorInput((faltante / 100).toFixed(2));
  }, [faltante]);

  const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

  const adicionarPagamento = () => {
    const valorNum = Math.round(parseFloat(valorInput.replace(",", ".")) * 100);
    if (valorNum <= 0) return;

    const novo = {
      forma_pagamento: forma,
      valor: Math.min(valorNum, faltante + (forma === 'dinheiro' ? 1000000 : 0)),
      parcelas: (forma === 'credito' || forma === 'crediario') ? parcelas : 1,
      taxa_id: maquininhaId
    };

    setPagamentos([...pagamentos, novo]);
  };

  const removerPagamento = (idx: number) => {
    setPagamentos(pagamentos.filter((_, i) => i !== idx));
  };

  const opcoes = [
    { key: "pix", label: "PIX", icon: QrCode, cor: "text-blue-600" },
    { key: "dinheiro", label: "Dinheiro", icon: Banknote, cor: "text-emerald-500" },
    { key: "debito", label: "Débito", icon: CreditCard, cor: "text-cyan-600" },
    { key: "credito", label: "Crédito", icon: CreditCard, cor: "text-purple-600" },
    { key: "crediario", label: "Crediário", icon: FileText, cor: "text-amber-600" },
    { key: "credito_carteira", label: "Carteira", icon: Wallet, cor: "text-indigo-600" },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
      <div className="lg:col-span-8 space-y-6 flex flex-col h-full">
         <div className="flex items-center justify-between">
            <div>
               <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                  <CreditCard className="w-8 h-8 text-blue-600" /> Pagamento
               </h2>
               <p className="text-slate-500 font-bold text-sm">Selecione as formas de pagamento para esta venda</p>
            </div>
            <div className="bg-slate-900 text-white px-6 py-3 rounded-2xl flex flex-col items-end">
               <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Restante</span>
               <span className="text-xl font-black">{brl(faltante)}</span>
            </div>
         </div>

         <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {opcoes.map(o => (
               <button
                  key={o.key}
                  onClick={() => setForma(o.key)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all",
                    forma === o.key ? "border-blue-600 bg-blue-50 shadow-sm" : "border-slate-100 hover:border-slate-200 bg-white"
                  )}
               >
                  <o.icon className={cn("w-6 h-6", o.cor)} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">{o.label}</span>
               </button>
            ))}
         </div>

         <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-sm space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Valor a lançar</Label>
                  <Input 
                    type="number" 
                    value={valorInput}
                    onChange={(e) => setValorInput(e.target.value)}
                    className="h-14 text-2xl font-black bg-slate-50 border-none shadow-inner rounded-2xl"
                  />
               </div>
               
               {(forma === 'credito' || forma === 'crediario') && (
                  <div className="space-y-2">
                     <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Parcelamento</Label>
                     <Select value={String(parcelas)} onValueChange={(v) => setParcelas(parseInt(v))}>
                        <SelectTrigger className="h-14 font-black rounded-2xl bg-slate-50 border-none">
                           <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                           {[1,2,3,4,5,6,10,12].map(n => <SelectItem key={n} value={String(n)}>{n}x</SelectItem>)}
                        </SelectContent>
                     </Select>
                  </div>
               )}
            </div>

            <Button 
              onClick={adicionarPagamento}
              disabled={faltante === 0}
              className="w-full h-16 bg-slate-950 hover:bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-slate-950/20 gap-3"
            >
               <Plus className="w-5 h-5" /> Adicionar Pagamento
            </Button>
         </div>
      </div>

      <div className="lg:col-span-4 flex flex-col h-full gap-4">
         <Card className="flex-1 flex flex-col border-none shadow-sm bg-white rounded-[2.5rem] overflow-hidden">
            <div className="p-8 border-b border-slate-50">
               <h3 className="text-sm font-black uppercase tracking-[0.2em] text-slate-900">Lançamentos</h3>
            </div>
            
            <ScrollArea className="flex-1 p-6">
               <div className="space-y-3">
                  {pagamentos.map((p, i) => (
                     <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-transparent hover:border-slate-100 transition-all group">
                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-slate-400">
                              <CreditCard className="w-5 h-5" />
                           </div>
                           <div>
                              <p className="text-xs font-black text-slate-900 uppercase tracking-widest">{p.forma_pagamento.replace('_', ' ')}</p>
                              <p className="text-[10px] font-bold text-slate-400 uppercase">{p.parcelas}x</p>
                           </div>
                        </div>
                        <div className="flex items-center gap-4">
                           <span className="font-black text-sm text-slate-900">{brl(p.valor)}</span>
                           <button onClick={() => removerPagamento(i)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                              <X className="w-4 h-4" />
                           </button>
                        </div>
                     </div>
                  ))}
                  
                  {pagamentos.length === 0 && (
                     <div className="h-48 flex flex-col items-center justify-center text-center opacity-30">
                        <Banknote className="w-12 h-12 mb-4" />
                        <p className="text-xs font-black uppercase tracking-widest">Nenhum pagamento lançado</p>
                     </div>
                  )}
               </div>
            </ScrollArea>

            <div className="p-8 bg-slate-950 text-white space-y-6">
               <div className="flex justify-between items-center">
                  <p className="text-blue-400 text-[10px] font-black uppercase tracking-[0.3em]">Total Pago</p>
                  <p className="text-3xl font-black">{brl(totalPago)}</p>
               </div>
               
               <div className="grid grid-cols-2 gap-3">
                  <Button variant="ghost" onClick={onBack} className="text-white hover:bg-white/10 font-black text-[10px] uppercase tracking-widest gap-2">
                     <ChevronLeft className="w-4 h-4" /> Voltar
                  </Button>
                  <Button 
                    disabled={totalPago < totalVenda}
                    onClick={onContinue}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-xl shadow-blue-600/20"
                  >
                     Confirmar <ChevronRight className="w-4 h-4" />
                  </Button>
               </div>
            </div>
         </Card>
      </div>
    </div>
  );
};
