import React from 'react';
import { CheckCircle2, Receipt, Share2, FileText, Printer, ChevronLeft, ShoppingBag, TrendingUp, Award, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

interface FinalizacaoStageProps {
  venda: any;
  onFinish: () => void;
  onBack: () => void;
  loading: boolean;
}

export const FinalizacaoStage: React.FC<FinalizacaoStageProps> = ({ 
  venda, 
  onFinish, 
  onBack,
  loading 
}) => {
  const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

  const subtotal = venda.cart.reduce((acc: number, i: any) => acc + i.preco_unitario * i.quantidade, 0);
  const total = subtotal; // Simplificado sem descontos por enquanto no resumo

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full overflow-hidden">
      {/* Conferência de Itens */}
      <div className="lg:col-span-8 flex flex-col gap-6 h-full min-h-0">
         <div className="flex items-center justify-between">
            <div>
               <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" /> Conferência Final
               </h2>
               <p className="text-slate-500 font-bold text-sm">Revise os detalhes da venda antes de finalizar</p>
            </div>
         </div>

         <ScrollArea className="flex-1 pr-4">
            <div className="space-y-6">
               <Card className="border-none shadow-sm bg-white rounded-3xl p-8">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-6 flex items-center gap-2">
                     <ShoppingBag className="w-4 h-4" /> Produtos no Carrinho
                  </h3>
                  <div className="space-y-4">
                     {venda.cart.map((item: any) => (
                        <div key={item.variante_id} className="flex justify-between items-center py-2 border-b border-slate-50 last:border-none">
                           <div className="flex gap-4">
                              <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-300">
                                 <ShoppingBag className="w-5 h-5" />
                              </div>
                              <div>
                                 <p className="font-bold text-sm text-slate-900">{item.nome}</p>
                                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">{item.quantidade}x {item.variante_nome}</p>
                              </div>
                           </div>
                           <p className="font-black text-sm text-slate-900">{brl(item.preco_unitario * item.quantidade)}</p>
                        </div>
                     ))}
                  </div>
               </Card>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="border-none shadow-sm bg-white rounded-3xl p-8">
                     <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-6">Pagamentos</h3>
                     <div className="space-y-3">
                        {venda.pagamentos.map((p: any, i: number) => (
                           <div key={i} className="flex justify-between items-center text-sm font-bold">
                              <span className="uppercase text-slate-500">{p.forma_pagamento.replace('_', ' ')}</span>
                              <span className="text-slate-900">{brl(p.valor)}</span>
                           </div>
                        ))}
                     </div>
                  </Card>
                  
                  <Card className="border-none shadow-sm bg-white rounded-3xl p-8">
                     <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-6">Vendedores</h3>
                     <div className="space-y-3">
                        {venda.vendedores.map((v: any) => (
                           <div key={v.id} className="flex justify-between items-center text-sm font-bold">
                              <span className="text-slate-500">{v.nome}</span>
                              <Badge variant="outline" className="rounded-lg">{v.participacao}%</Badge>
                           </div>
                        ))}
                     </div>
                  </Card>
               </div>
            </div>
         </ScrollArea>
      </div>

      {/* Resumo Financeiro e Ações */}
      <div className="lg:col-span-4 flex flex-col gap-6 h-full">
         <div className="flex-1 flex flex-col gap-4">
            <Card className="bg-slate-950 text-white rounded-[2.5rem] p-8 space-y-8">
               <div className="space-y-1">
                  <p className="text-blue-400 text-[10px] font-black uppercase tracking-[0.3em]">Total da Venda</p>
                  <h2 className="text-4xl font-black">{brl(total)}</h2>
               </div>

               <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                     <p className="text-white/40 text-[9px] font-black uppercase tracking-widest mb-1">Lucro Est.</p>
                     <p className="text-sm font-black text-emerald-400">R$ 189,50</p>
                  </div>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                     <p className="text-white/40 text-[9px] font-black uppercase tracking-widest mb-1">Margem</p>
                     <p className="text-sm font-black text-blue-400">42%</p>
                  </div>
               </div>

               <div className="space-y-4 pt-4 border-t border-white/5">
                  <div className="flex justify-between items-center">
                     <div className="flex items-center gap-2 text-white/50">
                        <Award className="w-4 h-4" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Pontos Fidelidade</span>
                     </div>
                     <span className="text-sm font-black text-amber-400">+{Math.floor(total / 100)} pts</span>
                  </div>
                  <div className="flex justify-between items-center">
                     <div className="flex items-center gap-2 text-white/50">
                        <Target className="w-4 h-4" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Comissão Gerada</span>
                     </div>
                     <span className="text-sm font-black text-white">{brl(total * 0.03)}</span>
                  </div>
               </div>
            </Card>

            <div className="grid grid-cols-2 gap-3">
               <Button variant="outline" className="h-14 rounded-2xl border-slate-100 bg-white font-black text-[10px] uppercase tracking-widest gap-2">
                  <Printer className="w-4 h-4" /> Imprimir
               </Button>
               <Button variant="outline" className="h-14 rounded-2xl border-slate-100 bg-white font-black text-[10px] uppercase tracking-widest gap-2">
                  <Share2 className="w-4 h-4" /> WhatsApp
               </Button>
            </div>

            <Button 
              disabled={loading}
              onClick={onFinish}
              className="h-20 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg uppercase tracking-widest shadow-2xl shadow-blue-600/20 gap-3"
            >
               {loading ? "PROCESSANDO..." : "FINALIZAR VENDA"}
            </Button>
            
            <Button variant="ghost" onClick={onBack} disabled={loading} className="font-black text-[10px] uppercase tracking-widest text-slate-400">
               <ChevronLeft className="w-4 h-4 mr-1" /> Voltar para pagamentos
            </Button>
         </div>
      </div>
    </div>
  );
};
