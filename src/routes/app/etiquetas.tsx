/**
 * VENDY360-DOC — Impressão de Etiquetas
 * Arquivo: src/routes/app/etiquetas.tsx
 *
 * Geração de etiquetas de produtos com código de barras.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { IconTag, IconSearch, IconPrinter, IconPackage, IconCircleCheck, IconX, IconBarcode } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useTenant } from "@/hooks/use-tenant";
import JsBarcode from "jsbarcode";

export const Route = createFileRoute("/app/etiquetas")({
  component: Etiquetas,
});

type Produto = {
  id: string;
  nome: string;
  sku: string | null;
  ean: string | null;
  preco_venda: number | null;
};

function Barcode({ value, className }: { value: string; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!ref.current || !value) return;
    try {
      JsBarcode(ref.current, value, {
        format: "CODE128",
        width: 1.6,
        height: 40,
        displayValue: true,
        fontSize: 12,
        margin: 0,
      });
    } catch (e) {
      // ignore invalid value
    }
  }, [value]);
  return <svg ref={ref} className={className} />;
}

function Etiquetas() {
  const { tenantId } = useTenant();
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");

  const { data: produtos = [], isLoading } = useQuery({
    queryKey: ["produtos-etiquetas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("id, nome, sku, ean, preco_venda")
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .order("nome");
      if (error) throw error;
      return data as Produto[];
    },
  });

  const filtered = produtos.filter(
    (p) =>
      p.nome.toLowerCase().includes(search.toLowerCase()) ||
      (p.sku || "").toLowerCase().includes(search.toLowerCase()) ||
      (p.ean || "").includes(search),
  );

  const toggle = (id: string) =>
    setSelected((s) => {
      if (s[id]) {
        const { [id]: _, ...rest } = s;
        return rest;
      }
      return { ...s, [id]: 1 };
    });

  const updateQty = (id: string, qty: number) =>
    setSelected((s) => ({ ...s, [id]: Math.max(1, qty || 1) }));

  const selectedItems = produtos.flatMap((p) => {
    const qty = selected[p.id];
    if (!qty) return [];
    if (!p.ean) return [];
    return Array.from({ length: qty }).map((_, i) => ({ p, key: `${p.id}-${i}` }));
  });

  const handlePrint = () => {
    if (selectedItems.length === 0) {
      toast.error("Selecione produtos com EAN");
      return;
    }
    window.print();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600">
            <IconTag size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Etiquetas</h1>
            <p className="text-slate-500 font-semibold text-sm">Geração e impressão de códigos de barras</p>
          </div>
        </div>
        <Button
          onClick={handlePrint}
          className="bg-amber-600 hover:bg-amber-700 text-white font-semibold gap-2 h-12 rounded-xl shadow-lg shadow-amber-100"
        >
          <IconPrinter size={20} /> Imprimir Etiquetas ({selectedItems.length})
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 print:hidden">
        <div className="lg:col-span-2 space-y-4">
          <div className="relative">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar produto, SKU ou EAN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-12 bg-white border-none text-sm font-semibold rounded-2xl shadow-sm"
            />
          </div>

          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
            <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold">Produtos</CardTitle>
              {Object.keys(selected).length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setSelected({})} className="text-red-500 font-semibold text-xs">
                  <IconX className="mr-1" size={16} /> Limpar
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                {isLoading ? (
                  <div className="p-12 text-center text-slate-400 font-semibold uppercase text-xs">Carregando...</div>
                ) : filtered.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 font-semibold uppercase text-xs">Nenhum produto</div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {filtered.map((p) => {
                      const isSel = !!selected[p.id];
                      return (
                        <div
                          key={p.id}
                          onClick={() => toggle(p.id)}
                          className={cn(
                            "p-6 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-all",
                            isSel && "bg-amber-50/50",
                          )}
                        >
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "w-5 h-5 rounded border-2 flex items-center justify-center",
                              isSel ? "bg-amber-600 border-amber-600" : "border-slate-200",
                            )}>
                              {isSel && <IconCircleCheck className="text-white" size={12} />}
                            </div>
                            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                              <IconPackage size={20} />
                            </div>
                            <div>
                              <h4 className="font-semibold text-slate-900">{p.nome}</h4>
                              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                                {p.sku || "—"} · EAN {p.ean || "sem código"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-6">
                            <span className="text-sm font-semibold text-slate-900">
                              {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
                                .format((p.preco_venda || 0) / 100)}
                            </span>
                            {isSel && (
                              <Input
                                type="number"
                                min={1}
                                value={selected[p.id]}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => updateQty(p.id, parseInt(e.target.value))}
                                className="w-16 h-9 bg-white border-slate-200 font-semibold text-center"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-6 sticky top-4">
            <h3 className="text-lg font-semibold mb-6">Preview</h3>
            {selectedItems[0] ? (
              <EtiquetaCard p={selectedItems[0].p} />
            ) : (
              <div className="aspect-[3/2] border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center text-slate-300 font-semibold text-xs uppercase tracking-widest">
                Selecione um produto
              </div>
            )}
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mt-4 text-center">
              Apenas produtos com EAN serão impressos
            </p>
          </Card>
        </div>
      </div>

      {/* Print sheet */}
      <div className="hidden print:block">
        <div className="grid grid-cols-3 gap-2">
          {selectedItems.map(({ p, key }) => (
            <EtiquetaCard key={key} p={p} compact />
          ))}
        </div>
      </div>
    </div>
  );
}

function EtiquetaCard({ p, compact }: { p: Produto; compact?: boolean }) {
  return (
    <div className={cn(
      "bg-white border border-slate-200 rounded-xl p-3 flex flex-col items-center gap-1",
      compact ? "page-break-inside-avoid" : "aspect-[3/2] p-4",
    )}>
      <div className="text-[8px] font-semibold uppercase tracking-widest text-slate-400 self-start">Vendy360</div>
      <h4 className="font-semibold text-xs text-slate-900 text-center leading-tight line-clamp-2">{p.nome}</h4>
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">{p.sku || ""}</p>
      {p.ean && <IconBarcode value={p.ean} className="w-full" />}
      <div className="text-base font-semibold text-slate-900">
        {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
          .format((p.preco_venda || 0) / 100)}
      </div>
    </div>
  );
}
