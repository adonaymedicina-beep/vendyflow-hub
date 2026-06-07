import { createFileRoute } from "@tanstack/react-router";
import { 
  Tag, 
  Plus, 
  Search, 
  Printer, 
  Download, 
  Trash2, 
  History, 
  Settings2,
  LayoutGrid,
  FileText,
  Package,
  CheckCircle2,
  MoreVertical,
  X
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/etiquetas")({
  component: Etiquetas,
});

function Etiquetas() {
  const [selected, setSelected] = useState<number[]>([]);

  const mockEtiquetas = [
    { id: 1, nome: "Vestido Midi Floral", variant: "P / Azul", sku: "VES-001", preco: 18990, qtd: 1 },
    { id: 2, nome: "Calça Jeans Slim", variant: "42 / Preto", sku: "CAL-042", preco: 12990, qtd: 5 },
    { id: 3, nome: "Blusa Seda", variant: "M / Branco", sku: "BLU-015", preco: 8990, qtd: 12 },
    { id: 4, nome: "Bolsa Couro", variant: "Único", sku: "ACC-009", preco: 34990, qtd: 2 },
  ];

  const toggleSelect = (id: number) => {
    if (selected.includes(id)) {
      setSelected(selected.filter(i => i !== id));
    } else {
      setSelected([...selected, id]);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600">
            <Tag className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Etiquetas</h1>
            <p className="text-slate-500 font-bold text-sm">Geração de códigos de barras e impressão em lote</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black gap-2 h-12 rounded-xl border-slate-200">
            <Settings2 className="w-5 h-5" /> Configurar Template
          </Button>
          <Button 
            onClick={() => { if(selected.length === 0) return toast.error("Selecione itens"); toast.success("Gerando etiquetas para impressão..."); }}
            className="bg-amber-600 hover:bg-amber-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-amber-100"
          >
            <Printer className="w-5 h-5" /> Imprimir Selecionadas
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Selection */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between bg-white p-3 rounded-2xl shadow-sm border border-slate-50">
            <div className="flex items-center gap-4 flex-1">
              <div className="relative w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input placeholder="Buscar produtos para etiquetar..." className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl" />
              </div>
            </div>
            {selected.length > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">{selected.length} selecionados</span>
                <Button variant="ghost" size="icon" onClick={() => setSelected([])} className="h-10 w-10 text-red-500">
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>

          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
            <CardHeader className="p-6 border-b border-slate-50">
              <CardTitle className="text-lg font-black">Produtos para Etiquetagem</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                <div className="divide-y divide-slate-50">
                  {mockEtiquetas.map((item) => (
                    <div 
                      key={item.id} 
                      onClick={() => toggleSelect(item.id)}
                      className={cn(
                        "p-6 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-all",
                        selected.includes(item.id) && "bg-amber-50/50"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-5 h-5 rounded border-2 transition-all flex items-center justify-center",
                          selected.includes(item.id) ? "bg-amber-600 border-amber-600" : "border-slate-200"
                        )}>
                          {selected.includes(item.id) && <CheckCircle2 className="w-3 h-3 text-white" />}
                        </div>
                        <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                          <Package className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-black text-slate-900">{item.nome}</h4>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.variant} · {item.sku}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-8">
                        <div className="text-center">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Preço</span>
                          <span className="text-sm font-black text-slate-900">R$ {(item.preco / 100).toFixed(2)}</span>
                        </div>
                        <div className="text-center">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">Qtd</span>
                          <Input 
                            type="number" 
                            defaultValue={item.qtd} 
                            onClick={(e) => e.stopPropagation()}
                            className="w-16 h-8 bg-slate-50 border-none font-black text-center" 
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Preview */}
        <div className="space-y-8">
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-6 border border-slate-50">
            <h3 className="text-lg font-black mb-6">Preview da Etiqueta</h3>
            <div className="aspect-[3/2] bg-white border-2 border-slate-100 rounded-xl p-6 flex flex-col items-center justify-between shadow-inner">
               <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Vendy360 Shop</div>
               <div className="text-center">
                 <h4 className="font-black text-sm text-slate-900 leading-tight">Vestido Midi Floral</h4>
                 <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">P / Azul · VES-001</p>
               </div>
               <div className="w-full h-12 bg-slate-100 rounded flex flex-col items-center justify-center gap-1 border border-slate-200/50 border-dashed">
                  <div className="flex gap-1">
                    {[1,1,2,1,1,3,1,1].map((w, i) => <div key={i} className="bg-slate-900" style={{ width: w, height: 24 }}></div>)}
                  </div>
                  <span className="text-[8px] font-black tracking-[4px]">7891234567890</span>
               </div>
               <div className="text-xl font-black text-slate-900">R$ 189,90</div>
            </div>
            <div className="mt-6 space-y-4">
               <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-slate-400">
                 <span>Papel Selecionado</span>
                 <span className="text-slate-900 italic">Térmico 40x30mm</span>
               </div>
               <Separator className="bg-slate-50" />
               <div className="grid grid-cols-2 gap-3">
                 <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase tracking-widest border-slate-100">Ajustar Layout</Button>
                 <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase tracking-widest border-slate-100">Limpar Fila</Button>
               </div>
            </div>
          </Card>

          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
             <div className="absolute top-0 right-0 p-4 opacity-10">
               <History className="w-24 h-24" />
             </div>
             <h3 className="text-lg font-black mb-4 relative z-10">Últimas Impressões</h3>
             <div className="space-y-3 relative z-10">
                {[
                  { t: "Lote Lançamento", d: "45 etiquetas", time: "Hoje, 10:45" },
                  { t: "Reposição Inverno", d: "128 etiquetas", time: "Ontem, 16:20" },
                ].map((log, i) => (
                  <div key={i} className="p-3 bg-white/5 rounded-xl border border-white/10 flex justify-between items-center">
                    <div>
                      <p className="text-sm font-black">{log.t}</p>
                      <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{log.d}</p>
                    </div>
                    <p className="text-[10px] font-black text-amber-400 whitespace-nowrap">{log.time}</p>
                  </div>
                ))}
             </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
