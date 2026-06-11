import React, { useState } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, ChevronRight, ChevronLeft, Receipt, Ticket, ShieldCheck, Users, X, Package } from 'lucide-react';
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
    <div className="h-full flex flex-col gap-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 flex-1 min-h-0">
        {/* LEFT - Tabela de itens */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 flex flex-col min-h-0">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-sm">3</div>
            <h2 className="text-xl font-black text-slate-900">Carrinho</h2>
          </div>
          <p className="text-sm font-semibold text-slate-400 ml-11 mb-5">Revise os itens e finalize seu pedido</p>

          <div className="rounded-2xl border border-slate-100 overflow-hidden flex-1 flex flex-col min-h-0">
            <div className="grid grid-cols-[2fr_1fr_1fr_1.2fr_1fr_auto] gap-2 px-4 py-3 bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-400">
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
                  <div key={item.variante_id} className="grid grid-cols-[2fr_1fr_1fr_1.2fr_1fr_auto] gap-2 px-4 py-4 items-center">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-300 shrink-0">
                        <Package className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-black text-sm text-slate-900 uppercase truncate">{item.nome}</p>
                        <p className="text-[10px] font-bold text-slate-400">SKU: {item.sku || '—'}</p>
                        {item.categoria && (
                          <span className="inline-block mt-1 text-[9px] font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md">{item.categoria}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => ajustarQtd(item.variante_id, -1)} className="w-7 h-7 rounded-md bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-500">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-black">{item.quantidade}</span>
                      <button onClick={() => ajustarQtd(item.variante_id, 1)} className="w-7 h-7 rounded-md bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-500">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-center text-sm font-black text-slate-900">{brl(item.preco_unitario)}</p>

                    <div className="flex items-center gap-1">
                      <div className="flex bg-slate-50 rounded-md p-0.5">
                        <button
                          onClick={() => setDescontoItem(item.variante_id, 'percent', item.desconto_valor || 0)}
                          className={cn("px-2 py-1 rounded text-[10px] font-black", item.desconto_tipo === 'percent' ? "bg-blue-600 text-white" : "text-slate-500")}
                        >%</button>
                        <button
                          onClick={() => setDescontoItem(item.variante_id, 'reais', item.desconto_valor || 0)}
                          className={cn("px-2 py-1 rounded text-[10px] font-black", item.desconto_tipo === 'reais' ? "bg-blue-600 text-white" : "text-slate-500")}
                        >R$</button>
                      </div>
                      <Input
                        type="number"
                        value={item.desconto_valor || 0}
                        onChange={(e) => setDescontoItem(item.variante_id, item.desconto_tipo, parseFloat(e.target.value) || 0)}
                        className="h-8 text-center text-xs font-black border-slate-100 bg-white rounded-md"
                      />
                    </div>

                    <p className="text-right text-sm font-black text-blue-600">{brl(calcTotalItem(item))}</p>

                    <button onClick={() => removerItem(item.variante_id)} className="text-slate-300 hover:text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          <Button variant="outline" onClick={onBack} className="mt-4 h-12 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/30 text-blue-600 font-black text-xs gap-2 w-fit">
            <Plus className="w-4 h-4" /> Adicionar mais produtos
          </Button>

          <div className="mt-5">
            <label className="text-xs font-black text-slate-600">Observação do pedido</label>
            <Textarea
              value={observacao}
              onChange={(e) => setObservacao(e.target.value.slice(0, 300))}
              placeholder="Adicionar observação sobre o pedido..."
              className="mt-2 min-h-[80px] resize-none bg-slate-50/50 border-slate-100 rounded-2xl text-sm font-semibold"
            />
            <p className="text-right text-[10px] font-bold text-slate-400 mt-1">{observacao.length}/300</p>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-100 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-black text-slate-600">Vendedor(es)</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {vendedoresSelecionados.map(v => (
                <span key={v.id} className="inline-flex items-center gap-2 bg-blue-50 text-blue-600 rounded-full px-3 py-1.5 text-xs font-black">
                  {v.nome}
                  <button onClick={() => toggleVendedor(v)} className="text-blue-400 hover:text-blue-700">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <button
                onClick={() => setShowVendedorPicker(!showVendedorPicker)}
                className="inline-flex items-center gap-2 border-2 border-dashed border-blue-200 text-blue-600 rounded-full px-3 py-1.5 text-xs font-black hover:bg-blue-50"
              >
                <Plus className="w-3 h-3" /> Adicionar vendedor
              </button>
            </div>
            {showVendedorPicker && (
              <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2">
                {vendedoresDisponiveis.map(v => {
                  const sel = vendedoresSelecionados.find(x => x.id === v.id);
                  return (
                    <button
                      key={v.id}
                      onClick={() => toggleVendedor(v)}
                      className={cn(
                        "text-xs font-black px-3 py-2 rounded-xl border text-left",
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
        <div className="flex flex-col gap-4 min-h-0">
          <div className="bg-white rounded-3xl border border-slate-100 p-6">
            <div className="flex items-center gap-2 mb-5">
              <Receipt className="w-5 h-5 text-blue-600" />
              <h3 className="font-black text-slate-900">Resumo financeiro</h3>
            </div>

            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-bold text-slate-500">Subtotal</span>
              <span className="text-sm font-black text-slate-900">{brl(subtotal)}</span>
            </div>

            <div className="rounded-2xl border border-slate-100 p-4 mb-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-black text-slate-600">Desconto da venda</span>
                <div className="flex items-center gap-2">
                  <div className="flex bg-slate-50 rounded-md p-0.5">
                    <button
                      onClick={() => setDescontoVenda({ ...descontoVenda, tipo: 'percent' })}
                      className={cn("px-2 py-1 rounded text-[10px] font-black", descontoVenda.tipo === 'percent' ? "bg-blue-600 text-white" : "text-slate-500")}
                    >%</button>
                    <button
                      onClick={() => setDescontoVenda({ ...descontoVenda, tipo: 'reais' })}
                      className={cn("px-2 py-1 rounded text-[10px] font-black", descontoVenda.tipo === 'reais' ? "bg-blue-600 text-white" : "text-slate-500")}
                    >R$</button>
                  </div>
                  <Input
                    type="number"
                    value={descontoVenda.valor}
                    onChange={(e) => setDescontoVenda({ ...descontoVenda, valor: parseFloat(e.target.value) || 0 })}
                    className="h-8 w-20 text-center text-xs font-black border-slate-100 bg-slate-50 rounded-md"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 p-4 mb-5">
              <div className="flex items-center gap-2 mb-2">
                <Ticket className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-black text-slate-600">Cupom de desconto</span>
              </div>
              <div className="flex gap-2">
                <Input
                  value={cupom}
                  onChange={(e) => setCupom(e.target.value)}
                  placeholder="Código do cupom (opcional)"
                  className="h-10 bg-slate-50 border-none rounded-lg text-xs font-semibold"
                />
                <Button className="h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-black text-xs">Aplicar</Button>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 flex items-center justify-between">
              <span className="text-base font-black text-slate-900">Total final</span>
              <span className="text-2xl font-black text-blue-600">{brl(totalVenda)}</span>
            </div>
          </div>

          <div className="bg-blue-50/50 rounded-3xl border border-blue-100 p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-blue-600 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black text-slate-900">Compra 100% segura</p>
              <p className="text-[11px] font-semibold text-slate-500">Seus dados estão protegidos e sua compra é segura.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between bg-white rounded-3xl border border-slate-100 p-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={onBack} className="h-12 rounded-xl font-black text-xs gap-2">
            <ChevronLeft className="w-4 h-4" /> Voltar
          </Button>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{cart.length} {cart.length === 1 ? 'item' : 'itens'}</p>
            <p className="text-lg font-black text-blue-600">{brl(totalVenda)}</p>
          </div>
        </div>
        <Button
          disabled={cart.length === 0}
          onClick={onContinue}
          className="h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-xs uppercase tracking-widest gap-2 shadow-lg shadow-blue-600/20"
        >
          Avançar <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
