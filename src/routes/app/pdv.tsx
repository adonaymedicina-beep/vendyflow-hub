import { createFileRoute } from "@tanstack/react-router";
import { 
  Search, 
  ShoppingCart, 
  User, 
  Tag, 
  Trash2, 
  Plus, 
  Minus, 
  CreditCard, 
  QrCode, 
  Banknote,
  Percent,
  ChevronRight,
  Loader2,
  Scan
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/pdv")({
  component: PDV,
});

interface Product {
  id: string;
  nome: string;
  preco_venda: number;
  categoria: string;
  estoque: number;
}

const mockProducts: Product[] = [
  { id: "1", nome: "Vestido Midi Floral", preco_venda: 18990, categoria: "Vestidos", estoque: 12 },
  { id: "2", nome: "Calça Jeans Slim", preco_venda: 12990, categoria: "Calças", estoque: 8 },
  { id: "3", nome: "Blusa Seda Off White", preco_venda: 8990, categoria: "Blusas", estoque: 15 },
  { id: "4", nome: "Bolsa Couro Legítimo", preco_venda: 34990, categoria: "Acessórios", estoque: 4 },
];

interface CartItem extends Product {
  quantity: number;
}

function PDV() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const subtotal = cart.reduce((acc, item) => acc + (item.preco_venda * item.quantity), 0);
  const discount = 0;
  const total = subtotal - discount;

  const addToCart = (product: Product) => {
    const existing = cart.find(i => i.id === product.id);
    if (existing) {
      setCart(cart.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(cart.map(i => {
      if (i.id === id) {
        const newQty = Math.max(1, i.quantity + delta);
        return { ...i, quantity: newQty };
      }
      return i;
    }));
  };

  const removeItem = (id: string) => {
    setCart(cart.filter(i => i.id !== id));
  };

  const handleFinalize = () => {
    if (cart.length === 0) return toast.error("Carrinho vazio");
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setCart([]);
      toast.success("Venda finalizada com sucesso!");
    }, 1500);
  };

  return (
    <div className="h-[calc(100vh-120px)] flex gap-8 animate-in fade-in duration-500">
      {/* Esquerda - Busca e Produtos */}
      <div className="flex-1 flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar produto por nome, SKU ou bipar código..." 
              className="pl-12 h-14 bg-white border-none shadow-sm font-bold text-lg rounded-2xl"
            />
          </div>
          <Button size="icon" variant="outline" className="h-14 w-14 rounded-2xl border-none shadow-sm bg-white">
            <Scan className="w-6 h-6" />
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
            {mockProducts.map((p) => (
              <Card 
                key={p.id} 
                className="cursor-pointer hover:border-blue-600 transition-all border-none shadow-sm bg-white overflow-hidden group"
                onClick={() => addToCart(p)}
              >
                <div className="aspect-square bg-slate-100 flex items-center justify-center text-slate-300">
                  <Tag className="w-12 h-12" />
                </div>
                <CardContent className="p-4">
                  <Badge variant="secondary" className="mb-2 text-[10px] uppercase font-black tracking-widest bg-blue-50 text-blue-600">
                    {p.categoria}
                  </Badge>
                  <h3 className="font-bold text-slate-900 mb-1 group-hover:text-blue-600">{p.nome}</h3>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-lg font-black text-slate-900">R$ {(p.preco_venda / 100).toFixed(2)}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{p.estoque} em estoque</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Direita - Checkout */}
      <div className="w-[450px] flex flex-col gap-6">
        <Card className="flex-1 border-none shadow-sm bg-white rounded-3xl overflow-hidden flex flex-col">
          <CardHeader className="bg-slate-900 text-white p-6">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-black flex items-center gap-2">
                <ShoppingCart className="w-6 h-6" />
                Carrinho
              </CardTitle>
              <Badge className="bg-blue-600 hover:bg-blue-700 font-bold border-none">{cart.length} itens</Badge>
            </div>
          </CardHeader>
          
          <CardContent className="flex-1 p-0 flex flex-col">
            <ScrollArea className="flex-1 p-6">
              {cart.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-slate-400 gap-4">
                  <ShoppingCart className="w-12 h-12 opacity-20" />
                  <p className="font-bold text-sm uppercase tracking-widest">Carrinho vazio</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {cart.map((item) => (
                    <div key={item.id} className="flex gap-4">
                      <div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center text-slate-300 flex-shrink-0">
                        <Tag className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <h4 className="font-bold text-sm text-slate-900 leading-tight">{item.nome}</h4>
                          <button onClick={() => removeItem(item.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center gap-2">
                            <button onClick={() => updateQuantity(item.id, -1)} className="w-6 h-6 rounded-lg bg-slate-50 flex items-center justify-center text-slate-500 hover:bg-slate-100">
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-sm font-black w-6 text-center">{item.quantity}</span>
                            <button onClick={() => updateQuantity(item.id, 1)} className="w-6 h-6 rounded-lg bg-slate-50 flex items-center justify-center text-slate-500 hover:bg-slate-100">
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="text-sm font-black text-slate-900">R$ {(item.preco_venda * item.quantity / 100).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-4">
              <Button variant="ghost" className="w-full justify-between h-12 rounded-xl text-slate-500 font-bold hover:bg-white">
                <div className="flex items-center gap-2 italic">
                  <User className="w-4 h-4" /> Selecionar Cliente
                </div>
                <ChevronRight className="w-4 h-4" />
              </Button>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-bold text-slate-500">
                  <span>Subtotal</span>
                  <span>R$ {(subtotal / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-blue-600">
                  <div className="flex items-center gap-1"><Percent className="w-3 h-3" /> Desconto</div>
                  <span>- R$ 0,00</span>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between items-end">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Total a Pagar</span>
                  <span className="text-3xl font-black text-slate-900 leading-none">R$ {(total / 100).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 grid grid-cols-3 gap-3">
            <Button variant="outline" className="h-16 flex-col gap-1 rounded-2xl font-black text-[10px] uppercase border-none shadow-sm bg-white hover:bg-blue-50 hover:text-blue-600 group transition-all">
              <Banknote className="w-5 h-5 text-emerald-500 group-hover:scale-110 transition-transform" />
              Dinheiro
            </Button>
            <Button variant="outline" className="h-16 flex-col gap-1 rounded-2xl font-black text-[10px] uppercase border-none shadow-sm bg-white hover:bg-blue-50 hover:text-blue-600 group transition-all">
              <QrCode className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
              PIX
            </Button>
            <Button variant="outline" className="h-16 flex-col gap-1 rounded-2xl font-black text-[10px] uppercase border-none shadow-sm bg-white hover:bg-blue-50 hover:text-blue-600 group transition-all">
              <CreditCard className="w-5 h-5 text-purple-600 group-hover:scale-110 transition-transform" />
              Cartão
            </Button>
          </div>
          <Button 
            disabled={loading}
            onClick={handleFinalize}
            className="col-span-2 h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg shadow-lg shadow-blue-100 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <>Finalizar Venda <ChevronRight className="w-6 h-6" /></>}
          </Button>
        </div>
      </div>
    </div>
  );
}
