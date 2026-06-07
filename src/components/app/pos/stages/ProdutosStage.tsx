import React, { useState } from 'react';
import { Search, Scan, Tag, ShoppingBag, Plus, Minus, X, ChevronRight, ChevronLeft, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface ProdutosStageProps {
  produtos: any[];
  cart: any[];
  setCart: (cart: any[]) => void;
  onContinue: () => void;
  onBack: () => void;
}

export const ProdutosStage: React.FC<ProdutosStageProps> = ({ 
  produtos, 
  cart, 
  setCart, 
  onContinue, 
  onBack 
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

  const filteredProdutos = produtos.filter(p => {
    const matchesSearch = p.nome.toLowerCase().includes(search.toLowerCase()) || (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()));
    const matchesCategory = categoryFilter ? p.categoria === categoryFilter : true;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(produtos.map(p => p.categoria).filter(Boolean)));

  const adicionarItem = (produto: any) => {
    const variante = produto.variantes?.[0]; // Simplificado por enquanto
    if (!variante || variante.estoque <= 0) {
      toast.error("Sem estoque disponível");
      return;
    }

    const existing = cart.find((i) => i.variante_id === variante.id);
    if (existing) {
      if (existing.quantidade + 1 > variante.estoque) {
        toast.error("Estoque insuficiente");
        return;
      }
      setCart(cart.map((i) => (i.variante_id === variante.id ? { ...i, quantidade: i.quantidade + 1 } : i)));
    } else {
      setCart([
        ...cart,
        {
          produto_id: produto.id,
          variante_id: variante.id,
          nome: produto.nome,
          variante_nome: variante.nome || 'Padrão',
          preco_unitario: produto.preco_venda,
          quantidade: 1,
          estoque: variante.estoque,
        },
      ]);
    }
  };

  const ajustarQtd = (variante_id: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.variante_id === variante_id) {
        const nova = item.quantidade + delta;
        if (nova > item.estoque) {
          toast.error("Estoque insuficiente");
          return item;
        }
        return { ...item, quantidade: Math.max(0, nova) };
      }
      return item;
    }).filter(i => i.quantidade > 0));
  };

  const removerItem = (variante_id: string) => {
    setCart(cart.filter(i => i.variante_id !== variante_id));
  };

  const subtotal = cart.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
      {/* Catálogo - Col 8 */}
      <div className="lg:col-span-8 flex flex-col gap-6 h-full">
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, SKU ou Código..."
              className="h-14 pl-12 bg-white border-none shadow-sm rounded-2xl text-lg font-semibold"
            />
          </div>
          <Button variant="outline" className="h-14 w-14 rounded-2xl bg-white border-none shadow-sm">
            <Scan className="w-6 h-6" />
          </Button>
        </div>

        <div className="flex gap-2 pb-2 overflow-x-auto no-scrollbar">
          <Button 
            variant={categoryFilter === null ? 'default' : 'outline'}
            onClick={() => setCategoryFilter(null)}
            className="rounded-full h-10 px-6 font-black text-[10px] uppercase tracking-widest"
          >
            Todos
          </Button>
          {categories.map(cat => (
            <Button
              key={cat}
              variant={categoryFilter === cat ? 'default' : 'outline'}
              onClick={() => setCategoryFilter(cat)}
              className="rounded-full h-10 px-6 font-black text-[10px] uppercase tracking-widest whitespace-nowrap"
            >
              {cat}
            </Button>
          ))}
        </div>

        <ScrollArea className="flex-1 pr-4">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredProdutos.map(p => {
              const estoqueTotal = p.variantes?.reduce((a: any, v: any) => a + v.estoque, 0) || 0;
              return (
                <Card 
                  key={p.id}
                  className={cn(
                    "cursor-pointer hover:border-blue-600 transition-all border-none shadow-sm bg-white overflow-hidden group",
                    estoqueTotal === 0 && "opacity-60 grayscale cursor-not-allowed"
                  )}
                  onClick={() => estoqueTotal > 0 && adicionarItem(p)}
                >
                  <div className="aspect-square bg-slate-50 flex items-center justify-center text-slate-200 relative overflow-hidden">
                    <Tag className="w-12 h-12" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors" />
                    {estoqueTotal > 0 && (
                       <Button size="icon" className="absolute bottom-2 right-2 rounded-xl bg-blue-600 shadow-lg scale-0 group-hover:scale-100 transition-transform">
                          <Plus className="w-4 h-4" />
                       </Button>
                    )}
                  </div>
                  <CardContent className="p-3">
                    <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mb-1">{p.categoria || 'Geral'}</p>
                    <h4 className="font-bold text-sm text-slate-900 line-clamp-2 min-h-[2.5rem]">{p.nome}</h4>
                    <div className="flex items-end justify-between mt-2">
                       <p className="text-base font-black text-slate-900">{brl(p.preco_venda)}</p>
                       <p className="text-[10px] font-bold text-slate-400">{estoqueTotal} un</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      </div>

      {/* Carrinho - Col 4 */}
      <div className="lg:col-span-4 flex flex-col h-full gap-4">
        <Card className="flex-1 flex flex-col border-none shadow-sm bg-white rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-slate-50 flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-[0.2em] text-slate-900 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-blue-600" /> Carrinho
            </h3>
            <Badge className="bg-blue-600 text-white rounded-lg">{cart.length} itens</Badge>
          </div>
          
          <ScrollArea className="flex-1 p-6">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-30 mt-12">
                <ShoppingBag className="w-12 h-12 mb-4" />
                <p className="text-xs font-black uppercase tracking-widest">Carrinho Vazio</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map(item => (
                  <div key={item.variante_id} className="group p-4 rounded-2xl bg-slate-50 border border-transparent hover:border-slate-100 hover:bg-white hover:shadow-lg hover:shadow-slate-100/50 transition-all">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white shadow-sm flex items-center justify-center text-slate-200">
                         <Tag className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h5 className="font-bold text-sm text-slate-900 truncate">{item.nome}</h5>
                          <button onClick={() => removerItem(item.variante_id)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                             <X className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mb-2">{item.variante_nome}</p>
                        <div className="flex items-center justify-between">
                           <div className="flex items-center bg-white rounded-lg border border-slate-100 p-0.5">
                              <button onClick={() => ajustarQtd(item.variante_id, -1)} className="w-6 h-6 rounded-md hover:bg-slate-50 flex items-center justify-center">
                                 <Minus className="w-3 h-3 text-slate-400" />
                              </button>
                              <span className="w-8 text-center text-xs font-black">{item.quantidade}</span>
                              <button onClick={() => ajustarQtd(item.variante_id, 1)} className="w-6 h-6 rounded-md hover:bg-slate-50 flex items-center justify-center">
                                 <Plus className="w-3 h-3 text-slate-400" />
                              </button>
                           </div>
                           <p className="font-black text-sm text-slate-900">{brl(item.preco_unitario * item.quantidade)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="p-8 bg-slate-950 text-white space-y-4">
             <div className="flex justify-between items-end">
                <div>
                   <p className="text-blue-400 text-[9px] font-black uppercase tracking-[0.3em] mb-1">Subtotal da Venda</p>
                   <h2 className="text-3xl font-black">{brl(subtotal)}</h2>
                </div>
             </div>
             <div className="grid grid-cols-2 gap-3 pt-2">
                <Button variant="ghost" onClick={onBack} className="text-white hover:bg-white/10 font-black text-[10px] uppercase tracking-widest gap-2">
                   <ChevronLeft className="w-4 h-4" /> Voltar
                </Button>
                <Button 
                  disabled={cart.length === 0}
                  onClick={onContinue}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-xl shadow-blue-600/20"
                >
                   Continuar <ChevronRight className="w-4 h-4" />
                </Button>
             </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
