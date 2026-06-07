import { createFileRoute } from "@tanstack/react-router";
import { 
  Package, 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Tag, 
  AlertTriangle, 
  ArrowUpRight,
  Grid,
  List,
  Upload,
  BarChart3,
  Layers,
  Box
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/produtos")({
  component: Produtos,
});

function Produtos() {
  const [view, setView] = useState<"grid" | "list">("grid");

  const mockProdutos = [
    { id: 1, nome: "Vestido Midi Floral", categoria: "Vestidos", sku: "VES-001", preco: 18990, estoque: 12, status: "ativo" },
    { id: 2, nome: "Calça Jeans Slim", categoria: "Calças", sku: "CAL-042", preco: 12990, estoque: 3, status: "baixo_estoque" },
    { id: 3, nome: "Blusa Seda Off White", categoria: "Blusas", sku: "BLU-015", preco: 8990, estoque: 24, status: "ativo" },
    { id: 4, nome: "Bolsa Couro Legítimo", categoria: "Acessórios", sku: "ACC-009", preco: 34990, estoque: 0, status: "esgotado" },
    { id: 5, nome: "Sandália Verão", categoria: "Calçados", sku: "SHO-088", preco: 15990, estoque: 8, status: "ativo" },
    { id: 6, nome: "T-shirt Básica Algodão", categoria: "Blusas", sku: "BLU-022", preco: 4990, estoque: 45, status: "ativo" },
  ];

  const statusMap = {
    ativo: { label: "Em Dia", color: "bg-emerald-100 text-emerald-600" },
    baixo_estoque: { label: "Estoque Baixo", color: "bg-amber-100 text-amber-600" },
    esgotado: { label: "Esgotado", color: "bg-red-100 text-red-600" },
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Produtos</h1>
            <p className="text-slate-500 font-bold text-sm">Gestão de catálogo e grade de variantes</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black gap-2 h-12 rounded-xl border-slate-200">
            <Upload className="w-5 h-5" /> Importar
          </Button>
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-indigo-100">
            <Plus className="w-5 h-5" /> Novo Produto
          </Button>
        </div>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Total Produtos", value: "482", sub: "Capacidade: 500", icon: <Box className="w-4 h-4" />, progress: 96 },
          { label: "Categorias", value: "12", sub: "Mais vendida: Blusas", icon: <Layers className="w-4 h-4" /> },
          { label: "Em Ruptura", value: "8", sub: "Ação necessária", icon: <AlertTriangle className="w-4 h-4 text-red-500" /> },
          { label: "Valor de Estoque", value: "R$ 42.850", sub: "Preço de Custo", icon: <BarChart3 className="w-4 h-4" /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{s.label}</span>
                <div className="text-slate-300">{s.icon}</div>
              </div>
              <div className="text-2xl font-black text-slate-900">{s.value}</div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{s.sub}</p>
              {s.progress && (
                <div className="mt-3 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${s.progress}%` }}></div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between bg-white p-3 rounded-2xl shadow-sm border border-slate-50">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input placeholder="Buscar por nome, SKU ou EAN..." className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl" />
          </div>
          <Button variant="ghost" className="h-11 px-4 rounded-xl gap-2 font-bold text-slate-500 hover:bg-slate-50">
            <Filter className="w-4 h-4" /> Categorias
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-50 p-1 rounded-xl">
            <Button 
              variant={view === "grid" ? "outline" : "ghost"} 
              size="icon" 
              onClick={() => setView("grid")}
              className={cn("h-9 w-9 rounded-lg shadow-sm transition-all", view === "grid" ? "bg-white text-indigo-600" : "text-slate-400")}
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button 
              variant={view === "list" ? "outline" : "ghost"} 
              size="icon" 
              onClick={() => setView("list")}
              className={cn("h-9 w-9 rounded-lg shadow-sm transition-all", view === "list" ? "bg-white text-indigo-600" : "text-slate-400")}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {mockProdutos.map((p) => (
          <Card key={p.id} className="border-none shadow-sm bg-white hover:shadow-md transition-all group rounded-[24px] overflow-hidden">
            <div className="aspect-square bg-slate-50 relative flex items-center justify-center text-slate-200">
              <Tag className="w-16 h-16 opacity-50" />
              <div className="absolute top-4 right-4">
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg shadow-sm text-slate-400 hover:text-slate-900">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </div>
              <div className="absolute bottom-4 left-4">
                <Badge className={cn("font-black text-[9px] uppercase tracking-widest px-2 py-0.5 border-none", statusMap[p.status as keyof typeof statusMap].color)}>
                  {statusMap[p.status as keyof typeof statusMap].label}
                </Badge>
              </div>
            </div>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500">{p.categoria}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{p.sku}</span>
              </div>
              <h3 className="font-black text-slate-900 text-lg mb-4 line-clamp-1">{p.nome}</h3>
              
              <div className="flex items-end justify-between pt-4 border-t border-slate-50">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block">Preço Venda</span>
                  <div className="text-xl font-black text-slate-900">R$ {(p.preco / 100).toFixed(2)}</div>
                </div>
                <div className="text-right space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block">Estoque</span>
                  <div className="text-sm font-black text-slate-900">{p.estoque} un</div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
