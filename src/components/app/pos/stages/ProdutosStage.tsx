/**
 * VENDY360-DOC — PDV — Etapa Produtos
 * Arquivo: src/components/app/pos/stages/ProdutosStage.tsx
 *
 * Busca de produtos, leitura de código de barras e adição ao carrinho. Card inteiro é clicável.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Supabase).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useState } from "react";
import {
  Search,
  Scan,
  ShoppingBag,
  Plus,
  Heart,
  ChevronRight,
  ChevronLeft,
  Shirt,
  Sparkles,
  Package,
  Tag,
  Star,
  LayoutGrid,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { BarcodeScannerDialog } from "../BarcodeScannerDialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { useBuscaCodigo } from "@/hooks/use-busca-codigo";
import { bateBusca } from "@/lib/codigo-barras";

interface ProdutosStageProps {
  produtos: any[];
  cart: any[];
  setCart: (cart: any[]) => void;
  onContinue: () => void;
  onBack: () => void;
}

const brl = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

const categorias = [
  { key: null, label: "Todos", icon: LayoutGrid },
  { key: "Roupas", label: "Roupas", icon: Shirt },
  { key: "Skin Care", label: "Skin Care", icon: Sparkles },
  { key: "Acessórios", label: "Acessórios", icon: Package },
  { key: "Promoções", label: "Promoções", icon: Tag },
  { key: "Lançamentos", label: "Lançamentos", icon: Star },
];

export const ProdutosStage: React.FC<ProdutosStageProps> = ({
  produtos,
  cart,
  setCart,
  onContinue,
  onBack,
}) => {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [produtoVariacao, setProdutoVariacao] = useState<any | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  // Só 8 produtos na tela (4 no celular); a busca e as categorias mostram os demais.
  const isMobile = useIsMobile();

  const filteredProdutos = (produtos ?? []).filter((p) => {
    const matchesSearch = bateBusca(p, search);
    const matchesCategory = categoryFilter ? p.categoria === categoryFilter : true;
    return matchesSearch && matchesCategory;
  });

  const varianteLabel = (v: any) => {
    const partes = [v.cor, v.tamanho].filter(Boolean);
    if (partes.length) return partes.join(" • ");
    return v.nome || "Padrão";
  };

  const adicionarVariante = (produto: any, variante: any) => {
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
      setCart(
        cart.map((i) =>
          i.variante_id === variante.id ? { ...i, quantidade: i.quantidade + 1 } : i,
        ),
      );
    } else {
      setCart([
        ...cart,
        {
          produto_id: produto.id,
          variante_id: variante.id,
          nome: produto.nome,
          sku: produto.sku,
          categoria: produto.categoria,
          variante_nome: varianteLabel(variante),
          preco_unitario: produto.preco_venda,
          quantidade: 1,
          estoque: variante.estoque,
          desconto_tipo: "percent",
          desconto_valor: 0,
        },
      ]);
      toast.success(`${produto.nome} (${varianteLabel(variante)}) adicionado!`);
    }
  };

  const buscarCodigo = useBuscaCodigo();
  const lerCodigo = async (texto: string) => {
    const code = texto.trim();
    if (!code) return;
    try {
      const achou = await buscarCodigo(produtos ?? [], code);
      if (!achou) {
        if (filteredProdutos.length === 0)
          toast.error(`Nenhum produto ou código "${code}" encontrado`);
        return;
      }
      if (achou.variante) adicionarVariante(achou.produto, achou.variante);
      else adicionarItem(achou.produto);
      setSearch("");
    } catch {
      toast.error("Não foi possível consultar o código agora");
    }
  };

  const adicionarItem = (produto: any) => {
    const variantes = produto.variantes ?? [];
    if (variantes.length === 0) {
      toast.error("Sem variante de estoque cadastrada");
      return;
    }
    if (variantes.length > 1) {
      setProdutoVariacao(produto);
      return;
    }
    adicionarVariante(produto, variantes[0]);
  };

  const subtotal = cart.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 flex-1 min-h-0">
        {/* LEFT - Catálogo */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 flex flex-col min-h-0">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-sm">
              2
            </div>
            <h2 className="text-xl font-black text-slate-900">Produtos</h2>
          </div>
          <p className="text-sm font-semibold text-slate-400 ml-11 mb-5">
            Selecione os produtos para adicionar ao carrinho
          </p>

          <div className="flex gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void lerCodigo(search);
                  }
                }}
                placeholder="Buscar produto (código de barras, SKU, nome)..."
                className="h-12 pl-11 bg-slate-50 border-none rounded-xl font-semibold"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setScannerOpen(true)}
              title="Ler código de barras"
              className="h-12 w-12 rounded-xl bg-slate-50 border-none text-blue-600"
            >
              <Scan className="w-5 h-5" />
            </Button>
          </div>

          <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
            {categorias.map((cat) => {
              const active = categoryFilter === cat.key;
              const Icon = cat.icon;
              return (
                <button
                  key={cat.label}
                  onClick={() => setCategoryFilter(cat.key)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-2 px-4 h-10 rounded-xl font-black text-xs transition-all",
                    active
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100",
                  )}
                >
                  <Icon className="w-3.5 h-3.5" /> {cat.label}
                </button>
              );
            })}
          </div>

          <ScrollArea className="flex-1 -mr-2 pr-2">
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProdutos.slice(0, isMobile ? 4 : 8).map((p) => {
                const estoqueTotal = p.variantes?.reduce((a: any, v: any) => a + v.estoque, 0) || 0;
                return (
                  <div
                    key={p.id}
                    onClick={() => estoqueTotal > 0 && adicionarItem(p)}
                    className={cn(
                      "rounded-2xl border border-slate-100 bg-white overflow-hidden group hover:shadow-md hover:border-blue-200 transition-all",
                      estoqueTotal > 0 ? "cursor-pointer" : "cursor-not-allowed opacity-60",
                    )}
                  >
                    <div className="aspect-square bg-slate-100 flex items-center justify-center text-slate-300 relative">
                      <Package className="w-12 h-12" />
                      <button
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-blue-600 hover:bg-blue-50"
                      >
                        <Heart className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-3">
                      <div className="flex gap-1 flex-wrap mb-1.5">
                        <Badge className="bg-blue-50 text-blue-600 border-none font-black text-[9px] rounded-md">
                          {p.categoria || "Geral"}
                        </Badge>
                        {estoqueTotal > 5 && (
                          <Badge className="bg-emerald-50 text-emerald-600 border-none font-black text-[9px] rounded-md">
                            Mais vendidos
                          </Badge>
                        )}
                      </div>
                      <h4 className="font-black text-sm text-slate-900 uppercase line-clamp-1">
                        {p.nome}
                      </h4>
                      <p className="text-[10px] font-bold text-slate-400 mb-2">
                        SKU: {p.sku || "—"}
                      </p>
                      <p className="text-base font-black text-blue-600 mb-2">
                        {brl(p.preco_venda)}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-2 py-1.5 flex-1">
                          <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
                            Estoque
                          </span>
                          <span className="text-xs font-black text-slate-900">{estoqueTotal}</span>
                        </div>
                        <Button
                          size="icon"
                          disabled={estoqueTotal === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            adicionarItem(p);
                          }}
                          className="h-9 w-9 rounded-lg bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-600/20"
                        >
                          <ShoppingBag className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </div>

        {/* RIGHT - Itens adicionados */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 flex flex-col min-h-0">
          <div className="flex items-center gap-2 mb-5">
            <ShoppingBag className="w-5 h-5 text-blue-600" />
            <h3 className="font-black text-slate-900">Itens adicionados</h3>
          </div>

          <ScrollArea className="flex-1 -mr-2 pr-2">
            {cart.length === 0 ? (
              <div className="border-2 border-dashed border-slate-100 rounded-2xl p-8 flex flex-col items-center justify-center text-center text-slate-300 min-h-[160px]">
                <ShoppingBag className="w-10 h-10 mb-3" />
                <p className="text-sm font-bold text-slate-400">Nenhum item no carrinho.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map((item) => (
                  <div
                    key={item.variante_id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-100"
                  >
                    <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-300">
                      <Package className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-black text-slate-900 truncate">{item.nome}</p>
                      <p className="text-[10px] font-bold text-slate-400">
                        {item.quantidade}x {brl(item.preco_unitario)}
                      </p>
                    </div>
                    <p className="text-xs font-black text-blue-600">
                      {brl(item.preco_unitario * item.quantidade)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="border-t border-slate-100 pt-4 mt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400">
                Subtotal ({cart.length} itens)
              </span>
              <span className="text-2xl font-black text-blue-600">{brl(subtotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between bg-white rounded-3xl border border-slate-100 p-4">
        <Button
          variant="outline"
          onClick={onBack}
          className="h-12 rounded-xl font-black text-xs gap-2"
        >
          <ChevronLeft className="w-4 h-4" /> Voltar
        </Button>
        <Button
          disabled={cart.length === 0}
          onClick={onContinue}
          className="h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-xs uppercase tracking-widest gap-2 shadow-lg shadow-blue-600/20"
        >
          Continuar <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Modal seleção de variação */}
      <Dialog open={!!produtoVariacao} onOpenChange={(o) => !o && setProdutoVariacao(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-black">{produtoVariacao?.nome}</DialogTitle>
            <DialogDescription>Escolha a variação para adicionar ao carrinho</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[60vh] overflow-y-auto">
            {(produtoVariacao?.variantes ?? []).map((v: any) => {
              const sem = v.estoque <= 0;
              return (
                <button
                  key={v.id}
                  disabled={sem}
                  onClick={() => {
                    adicionarVariante(produtoVariacao, v);
                    setProdutoVariacao(null);
                  }}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all",
                    sem
                      ? "border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed"
                      : "border-slate-200 hover:border-blue-500 hover:bg-blue-50 cursor-pointer",
                  )}
                >
                  <p className="text-xs font-black text-slate-900 uppercase truncate">
                    {varianteLabel(v)}
                  </p>
                  <p
                    className={cn(
                      "text-[10px] font-bold mt-1",
                      sem ? "text-red-500" : "text-slate-500",
                    )}
                  >
                    {sem ? "Sem estoque" : `${v.estoque} em estoque`}
                  </p>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <BarcodeScannerDialog
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        produtos={produtos ?? []}
        onMatch={(p, v) => (v ? adicionarVariante(p, v) : adicionarItem(p))}
      />
    </div>
  );
};
