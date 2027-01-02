/**
 * VENDY360 — Impressão de Etiquetas (redesign)
 * src/routes/app/etiquetas.tsx
 * Layout: Gerador (filtros) + Fila de impressão + Lista de produtos.
 * Mantém: dados do Supabase (tenant_id), código de barras JsBarcode e impressão real.
 */

import { createFileRoute } from "@tanstack/react-router";
import {
  IconTag,
  IconSearch,
  IconPrinter,
  IconTrash,
  IconPlus,
  IconMinus,
  IconListDetails,
} from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { PageHeader, V2Card } from "@/components/layout/v2";
import { useTenant } from "@/hooks/use-tenant";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import JsBarcode from "jsbarcode";

export const Route = createFileRoute("/app/etiquetas")({
  component: Etiquetas,
});

type Variante = {
  id: string;
  nome: string | null;
  cor: string | null;
  tamanho: string | null;
  estoque: number | null;
  ean: string | null;
};
type Produto = {
  id: string;
  nome: string;
  sku: string | null;
  ean: string | null;
  preco_venda: number | null;
  produto_variantes: Variante[] | null;
};

const TAMANHOS = ["33×22 mm", "40×60 mm", "50×30 mm", "60×40 mm", "100×50 mm"];
const FOLHAS = ["A4 (210×297)", "Rolo contínuo", "Carta (216×279)"];

const brl = (v: number | null) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((v || 0) / 100);

/** Uma linha = uma etiqueta possível: a variação (cor/tamanho) ou o produto inteiro. */
type Linha = {
  id: string;
  p: Produto;
  rotulo: string | null;
  codigo: string | null;
  estoque: number;
};

const rotuloDe = (v: Variante) => [v.cor, v.tamanho].filter(Boolean).join(" · ") || null;

/** Produto com uma só variação continua usando o código do produto (etiquetas antigas valem). */
function montarLinhas(produtos: Produto[]): Linha[] {
  return produtos.flatMap((p) => {
    const vs = p.produto_variantes || [];
    if (vs.length <= 1) {
      return [
        {
          id: p.id,
          p,
          rotulo: vs[0] ? rotuloDe(vs[0]) : null,
          codigo: p.ean,
          estoque: vs.reduce((s, v) => s + (v.estoque || 0), 0),
        },
      ];
    }
    return vs.map((v) => ({
      id: v.id,
      p,
      rotulo: rotuloDe(v) || v.nome || "Variação",
      codigo: v.ean,
      estoque: v.estoque || 0,
    }));
  });
}

const parseTamanho = (t: string) => {
  const m = t.match(/(\d+)\D+(\d+)/);
  return m ? { w: +m[1], h: +m[2] } : { w: 40, h: 60 };
};

function Barcode({ value }: { value: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!ref.current || !value) return;
    try {
      JsBarcode(ref.current, value, {
        format: "CODE128",
        width: 2,
        height: 50,
        displayValue: true,
        fontSize: 13,
        textMargin: 2,
        margin: 0,
        background: "#ffffff",
        lineColor: "#000000",
      });
    } catch {
      // valor inválido — ignora
    }
  }, [value]);
  return <svg ref={ref} style={{ width: "100%", height: "auto" }} />;
}

function Etiquetas() {
  const { tenantId } = useTenant();
  const [search, setSearch] = useState("");
  const [copias, setCopias] = useState<Record<string, number>>({});
  const [tamanho, setTamanho] = useState(TAMANHOS[1]);
  const [folha, setFolha] = useState(FOLHAS[0]);
  const [showPreco, setShowPreco] = useState(true);
  const [showMarca, setShowMarca] = useState(true);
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

  const logoUrl = showMarca && logoOk ? tenant?.logo_url || null : null;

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
        .select(
          "id, nome, sku, ean, preco_venda, produto_variantes(id, nome, cor, tamanho, estoque, ean)",
        )
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .eq("produto_variantes.ativo", true)
        .order("nome");

      if (error) throw error;
      return data as Produto[];
    },
  });

  const linhas = useMemo(() => montarLinhas(produtos), [produtos]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return linhas;
    return linhas.filter(
      (l) =>
        l.p.nome.toLowerCase().includes(q) ||
        (l.p.sku || "").toLowerCase().includes(q) ||
        (l.rotulo || "").toLowerCase().includes(q) ||
        (l.codigo || "").includes(q) ||
        (l.p.ean || "").includes(q),
    );
  }, [linhas, search]);

  const setCopiaValor = (id: string, val: number) => {
    const n = Math.max(0, Math.floor(val || 0));
    setCopias((s) => {
      if (n <= 0) {
        const { [id]: _omit, ...rest } = s;
        return rest;
      }
      return { ...s, [id]: n };
    });
  };
  const bump = (id: string, d: number) => setCopiaValor(id, (copias[id] || 0) + d);
  const limparFila = () => setCopias({});

  const fila = useMemo(
    () =>
      Object.keys(copias)
        .map((id) => linhas.find((l) => l.id === id))
        .filter(Boolean) as Linha[],
    [copias, linhas],
  );

  /** 1 etiqueta por peça em estoque, para o que está na lista (com código). */
  const etiquetarEstoque = () => {
    const novo: Record<string, number> = { ...copias };
    for (const l of filtered) if (l.codigo && l.estoque > 0) novo[l.id] = l.estoque;
    setCopias(novo);
  };

  const totalEtiquetas = Object.values(copias).reduce((s, v) => s + v, 0);

  const printItems = useMemo(
    () =>
      fila.flatMap((l) => {
        if (!l.codigo) return [];
        return Array.from({ length: copias[l.id] || 0 }).map((_, i) => ({
          l,
          key: `${l.id}-${i}`,
        }));
      }),
    [fila, copias],
  );

  const { w: wMm, h: hMm } = parseTamanho(tamanho);
  const isRolo = folha.startsWith("Rolo");
  const pageSize = folha.startsWith("A4")
    ? "A4"
    : folha.startsWith("Carta")
      ? "letter"
      : `${wMm}mm ${hMm}mm`;

  const handlePrint = () => {
    if (printItems.length === 0) {
      toast.error("Adicione etiquetas com código de barras (EAN) à fila");
      return;
    }
    window.print();
  };

  const thBase =
    "text-[11px] font-semibold uppercase tracking-wide text-[#667085] px-5 py-3 border-b border-[#E4E7EC] bg-[#FBFBFD]";

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <PageHeader
          title="Etiquetas"
          actions={
            <Button
              variant="outline"
              onClick={() =>
                document.getElementById("etiquetas-lista")?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Escolher produtos
            </Button>
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr] print:hidden">
        <V2Card
          title="Prévia da folha"
          right={
            <span className="text-xs text-[#667085]">
              {totalEtiquetas > 0
                ? `Folha com ${totalEtiquetas} etiqueta${totalEtiquetas !== 1 ? "s" : ""}`
                : "Nenhuma etiqueta na fila"}
            </span>
          }
        >
          {printItems.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#667085]">
              Defina as cópias na lista de produtos abaixo para ver a prévia da folha.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {printItems.slice(0, 6).map(({ l, key }) => (
                <div key={key} className="rounded border border-dashed border-[#D0D5DD] p-1">
                  <EtiquetaCard
                    l={l}
                    logoUrl={logoUrl}
                    storeName={tenant?.store_name}
                    showPreco={showPreco}
                    wMm={wMm}
                    hMm={hMm}
                  />
                </div>
              ))}
            </div>
          )}
        </V2Card>

        <V2Card title="Imprimir">
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#667085]">Modelo</label>
              <Select value={folha} onValueChange={setFolha}>
                <SelectTrigger className="h-[42px] rounded-lg border-[#E4E7EC]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FOLHAS.map((f) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#667085]">Tamanho</label>
              <Select value={tamanho} onValueChange={setTamanho}>
                <SelectTrigger className="h-[42px] rounded-lg border-[#E4E7EC]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TAMANHOS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-5 py-1">
              <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#101828]">
                <Switch checked={showPreco} onCheckedChange={setShowPreco} /> Preço
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#101828]">
                <Switch checked={showMarca} onCheckedChange={setShowMarca} /> Marca
              </label>
            </div>
            <div className="rounded-lg bg-[#EEF3FF] px-3 py-2.5 text-[13px] text-[#1A44B4]">
              Cada tamanho e cor tem o seu código. Use "1 etiqueta por peça em estoque" para
              etiquetar tudo de uma vez.
            </div>
            <Button
              onClick={handlePrint}
              disabled={totalEtiquetas === 0}
              className="h-11 w-full rounded-lg bg-[#1A56DB] font-semibold text-white hover:bg-[#1A44B4]"
            >
              <IconPrinter className="mr-2 h-[17px] w-[17px]" stroke={1.8} /> Imprimir{" "}
              {totalEtiquetas} etiquetas
            </Button>
          </div>
        </V2Card>
      </div>

      {/* 2. FILA DE IMPRESSÃO */}
      <div className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden print:hidden">
        <div className="flex items-center justify-between p-5 border-b border-[#E4E7EC]">
          <div className="flex items-center gap-2.5 flex-wrap">
            <IconListDetails className="w-[18px] h-[18px] text-[#1A56DB]" stroke={1.8} />
            <h2 className="text-[15px] font-semibold text-[#101828]">Fila de impressão</h2>
            <span className="inline-flex items-center h-[22px] px-2.5 rounded-full text-xs font-semibold bg-[#EEF3FF] text-[#1A44B4]">
              {fila.length} produto{fila.length !== 1 ? "s" : ""}
            </span>
            <span className="inline-flex items-center h-[22px] px-2.5 rounded-full text-xs font-semibold bg-[#EEF3FF] text-[#1A44B4]">
              {totalEtiquetas} etiqueta{totalEtiquetas !== 1 ? "s" : ""}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {fila.length > 0 && (
              <button
                onClick={limparFila}
                className="text-[13px] font-medium text-[#667085] hover:text-[#101828] flex items-center gap-1.5"
              >
                <IconTrash className="w-3.5 h-3.5" stroke={1.8} /> Limpar fila
              </button>
            )}
            <Button
              onClick={handlePrint}
              disabled={totalEtiquetas === 0}
              className="h-[42px] rounded-lg bg-[#1A56DB] hover:bg-[#4335d6] text-white font-semibold gap-2 px-4"
            >
              <IconPrinter className="w-4 h-4" stroke={1.8} /> Imprimir
            </Button>
          </div>
        </div>

        {fila.length === 0 ? (
          <div className="py-10 text-center text-[13px] text-[#667085]">
            Nenhuma etiqueta na fila. Defina as cópias na lista de produtos abaixo.
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className={cn(thBase, "text-left")}>Produto</th>
                <th className={cn(thBase, "text-left")}>Código</th>
                <th className={cn(thBase, "text-right")}>Preço</th>
                <th className={cn(thBase, "text-center")}>Qtde etiquetas</th>
                <th className={cn(thBase, "w-[52px]")}></th>
              </tr>
            </thead>
            <tbody>
              {fila.map((l) => (
                <tr
                  key={l.id}
                  className="border-b border-[#E4E7EC] last:border-0 hover:bg-[#FAFAFD]"
                >
                  <td className="px-5 py-3.5 text-sm font-medium text-[#101828]">
                    {l.p.nome}
                    {l.rotulo && <span className="font-normal text-[#667085]"> — {l.rotulo}</span>}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#667085]">{l.codigo}</td>
                  <td className="px-5 py-3.5 text-sm text-right font-semibold text-[#101828]">
                    {brl(l.p.preco_venda)}
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <div className="inline-flex items-center border border-[#E4E7EC] rounded-lg overflow-hidden">
                      <button
                        onClick={() => bump(l.id, -1)}
                        className="w-8 h-[34px] text-[#1A44B4] hover:bg-[#EEF3FF] flex items-center justify-center"
                      >
                        <IconMinus className="w-4 h-4" />
                      </button>
                      <span className="w-10 text-center font-semibold text-sm border-x border-[#E4E7EC] leading-[34px]">
                        {copias[l.id]}
                      </span>
                      <button
                        onClick={() => bump(l.id, 1)}
                        className="w-8 h-[34px] text-[#1A44B4] hover:bg-[#EEF3FF] flex items-center justify-center"
                      >
                        <IconPlus className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <button
                      onClick={() => setCopiaValor(l.id, 0)}
                      className="p-1.5 rounded-lg text-[#667085] hover:text-[#C0392B] hover:bg-[#FDECEA]"
                      title="Remover"
                    >
                      <IconTrash className="w-4 h-4" stroke={1.8} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 3. LISTA DE PRODUTOS */}
      <div
        id="etiquetas-lista"
        className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden print:hidden"
      >
        <div className="flex items-center gap-3 border-b border-[#E4E7EC] p-4">
          <h2 className="text-[15px] font-semibold text-[#101828]">Produtos</h2>
          <button
            type="button"
            onClick={etiquetarEstoque}
            data-testid="etiquetar-estoque"
            className="text-[13px] font-semibold text-[#1A56DB] hover:underline"
          >
            1 etiqueta por peça em estoque
          </button>
          <div className="relative ml-auto w-full max-w-xs">
            <IconSearch
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]"
              stroke={1.8}
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, SKU, tamanho ou código"
              className="h-10 rounded-lg border-[#E4E7EC] pl-9 text-sm"
            />
          </div>
        </div>
        <table className="w-full">
          <thead>
            <tr>
              <th className={cn(thBase, "text-left")}>Produto</th>
              <th className={cn(thBase, "text-left")}>Código</th>
              <th className={cn(thBase, "text-center")}>Estoque</th>
              <th className={cn(thBase, "text-right")}>Preço</th>
              <th className={cn(thBase, "text-center w-[120px]")}>Cópias</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[13px] text-[#667085]">
                  Carregando...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[13px] text-[#667085]">
                  Nenhum produto encontrado.
                </td>
              </tr>
            ) : (
              filtered.map((l) => {
                const est = l.estoque;
                const noEan = !l.codigo;
                const val = copias[l.id] || 0;
                return (
                  <tr
                    key={l.id}
                    className="border-b border-[#E4E7EC] last:border-0 hover:bg-[#FAFAFD]"
                  >
                    <td className="px-5 py-3.5 text-sm font-medium text-[#1A44B4]">
                      {l.p.nome}
                      {l.rotulo && (
                        <span className="font-normal text-[#344054]"> — {l.rotulo}</span>
                      )}
                      {noEan && (
                        <span className="text-xs text-[#667085] font-normal"> (sem EAN)</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#667085]">{l.codigo || "—"}</td>
                    <td
                      className={cn(
                        "px-5 py-3.5 text-sm text-center font-medium",
                        est <= 1 ? "text-[#B4451F]" : "text-[#101828]",
                      )}
                    >
                      {est}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-right font-semibold text-[#101828]">
                      {brl(l.p.preco_venda)}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {noEan ? (
                        <span className="text-xs text-[#667085]">indisponível</span>
                      ) : (
                        <input
                          type="number"
                          min={0}
                          value={val}
                          onChange={(e) => setCopiaValor(l.id, parseInt(e.target.value) || 0)}
                          className="w-14 h-9 text-center border border-[#E4E7EC] rounded-[9px] font-semibold text-sm outline-none focus:border-[#1A56DB]"
                        />
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* FOLHA DE IMPRESSÃO (renderizada só na impressão) */}
      <div className="hidden print:block etiquetas-print">
        <div className="etiquetas-print-grid">
          {printItems.map(({ l, key }) => (
            <EtiquetaCard
              key={key}
              l={l}
              logoUrl={logoUrl}
              storeName={tenant?.store_name}
              showPreco={showPreco}
              wMm={wMm}
              hMm={hMm}
            />
          ))}
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: ${isRolo ? `${wMm}mm ${hMm}mm` : pageSize}; margin: ${isRolo ? "0" : "6mm"}; }
          body { background: #fff !important; }
          body * { visibility: hidden !important; }
          .etiquetas-print, .etiquetas-print * { visibility: visible !important; }
          .etiquetas-print { position: absolute; left: 0; top: 0; width: 100%; }
          .etiquetas-print-grid {
            display: grid;
            grid-template-columns: ${isRolo ? "1fr" : `repeat(auto-fill, ${wMm}mm)`};
            gap: ${isRolo ? "0" : "2mm"};
            justify-content: center;
          }
          .etiqueta-print-card { width: ${wMm}mm; height: ${hMm}mm; page-break-inside: avoid; break-inside: avoid; }
        }
      `}</style>
    </div>
  );
}

function EtiquetaCard({
  l,
  logoUrl,
  storeName,
  showPreco,
  wMm,
  hMm,
}: {
  l: Linha;
  logoUrl: string | null;
  storeName?: string;
  showPreco: boolean;
  wMm: number;
  hMm: number;
}) {
  return (
    <div
      className="etiqueta-print-card bg-white border border-slate-300 flex flex-col items-center justify-between text-center overflow-hidden"
      style={{ padding: "1.5mm" }}
    >
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={storeName || "Logo"}
          crossOrigin="anonymous"
          style={{
            maxHeight: `${Math.max(4, hMm * 0.16)}mm`,
            maxWidth: "80%",
            objectFit: "contain",
          }}
        />
      ) : null}

      <div
        className="font-semibold leading-tight uppercase"
        style={{
          fontSize: `${Math.max(6, Math.min(9, wMm * 0.16))}pt`,
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
        }}
      >
        {l.p.nome}
      </div>

      {l.rotulo && (
        <div
          className="font-bold leading-none"
          style={{ fontSize: `${Math.max(7, Math.min(10, wMm * 0.2))}pt` }}
        >
          {l.rotulo}
        </div>
      )}

      {l.codigo && (
        <div style={{ width: "90%" }}>
          <Barcode value={l.codigo} />
        </div>
      )}

      {showPreco && (
        <div className="font-semibold" style={{ fontSize: `${Math.max(9, wMm * 0.28)}pt` }}>
          {brl(l.p.preco_venda)}
        </div>
      )}
    </div>
  );
}
