/**
 * VENDY360-DOC — Impressão de Etiquetas
 * Arquivo: src/routes/app/etiquetas.tsx
 *
 * Geração de etiquetas de produtos com logo da loja, nome, código de barras e preço.
 * Layout inspirado em etiqueta térmica limpa: apenas 4 elementos, hierarquia clara,
 * preço com maior destaque.
 */

import { createFileRoute } from "@tanstack/react-router";
import { Tag, Search, Printer, Package, CheckCircle2, X } from "lucide-react";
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
        width: 2,
        height: 60,
        displayValue: true,
        fontSize: 14,
        textMargin: 2,
        margin: 0,
        background: "#ffffff",
        lineColor: "#000000",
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
  const [logoOk, setLogoOk] = useState(true);

  const { data: tenant } = useQuery({
    queryKey: ["tenant-logo", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tenants")
        .select("logo_url, store_name")
        .eq("id", tenantId!)
        .maybeSingle();
      if (error) throw error;
      return data as { logo_url: string | null; store_name: string } | null;
    },
  });

  const logoUrl = logoOk ? tenant?.logo_url || null : null;

  // Pre-check logo validity (network error, 404) — se falhar, escondemos.
  useEffect(() => {
    if (!tenant?.logo_url) return;
    const img = new Image();
    img.onload = () => setLogoOk(true);
    img.onerror = () => setLogoOk(false);
    img.src = tenant.logo_url;
  }, [tenant?.logo_url]);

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
      toast.error("Selecione produtos com código de barras (EAN)");
      return;
    }
    window.print();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 shrink-0">
            <Tag className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl font-black tracking-tight text-slate-900 truncate">Etiquetas</h1>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Imprima etiquetas dos seus produtos
            </p>
          </div>
        </div>
        <Button
          onClick={handlePrint}
          className="bg-amber-600 hover:bg-amber-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-amber-100"
        >
          <Printer className="w-5 h-5" /> Imprimir ({selectedItems.length})
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 print:hidden">
        <div className="lg:col-span-2 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar produto, SKU ou EAN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-12 bg-white border-none text-sm font-bold rounded-2xl shadow-sm"
            />
          </div>

          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
            <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-black">Produtos</CardTitle>
              {Object.keys(selected).length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setSelected({})} className="text-red-500 font-black text-xs">
                  <X className="w-4 h-4 mr-1" /> Limpar
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                {isLoading ? (
                  <div className="p-12 text-center text-slate-400 font-bold uppercase text-xs">Carregando...</div>
                ) : filtered.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 font-bold uppercase text-xs">Nenhum produto</div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {filtered.map((p) => {
                      const isSel = !!selected[p.id];
                      const hasEan = !!p.ean;
                      return (
                        <div
                          key={p.id}
                          onClick={() => hasEan && toggle(p.id)}
                          className={cn(
                            "p-6 flex items-center justify-between transition-all",
                            hasEan ? "hover:bg-slate-50 cursor-pointer" : "opacity-50 cursor-not-allowed",
                            isSel && "bg-amber-50/50",
                          )}
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className={cn(
                              "w-5 h-5 rounded border-2 flex items-center justify-center shrink-0",
                              isSel ? "bg-amber-600 border-amber-600" : "border-slate-200",
                            )}>
                              {isSel && <CheckCircle2 className="w-3 h-3 text-white" />}
                            </div>
                            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 shrink-0">
                              <Package className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-black text-slate-900 truncate">{p.nome}</h4>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">
                                EAN {p.ean || "não cadastrado"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-6 shrink-0">
                            <span className="text-sm font-black text-slate-900">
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
                                className="w-16 h-9 bg-white border-slate-200 font-black text-center"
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
            <h3 className="text-lg font-black mb-6">Preview</h3>
            {selectedItems[0] ? (
              <div className="flex justify-center">
                <EtiquetaCard p={selectedItems[0].p} logoUrl={logoUrl} storeName={tenant?.store_name} />
              </div>
            ) : (
              <div className="aspect-[3/4] border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center text-slate-300 font-bold text-xs uppercase tracking-widest text-center px-4">
                Selecione um produto
              </div>
            )}
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-4 text-center">
              Apenas produtos com EAN podem ser impressos
            </p>
          </Card>
        </div>
      </div>

      {/* Print sheet — A4 grid */}
      <div className="hidden print:block">
        <div className="etiquetas-print-grid">
          {selectedItems.map(({ p, key }) => (
            <EtiquetaCard key={key} p={p} logoUrl={logoUrl} storeName={tenant?.store_name} compact />
          ))}
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: A4; margin: 8mm; }
          body { background: white !important; }
          .etiquetas-print-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 4mm;
          }
          .etiqueta-card {
            page-break-inside: avoid;
            break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
}

function EtiquetaCard({
  p,
  logoUrl,
  storeName,
  compact,
}: {
  p: Produto;
  logoUrl: string | null;
  storeName?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "etiqueta-card bg-white border border-slate-300 rounded-2xl flex flex-col items-center justify-between text-center",
        compact ? "p-3 gap-2 w-full" : "p-5 gap-3 w-[240px] min-h-[340px]",
      )}
    >
      {logoUrl ? (
        <div className="w-full flex justify-center pb-1">
          <img
            src={logoUrl}
            alt={storeName || "Logo"}
            className={cn("object-contain", compact ? "h-8 max-w-[70%]" : "h-12 max-w-[80%]")}
            crossOrigin="anonymous"
          />
        </div>
      ) : null}

      <div className="w-full border-t border-slate-200 pt-2">
        <h4
          className={cn(
            "font-black text-slate-900 leading-tight uppercase tracking-wide line-clamp-2",
            compact ? "text-sm" : "text-base",
          )}
        >
          {p.nome}
        </h4>
      </div>

      {p.ean && (
        <div className="w-full flex justify-center py-1">
          <Barcode value={p.ean} className="w-full max-w-full h-auto" />
        </div>
      )}

      <div className="w-full border border-slate-300 rounded-full px-4 py-2 flex items-baseline justify-center gap-1">
        <span className={cn("font-bold text-slate-600", compact ? "text-xs" : "text-sm")}>R$</span>
        <span className={cn("font-black text-slate-900 tracking-tight", compact ? "text-xl" : "text-3xl")}>
          {new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            .format((p.preco_venda || 0) / 100)}
        </span>
      </div>
    </div>
  );
}
