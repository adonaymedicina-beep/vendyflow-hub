/**
 * VENDY360-DOC — PDV — Compre Junto
 * Arquivo: src/components/app/pos/stages/CompreJuntoStage.tsx
 *
 * Sugestões automáticas de upsell baseadas em regras configuradas.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React from "react";
import { Sparkles, Plus, ChevronRight, ChevronLeft, Target, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface CompreJuntoStageProps {
  onContinue: () => void;
  onBack: () => void;
  onAddItem: (produto: any) => void;
  suggestions: any[];
}

export const CompreJuntoStage: React.FC<CompreJuntoStageProps> = ({
  onContinue,
  onBack,
  onAddItem,
  suggestions,
}) => {
  const brl = (cents: number) =>
    `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

  return (
    <div className="flex flex-col h-full gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-blue-600 animate-pulse" /> Compre Junto
          </h2>
          <p className="text-slate-500 font-bold text-sm">
            Sugestões baseadas nos itens do carrinho para aumentar o ticket médio
          </p>
        </div>
        <div className="flex gap-4">
          <Button
            variant="outline"
            onClick={onBack}
            className="h-12 rounded-xl font-black text-xs uppercase tracking-widest gap-2"
          >
            <ChevronLeft className="w-4 h-4" /> Voltar
          </Button>
          <Button
            onClick={onContinue}
            className="h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-widest gap-2 shadow-lg shadow-blue-600/20"
          >
            Pular Etapa <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0">
        <div className="lg:col-span-8 flex flex-col h-full gap-6">
          <ScrollArea className="flex-1 pr-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {suggestions.map((p) => (
                <Card
                  key={p.id}
                  className="border-none shadow-sm bg-white overflow-hidden group hover:shadow-xl transition-all border border-transparent hover:border-blue-100"
                >
                  <CardContent className="p-0 flex h-48">
                    <div className="w-40 bg-slate-50 flex items-center justify-center text-slate-200">
                      <Sparkles className="w-12 h-12" />
                    </div>
                    <div className="flex-1 p-6 flex flex-col justify-between">
                      <div>
                        <Badge className="bg-blue-50 text-blue-600 border-none font-black text-[9px] uppercase tracking-widest mb-2">
                          Sugestão VIP
                        </Badge>
                        <h4 className="font-black text-slate-900 line-clamp-2">{p.nome}</h4>
                        <div className="flex items-center gap-4 mt-2">
                          <p className="text-lg font-black text-slate-900">{brl(p.preco_venda)}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            {p.estoque_total || 5} em estoque
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={() => onAddItem(p)}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-[10px] uppercase tracking-widest gap-2"
                      >
                        <Plus className="w-4 h-4" /> Adicionar ao Carrinho
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-6">
          <Card className="bg-slate-950 text-white rounded-[2.5rem] p-8 space-y-8 flex-1">
            <div>
              <p className="text-blue-400 text-[10px] font-black uppercase tracking-[0.3em] mb-4">
                Argumento de Venda
              </p>
              <div className="p-6 bg-white/5 rounded-2xl border border-white/10 italic text-slate-300 text-sm leading-relaxed">
                "Este item combina perfeitamente com os produtos que você escolheu. Além de ser uma
                tendência da coleção, ele ajuda a compor um look mais completo e sofisticado."
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-600/20 flex items-center justify-center text-blue-400">
                  <Target className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Aumento Estimado
                  </p>
                  <p className="text-xl font-black text-white">+R$ 145,00</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Lucro Adicional
                  </p>
                  <p className="text-xl font-black text-white">R$ 58,00</p>
                </div>
              </div>
            </div>

            <div className="pt-8 mt-auto">
              <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                Dica: Ofereça 5% de desconto se levar o kit completo
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
