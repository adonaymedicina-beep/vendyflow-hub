/**
 * VENDY360-DOC — PDV — Etapa Vendedor
 * Arquivo: src/components/app/pos/stages/VendedoresStage.tsx
 *
 * Seleção do vendedor responsável pela venda (para comissão).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useState } from 'react';
import { IconUser, IconChevronRight, IconChevronLeft, IconPercentage, IconTarget, IconAward, IconUsers } from "@tabler/icons-react";
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface VendedoresStageProps {
  onContinue: () => void;
  onBack: () => void;
  vendedoresSelecionados: any[];
  setVendedoresSelecionados: (vendedores: any[]) => void;
  vendedoresDisponiveis: any[];
  totalVenda: number;
}

export const VendedoresStage: React.FC<VendedoresStageProps> = ({ 
  onContinue, 
  onBack,
  vendedoresSelecionados,
  setVendedoresSelecionados,
  vendedoresDisponiveis,
  totalVenda
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredVendedores = vendedoresDisponiveis.filter(v => 
    v.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleVendedor = (vendedor: any) => {
    const isSelected = vendedoresSelecionados.find(v => v.id === vendedor.id);
    if (isSelected) {
      setVendedoresSelecionados(vendedoresSelecionados.filter(v => v.id !== vendedor.id));
    } else {
      // Adiciona com percentual restante ou 100% se for o primeiro
      const totalAtual = vendedoresSelecionados.reduce((acc, v) => acc + v.participacao, 0);
      const participacao = Math.max(0, 100 - totalAtual);
      setVendedoresSelecionados([...vendedoresSelecionados, { ...vendedor, participacao }]);
    }
  };

  const updateParticipacao = (id: string, valor: number) => {
    setVendedoresSelecionados(vendedoresSelecionados.map(v => 
      v.id === id ? { ...v, participacao: valor } : v
    ));
  };

  const totalParticipacao = vendedoresSelecionados.reduce((acc, v) => acc + v.participacao, 0);

  const handleContinue = () => {
    if (vendedoresSelecionados.length === 0) {
      toast.error("Selecione pelo menos um vendedor");
      return;
    }
    if (totalParticipacao !== 100) {
      toast.error("A soma da participação deve ser 100%");
      return;
    }
    onContinue();
  };

  const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
      {/* Seleção de Vendedores */}
      <div className="lg:col-span-8 flex flex-col gap-6 h-full">
        <div className="flex items-center justify-between">
           <div>
              <h2 className="text-2xl font-semibold text-slate-900 flex items-center gap-3">
                 <IconUsers className="text-blue-600" size={32} /> Vendedores
              </h2>
              <p className="text-slate-500 font-semibold text-sm">Defina quem participará desta venda e suas comissões</p>
           </div>
           <Badge variant={totalParticipacao === 100 ? 'default' : 'destructive'} className="h-10 px-6 rounded-xl font-semibold text-xs uppercase tracking-widest">
              Total: {totalParticipacao}%
           </Badge>
        </div>

        <div className="flex gap-4">
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar vendedora por nome..."
            className="h-14 bg-white border-none shadow-sm rounded-2xl text-lg font-semibold"
          />
        </div>

        <ScrollArea className="flex-1 pr-4">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredVendedores.map(v => {
                 const isSelected = vendedoresSelecionados.find(vs => vs.id === v.id);
                 return (
                    <Card 
                      key={v.id} 
                      className={cn(
                        "cursor-pointer transition-all border shadow-none",
                        isSelected ? "border-blue-600 bg-blue-50/50" : "border-slate-100 bg-white hover:border-slate-200"
                      )}
                      onClick={() => toggleVendedor(v)}
                    >
                       <CardContent className="p-4 flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-slate-400 font-semibold">
                             {v.nome.charAt(0)}
                          </div>
                          <div className="flex-1">
                             <h4 className="font-semibold text-slate-900">{v.nome}</h4>
                             <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">{v.cargo || 'Vendedor'}</p>
                          </div>
                          {isSelected && (
                             <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center">
                                <IconChevronRight className="rotate-90" size={16} />
                             </div>
                          )}
                       </CardContent>
                    </Card>
                 );
              })}
           </div>
        </ScrollArea>
      </div>

      {/* Resumo de Participação */}
      <div className="lg:col-span-4 flex flex-col gap-6 h-full">
         <Card className="flex-1 flex flex-col border-none shadow-sm bg-white rounded-[2.5rem] overflow-hidden">
            <div className="p-8 border-b border-slate-50">
               <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900 mb-6">Participação na Venda</h3>
               <div className="space-y-6">
                  {vendedoresSelecionados.map(v => (
                     <div key={v.id} className="space-y-3">
                        <div className="flex justify-between items-center">
                           <span className="font-semibold text-sm text-slate-900">{v.nome}</span>
                           <div className="flex items-center gap-2 bg-slate-50 rounded-lg p-1 border border-slate-100">
                              <Input 
                                type="number" 
                                value={v.participacao}
                                onChange={(e) => updateParticipacao(v.id, parseInt(e.target.value) || 0)}
                                className="w-16 h-8 text-center font-semibold text-xs border-none bg-transparent"
                              />
                              <span className="text-xs font-semibold text-slate-400 pr-2">%</span>
                           </div>
                        </div>
                        <Progress value={v.participacao} className="h-2 bg-slate-100" />
                        <div className="flex justify-between text-xs font-semibold text-slate-400 uppercase tracking-widest">
                           <span>Comissão: {brl((totalVenda * 0.03 * (v.participacao / 100)))}</span>
                           <span>Vendido: {brl(totalVenda * (v.participacao / 100))}</span>
                        </div>
                     </div>
                  ))}

                  {vendedoresSelecionados.length === 0 && (
                     <div className="h-48 flex flex-col items-center justify-center text-center opacity-30">
                        <IconUsers className="mb-4" size={48} />
                        <p className="text-xs font-semibold uppercase tracking-widest">Nenhum vendedor selecionado</p>
                     </div>
                  )}
               </div>
            </div>

            <div className="mt-auto p-8 bg-slate-950 text-white space-y-6">
               <div className="space-y-4">
                  <div className="flex justify-between items-center px-1">
                     <span className="text-xs font-semibold uppercase tracking-widest text-white/30">Total em Comissões</span>
                     <span className="text-sm font-semibold text-emerald-400">{brl(totalVenda * 0.03)}</span>
                  </div>
                  <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
                     <p className="text-white/40 text-xs font-semibold uppercase tracking-widest mb-1">Total da Venda</p>
                     <p className="text-2xl font-semibold">{brl(totalVenda)}</p>
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-3">
                  <Button variant="ghost" onClick={onBack} className="text-white hover:bg-white/10 font-semibold text-xs uppercase tracking-widest gap-2">
                     <IconChevronLeft size={16} /> Voltar
                  </Button>
                  <Button 
                    onClick={handleContinue}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs uppercase tracking-widest gap-2 shadow-xl shadow-blue-600/20"
                  >
                     Continuar <IconChevronRight size={16} />
                  </Button>
               </div>
            </div>
         </Card>
      </div>
    </div>
  );
};
