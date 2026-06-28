/**
 * VENDY360-DOC — PDV — Etapa Carrinho
 * Arquivo: src/components/app/pos/stages/CarrinhoStage.tsx
 *
 * Itens selecionados, ajustes de quantidade, descontos e cálculo do total.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useState } from 'react';
import { IconShoppingCart, IconPlus, IconMinus, IconTrash, IconChevronRight, IconChevronLeft, IconReceipt, IconTicket, IconShieldCheck, IconUsers, IconX, IconPackage } from "@tabler/icons-react";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

interface CarrinhoStageProps {
  cart: any[];
  setCart: (cart: any[]) => void;
  descontoVenda: { tipo: 'percent' | 'reais'; valor: number };
  setDescontoVenda: (d: { tipo: 'percent' | 'reais'; valor: number }) => void;
  observacao: string;
  setObservacao: (v: string) => void;
  vendedoresSelecionados: any[];
  setVendedoresSelecionados: (v: any[]) => void;
  vendedoresDisponiveis: any[];
  subtotal: number;
  totalVenda: number;
  descontoVendaCents: number;
  onContinue: () => void;
  onBack: () => void;
}

const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

export const CarrinhoStage: React.FC<CarrinhoStageProps> = ({
  cart, setCart, descontoVenda, setDescontoVenda, observacao, setObservacao,
  vendedoresSelecionados, setVendedoresSelecionados, vendedoresDisponiveis,
  subtotal, totalVenda, descontoVendaCents, onContinue, onBack,
}) => {
  const [cupom, setCupom] = useState('');
  const [showVendedorPicker, setShowVendedorPicker] = useState(false);

  // Cálculo local para refletir desconto em tempo real
  const subtotalLocal = cart.reduce((acc, i) => {
    const bruto = i.preco_unitario * i.quantidade;
    const desc = i.desconto_tipo === 'percent'
      ? bruto * (i.desconto_valor || 0) / 100
      : (i.desconto_valor || 0) * 100;
    return acc + Math.max(0, bruto - desc);
  }, 0);
  const descontoVendaLocal = descontoVenda.tipo === 'percent'
    ? subtotalLocal * (descontoVenda.valor || 0) / 100
    : (descontoVenda.valor || 0) * 100;
  const totalLocal = Math.max(0, subtotalLocal - descontoVendaLocal);

  const ajustarQtd = (variante_id: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.variante_id === variante_id) {
        const nova = item.quantidade + delta;
        return { ...item, quantidade: Math.max(1, Math.min(nova, item.estoque || 999)) };
      }
      return item;
    }));
  };

  const removerItem = (variante_id: string) => setCart(cart.filter(i => i.variante_id !== variante_id));

  const setDescontoItem = (variante_id: string, tipo: 'percent' | 'reais', valor: number) => {
    setCart(cart.map(i => i.variante_id === variante_id ? { ...i, desconto_tipo: tipo, desconto_valor: valor } : i));
  };

  const calcTotalItem = (i: any) => {
    const bruto = i.preco_unitario * i.quantidade;
    const desc = i.desconto_tipo === 'percent' ? bruto * (i.desconto_valor || 0) / 100 : (i.desconto_valor || 0) * 100;
    return Math.max(0, bruto - desc);
  };

  const toggleVendedor = (v: any) => {
    if (vendedoresSelecionados.find(x => x.id === v.id)) {
      setVendedoresSelecionados(vendedoresSelecionados.filter(x => x.id !== v.id));
    } else {
      const totalAtual = vendedoresSelecionados.reduce((a, x) => a + (x.participacao || 0), 0);
      setVendedoresSelecionados([...vendedoresSelecionados, { ...v, participacao: Math.max(0, 100 - totalAtual) }]);
    }
  };

  return (
    <div className="h-full flex flex-col gap-3 min-h-0 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-3 flex-1 min-h-0">
        {/* LEFT - Tabela de itens */}
        <div className="bg-white rounded-3xl border border-slate-100 p-4 flex flex-col min-h-0">
          <div className="flex items-center gap-2 mb-0.5">
            <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold text-xs">3</div>
            <h2 className="text-base font-semibold text-slate-900">Carrinho</h2>
          </div>
          <p className="text-xs font-semibold text-slate-400 ml-8 mb-3">Revise os itens e finalize seu pedido</p>

          <div className="rounded-2xl border border-slate-100 overflow-hidden flex-1 flex flex-col min-h-0">
            <div className="grid grid-cols-[2fr_1fr_1fr_1.2fr_1fr_auto] gap-2 px-3 py-2 bg-slate-50/50 text-xs font-semibold uppercase tracking-widest text-slate-400">
              <span>Produto</span>
              <span className="text-center">Qtd</span>
              <span className="text-center">Unit.</span>
              <span className="text-center">Desconto</span>
              <span className="text-right">Total</span>
              <span></span>
            </div>

            <ScrollArea className="flex-1">
              <div className="divide-y divide-slate-50">
                {(cart.length > 0 ? cart : [{
                  variante_id: 'mock-1',
                  nome: 'Ácido Tranexamico',
                  sku: '7891234567891',
                  categoria: 'Skin Care',
                  quantidade: 1,
                  preco_unitario: 12990,
                  desconto_tipo: 'percent' as const,
                  desconto_valor: 0,
                  estoque: 99,
                }]).map(item => (
                  <div key={item.variante_id} className="grid grid-cols-[2fr_1fr_1fr_1.2fr_1fr_auto] gap-2 px-3 py-2.5 items-center">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center text-slate-300 shrink-0">
                        <IconPackage size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-xs text-slate-900 uppercase truncate">{item.nome}</p>
                        <p className="text-xs font-semibold text-slate-400">SKU: {item.sku || '—'}</p>
                        {item.categoria && (
                          <span className="inline-block mt-0.5 text-[8px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md">{item.categoria}</span>
                        )}
                      </div>
                    </div>



                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => ajustarQtd(item.variante_id, -1)} className="w-6 h-6 rounded-md bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-500">
                        <IconMinus size={12} />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold">{item.quantidade}</span>
                      <button onClick={() => ajustarQtd(item.variante_id, 1)} className="w-6 h-6 rounded-md bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-500">
                        <IconPlus size={12} />
                      </button>
                    </div>

                    <p className="text-center text-xs font-semibold text-slate-900">{brl(item.preco_unitario)}</p>

                    <div className="flex items-center gap-1">
                      <div className="flex bg-slate-50 rounded-md p-0.5">
                        <button
                          onClick={() => setDescontoItem(item.variante_id, 'percent', item.desconto_valor || 0)}
                          className={cn("px-1.5 py-0.5 rounded text-xs font-semibold", item.desconto_tipo === 'percent' ? "bg-blue-600 text-white" : "text-slate-500")}
                        >%</button>
                        <button
                          onClick={() => setDescontoItem(item.variante_id, 'reais', item.desconto_valor || 0)}
                          className={cn("px-1.5 py-0.5 rounded text-xs font-semibold", item.desconto_tipo === 'reais' ? "bg-blue-600 text-white" : "text-slate-500")}
                        >R$</button>
                      </div>
                      <Input
                        type="number"
                        value={item.desconto_valor || 0}
                        onChange={(e) => setDescontoItem(item.variante_id, item.desconto_tipo, parseFloat(e.target.value) || 0)}
                        className="h-7 text-center text-xs font-semibold border-slate-100 bg-white rounded-md"
                      />
                    </div>

                    <p className="text-right text-xs font-semibold text-blue-600">{brl(calcTotalItem(item))}</p>

                    <button onClick={() => removerItem(item.variante_id)} className="text-slate-300 hover:text-red-500">
                      <IconTrash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          <Button variant="outline" onClick={onBack} className="mt-3 h-9 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/30 text-blue-600 font-semibold text-xs gap-2 w-fit">
            <IconPlus className="w-3.5 h-3.5" /> Adicionar mais produtos
          </Button>

          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-slate-400 mr-1">
              <IconUsers size={12} /> Vendedor
            </div>
            {vendedoresSelecionados.map(v => (
              <span key={v.id} className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-600 rounded-full px-2.5 py-0.5 text-xs font-semibold">
                {v.nome}
                <button onClick={() => toggleVendedor(v)} className="text-blue-400 hover:text-blue-700">
                  <IconX size={12} />
                </button>
              </span>
            ))}
            <button
              onClick={() => setShowVendedorPicker(!showVendedorPicker)}
              className="inline-flex items-center gap-1.5 border border-dashed border-blue-200 text-blue-600 rounded-full px-2.5 py-0.5 text-xs font-semibold hover:bg-blue-50"
            >
              <IconPlus size={12} /> Adicionar
            </button>
            {showVendedorPicker && (
              <div className="w-full mt-2 flex flex-wrap gap-1.5">
                {vendedoresDisponiveis.map(v => {
                  const sel = vendedoresSelecionados.find(x => x.id === v.id);
                  return (
                    <button
                      key={v.id}
                      onClick={() => toggleVendedor(v)}
                      className={cn(
                        "text-xs font-semibold px-2.5 py-1 rounded-full border",
                        sel ? "border-blue-600 bg-blue-50 text-blue-600" : "border-slate-100 hover:border-slate-200 text-slate-700"
                      )}
                    >
                      {v.nome}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>


        {/* RIGHT - Resumo */}
        <div className="flex flex-col gap-3 min-h-0">
          <div className="bg-white rounded-3xl border border-slate-100 p-4">
            <div className="flex items-center gap-2 mb-3">
              <IconReceipt className="text-blue-600" size={16} />
              <h3 className="font-semibold text-sm text-slate-900">Resumo financeiro</h3>
            </div>

            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500">Subtotal</span>
              <span className="text-xs font-semibold text-slate-900">{brl(subtotalLocal)}</span>
            </div>

            <div className="rounded-2xl border border-slate-100 p-3 mb-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-600">Desconto da venda</span>
                <div className="flex items-center gap-2">
                  <div className="flex bg-slate-50 rounded-md p-0.5">
                    <button
                      onClick={() => setDescontoVenda({ ...descontoVenda, tipo: 'percent' })}
                      className={cn("px-1.5 py-0.5 rounded text-xs font-semibold", descontoVenda.tipo === 'percent' ? "bg-blue-600 text-white" : "text-slate-500")}
                    >%</button>
                    <button
                      onClick={() => setDescontoVenda({ ...descontoVenda, tipo: 'reais' })}
                      className={cn("px-1.5 py-0.5 rounded text-xs font-semibold", descontoVenda.tipo === 'reais' ? "bg-blue-600 text-white" : "text-slate-500")}
                    >R$</button>
                  </div>
                  <Input
                    type="number"
                    value={descontoVenda.valor}
                    onChange={(e) => setDescontoVenda({ ...descontoVenda, valor: parseFloat(e.target.value) || 0 })}
                    className="h-7 w-16 text-center text-xs font-semibold border-slate-100 bg-slate-50 rounded-md"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 p-3 mb-3">
              <div className="flex items-center gap-2 mb-1.5">
                <IconTicket className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-xs font-semibold text-slate-600">Cupom de desconto</span>
              </div>
              <div className="flex gap-2">
                <Input
                  value={cupom}
                  onChange={(e) => setCupom(e.target.value)}
                  placeholder="Código do cupom (opcional)"
                  className="h-8 bg-slate-50 border-none rounded-lg text-xs font-semibold"
                />
                <Button className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs">Aplicar</Button>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">Total final</span>
              <span className="text-xl font-semibold text-blue-600">{brl(totalLocal)}</span>
            </div>
          </div>

        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between bg-white rounded-3xl border border-slate-100 px-4 py-2.5">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={onBack} className="h-9 rounded-xl font-semibold text-xs gap-2">
            <IconChevronLeft className="w-3.5 h-3.5" /> Voltar
          </Button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{cart.length} {cart.length === 1 ? 'item' : 'itens'}</p>
            <p className="text-base font-semibold text-blue-600">{brl(totalLocal)}</p>
          </div>
        </div>
        <Button
          disabled={cart.length === 0}
          onClick={onContinue}
          className="h-9 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 font-semibold text-xs uppercase tracking-widest gap-2 shadow-lg shadow-blue-600/20"
        >
          Avançar <IconChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
};
