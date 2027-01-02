/**
 * PDV 2.0 — tela única (igual ao protótipo): catálogo à esquerda; cliente, carrinho,
 * totais, vendedora e forma de pagamento à direita. Os detalhes (cliente, desconto/cupom,
 * pagamento com maquininha/parcelas/divisão) abrem em janelas usando as mesmas etapas do
 * fluxo clássico, então nenhuma regra de venda muda.
 */
import React, { useMemo, useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Link } from "@tanstack/react-router";
import { Minus, Plus, ScanLine, Search, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BarcodeScannerDialog } from "./BarcodeScannerDialog";
import { useBuscaCodigo } from "@/hooks/use-busca-codigo";
import { bateBusca } from "@/lib/codigo-barras";
import type { StatusOferta } from "@/lib/ofertas-pdv";

const brl = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

export const FORMAS_RAPIDAS = [
  { key: "dinheiro", label: "Dinheiro" },
  { key: "pix", label: "PIX" },
  { key: "credito", label: "Cartão crédito" },
  { key: "debito", label: "Cartão débito" },
] as const;

interface Props {
  produtos: any[];
  cart: any[];
  setCart: (c: any[]) => void;
  cliente: any | null;
  vendedores: any[];
  vendedoresSelecionados: any[];
  setVendedoresSelecionados: (v: any[]) => void;
  subtotal: number;
  descontoVendaCents: number;
  totalVenda: number;
  brinde?: {
    proximo: { id: string; descricao: string; valor_minimo: number } | null;
    liberados: { id: string; descricao: string; valor_minimo: number }[];
    escolhidoId: string;
    onEscolher: (id: string) => void;
  };
  ofertas?: {
    status: StatusOferta[];
    sugestoes: { completar: any[]; combinam: any[] };
    onAceitar: (id: string) => void;
    onDesfazer: (id: string) => void;
  };
  lojaNome: string | null;
  caixaAberto: boolean;
  forma: string;
  setForma: (f: string) => void;
  /** Conteúdo das janelas (recebem uma função para fechar). */
  renderCliente: (fechar: () => void) => React.ReactNode;
  renderAjustes: (fechar: () => void) => React.ReactNode;
  renderPagamento: (fechar: () => void) => React.ReactNode;
}

const varianteLabel = (v: any) => {
  const partes = [v.cor, v.tamanho].filter(Boolean);
  return partes.length ? partes.join(" · ") : v.nome || "Padrão";
};

export function PosTelaUnica(p: Props) {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState<string | null>(null);
  const [variacao, setVariacao] = useState<any | null>(null);
  const [scanner, setScanner] = useState(false);
  const [janela, setJanela] = useState<null | "cliente" | "ajustes" | "pagamento">(null);
  const fechar = () => setJanela(null);

  const categorias = useMemo(() => {
    const s = new Set<string>();
    (p.produtos ?? []).forEach((x) => x.categoria && s.add(x.categoria));
    return Array.from(s).sort();
  }, [p.produtos]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return (p.produtos ?? []).filter((x) => {
      const okBusca = bateBusca(x, q);
      return okBusca && (!categoria || x.categoria === categoria);
    });
  }, [p.produtos, busca, categoria]);

  // Só 8 produtos na tela (4 no celular); a busca e as categorias mostram os demais.
  const isMobile = useIsMobile();
  const limiteTela = isMobile ? 4 : 8;
  const visiveisTela = filtrados.slice(0, limiteTela);

  const estoqueDe = (x: any) =>
    (x.variantes ?? []).reduce((a: number, v: any) => a + (v.estoque ?? 0), 0);

  const adicionarVariante = (produto: any, v: any) => {
    if (!v || v.estoque <= 0) return toast.error("Sem estoque disponível");
    const ja = p.cart.find((i) => i.variante_id === v.id);
    if (ja) {
      if (ja.quantidade + 1 > v.estoque) return toast.error("Estoque insuficiente");
      p.setCart(
        p.cart.map((i) => (i.variante_id === v.id ? { ...i, quantidade: i.quantidade + 1 } : i)),
      );
      return;
    }
    p.setCart([
      ...p.cart,
      {
        produto_id: produto.id,
        variante_id: v.id,
        nome: produto.nome,
        sku: produto.sku,
        categoria: produto.categoria,
        variante_nome: varianteLabel(v),
        preco_unitario: produto.preco_venda,
        quantidade: 1,
        estoque: v.estoque,
        desconto_tipo: "percent",
        desconto_valor: 0,
      },
    ]);
  };

  const buscarCodigo = useBuscaCodigo();
  const lerCodigo = async (texto: string) => {
    const code = texto.trim();
    if (!code) return;
    try {
      const achou = await buscarCodigo(p.produtos ?? [], code);
      if (!achou) {
        // Se a busca por texto ainda mostra produtos, Enter não faz nada
        if (filtrados.length === 0) toast.error(`Nenhum produto ou código "${code}" encontrado`);
        return;
      }
      if (achou.variante) adicionarVariante(achou.produto, achou.variante);
      else adicionar(achou.produto);
      setBusca("");
    } catch {
      toast.error("Não foi possível consultar o código agora");
    }
  };

  const adicionar = (produto: any) => {
    const vs = produto.variantes ?? [];
    if (vs.length === 0) return toast.error("Sem variante de estoque cadastrada");
    if (vs.length > 1) return setVariacao(produto);
    adicionarVariante(produto, vs[0]);
  };

  const mudarQtd = (idv: string, delta: number) => {
    const item = p.cart.find((i) => i.variante_id === idv);
    if (!item) return;
    const nova = item.quantidade + delta;
    if (nova <= 0) return p.setCart(p.cart.filter((i) => i.variante_id !== idv));
    if (nova > (item.estoque ?? Infinity)) return toast.error("Estoque insuficiente");
    p.setCart(p.cart.map((i) => (i.variante_id === idv ? { ...i, quantidade: nova } : i)));
  };

  const descontoItemCents = (i: any) =>
    i.desconto_tipo === "percent"
      ? Math.floor((i.preco_unitario * i.quantidade * (i.desconto_valor || 0)) / 100)
      : Math.round((i.desconto_valor || 0) * 100);
  const descOferta = p.cart.reduce(
    (a: number, i: any) => a + (i.oferta_id ? descontoItemCents(i) : 0),
    0,
  );
  const vendedoraAtual = p.vendedoresSelecionados[0]?.id ?? "";
  const nomeCliente = p.cliente?.nome ?? null;
  const cobrar = (forma?: string) => {
    if (p.cart.length === 0) return toast.error("Adicione ao menos um item ao carrinho.");
    if (forma) p.setForma(forma);
    setJanela("pagamento");
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-semibold tracking-tight text-[#101828]">
            Nova venda
          </h1>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="ghost" className="text-[#667085]">
            <Link to="/app/pdv-classico">PDV clássico</Link>
          </Button>
          <Button asChild variant="outline" className="bg-white">
            <Link to="/app/caixa">Sangria / suprimento</Link>
          </Button>
          <Button asChild variant="outline" className="bg-white">
            <Link to="/app/caixa">Fechar caixa</Link>
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_430px] gap-5 items-start">
        {/* Catálogo */}
        <section className="flex flex-col gap-4 min-w-0">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
              <Input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                onKeyDown={(e) => {
                  // Leitor USB digita o código e termina com Enter
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void lerCodigo(busca);
                  }
                }}
                placeholder="Buscar por nome ou código, ou leia a etiqueta"
                className="h-11 pl-10 bg-white border-[#D0D5DD] rounded-lg"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setScanner(true)}
              className="h-11 bg-white gap-2"
            >
              <ScanLine className="w-4 h-4" /> Ler etiqueta
            </Button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {[null, ...categorias].map((c) => (
              <button
                key={c ?? "todos"}
                onClick={() => setCategoria(c)}
                className={cn(
                  "shrink-0 h-9 px-4 rounded-full border text-[13px] font-semibold transition-colors",
                  categoria === c
                    ? "bg-[#101828] text-white border-[#101828]"
                    : "bg-white text-[#344054] border-[#E4E7EC] hover:border-[#D0D5DD]",
                )}
              >
                {c ?? "Todos"}
              </button>
            ))}
          </div>

          {filtrados.length > limiteTela && (
            <p className="text-xs text-[#667085] -mb-2" data-testid="pdv-limite">
              Mostrando {limiteTela} de {filtrados.length} produtos. Use a busca, a categoria ou
              leia a etiqueta para achar os outros.
            </p>
          )}
          {filtrados.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D0D5DD] bg-white p-10 text-center text-sm text-[#667085]">
              Nenhum produto encontrado.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-3">
              {visiveisTela.map((x) => {
                const est = estoqueDe(x);
                return (
                  <button
                    key={x.id}
                    type="button"
                    disabled={est <= 0}
                    onClick={() => adicionar(x)}
                    className={cn(
                      "flex flex-col text-left rounded-xl border border-[#E4E7EC] bg-white p-2.5 transition-colors",
                      est > 0 ? "hover:border-[#1A56DB]" : "opacity-55 cursor-not-allowed",
                    )}
                  >
                    <div className="aspect-[5/3] rounded-lg bg-[#F2F4F7] overflow-hidden mb-2.5">
                      {x.imagem_url || x.foto_url ? (
                        <img
                          src={x.imagem_url || x.foto_url}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="text-sm font-semibold text-[#101828] line-clamp-2 min-h-[2.5rem] leading-5">
                      {x.nome}
                    </div>
                    <div className="text-xs text-[#667085] mt-0.5">{x.sku || "—"}</div>
                    <div className="text-sm font-semibold mt-1.5">{brl(x.preco_venda)}</div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#667085] whitespace-nowrap">
                      <span>{est} un.</span>
                      {est <= 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 font-semibold">
                          Sem estoque
                        </span>
                      ) : est === 1 ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 font-semibold">
                          Última peça
                        </span>
                      ) : est <= 4 ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold">
                          Poucas
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Carrinho */}
        <aside className="flex flex-col gap-4 xl:sticky xl:top-2">
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#E4E7EC]">
              <div className="w-9 h-9 rounded-full bg-[#EEF3FF] text-[#1A44B4] font-semibold flex items-center justify-center shrink-0">
                {(nomeCliente ?? "C").charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{nomeCliente ?? "Consumidor final"}</div>
                <div className="text-xs text-[#667085]">
                  {nomeCliente ? "Cliente da venda" : "Venda sem cadastro"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setJanela("cliente")}
                className="text-sm font-semibold text-[#1A56DB] hover:underline"
              >
                {nomeCliente ? "Trocar" : "Selecionar"}
              </button>
            </div>

            <div className="divide-y divide-[#EAECF0]">
              {p.cart.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#667085]">
                  Toque em um produto para começar a venda.
                </p>
              ) : (
                p.cart.map((i) => (
                  <div
                    key={i.variante_id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:flex-nowrap"
                  >
                    <div className="basis-full min-w-0 sm:basis-auto sm:flex-1">
                      <div className="text-sm font-semibold break-words sm:truncate">{i.nome}</div>
                      <div className="text-xs text-[#667085] break-words sm:truncate">
                        {[i.sku, i.variante_nome !== "Padrão" ? i.variante_nome : ""]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Diminuir"
                        onClick={() => mudarQtd(i.variante_id, -1)}
                        className="w-8 h-8 sm:w-6 sm:h-6 rounded-md border border-[#D0D5DD] flex items-center justify-center hover:bg-[#F2F4F7]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center text-sm">{i.quantidade}</span>
                      <button
                        type="button"
                        aria-label="Aumentar"
                        onClick={() => mudarQtd(i.variante_id, 1)}
                        className="w-8 h-8 sm:w-6 sm:h-6 rounded-md border border-[#D0D5DD] flex items-center justify-center hover:bg-[#F2F4F7]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="ml-auto sm:ml-0 min-w-[88px] text-right text-sm font-semibold whitespace-nowrap">
                      {i.oferta_id ? (
                        <>
                          <span className="block text-[11px] font-normal text-[#98A2B3] line-through">
                            {brl(i.preco_unitario * i.quantidade)}
                          </span>
                          <span className="text-[#067647]">
                            {brl(i.preco_unitario * i.quantidade - descontoItemCents(i))}
                          </span>
                        </>
                      ) : (
                        brl(i.preco_unitario * i.quantidade)
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="Remover"
                      onClick={() =>
                        p.setCart(p.cart.filter((x) => x.variante_id !== i.variante_id))
                      }
                      className="p-1 text-[#98A2B3] hover:text-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-3 pt-3 border-t border-[#E4E7EC] space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#475467]">Subtotal</span>
                <span>{brl(p.subtotal + descOferta)}</span>
              </div>
              {descOferta > 0 && (
                <div className="flex justify-between text-[#067647]" data-testid="desc-oferta">
                  <span>Desconto das ofertas</span>
                  <span>− {brl(descOferta)}</span>
                </div>
              )}
              <div className="flex justify-between items-start">
                <span className="text-[#475467]">
                  Desconto, cupom e vendedoras{" "}
                  <button
                    type="button"
                    onClick={() => setJanela("ajustes")}
                    className="font-semibold text-[#1A56DB] hover:underline"
                  >
                    ajustar
                  </button>
                </span>
                <span className="whitespace-nowrap pl-3">
                  {p.descontoVendaCents > 0 ? `− ${brl(p.descontoVendaCents)}` : brl(0)}
                </span>
              </div>
              <div className="flex justify-between items-end pt-2">
                <span className="font-semibold">Total</span>
                <span className="text-[32px] leading-9 font-semibold tracking-tight">
                  {brl(p.totalVenda)}
                </span>
              </div>
            </div>
          </div>

          {p.brinde && p.cart.length > 0 && (p.brinde.proximo || p.brinde.liberados.length > 0) && (
            <div
              className={
                p.brinde.liberados.length > 0
                  ? "rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] px-4 py-3 text-[13px] text-[#067647]"
                  : "rounded-xl border border-[#E4E7EC] bg-[#EEF3FF] px-4 py-3 text-[13px] text-[#1A44B4]"
              }
              data-testid="brinde-aviso"
            >
              {p.brinde.liberados.length > 0 ? (
                <div className="space-y-2">
                  <div className="font-semibold">A cliente desbloqueou um brinde!</div>
                  <select
                    value={p.brinde.escolhidoId}
                    onChange={(e) => p.brinde!.onEscolher(e.target.value)}
                    className="h-9 w-full rounded-md border border-[#ABEFC6] bg-white px-2 text-sm font-medium text-[#101828]"
                  >
                    {p.brinde.liberados.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.descricao}
                      </option>
                    ))}
                    <option value="nenhum">Não entregar brinde agora</option>
                  </select>
                </div>
              ) : (
                p.brinde.proximo && (
                  <>
                    Faltam <b>{brl(p.brinde.proximo.valor_minimo - p.totalVenda)}</b> para ganhar
                    seu brinde! Sugestão: {p.brinde.proximo.descricao}.
                  </>
                )
              )}
            </div>
          )}

          {p.ofertas &&
            p.cart.length > 0 &&
            (() => {
              const o = p.ofertas;
              const visiveis = o.status.filter((x) => x.estado !== "indisponivel");
              const chips = (lista: any[]) =>
                lista.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {lista.map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        onClick={() => adicionar(x)}
                        className="rounded-full border border-[#B2CCFF] bg-white px-2.5 py-1 text-[12px] font-medium text-[#1A44B4] hover:bg-[#EEF3FF]"
                      >
                        + {x.nome} · {brl(x.preco_venda)}
                      </button>
                    ))}
                  </div>
                );
              if (visiveis.length === 0 && o.sugestoes.combinam.length === 0) return null;
              return (
                <div
                  className="rounded-xl border border-[#B2CCFF] bg-[#F5F8FF] px-4 py-3 text-[13px] text-[#1A44B4] space-y-3"
                  data-testid="ofertas-pdv"
                >
                  <div className="font-semibold">Ofertas para esta venda</div>
                  {visiveis.map((x) => (
                    <div key={x.oferta.id}>
                      {x.estado === "faltam" && x.oferta.tipo === "valor" && (
                        <>
                          Faltam <b>{brl(x.falta)}</b> para liberar{" "}
                          <b>{x.oferta.desconto_percent}%</b> de desconto.
                          {chips(o.sugestoes.completar)}
                        </>
                      )}
                      {x.estado === "faltam" && x.oferta.tipo === "quantidade" && (
                        <>
                          Leve mais <b>{x.falta} peça</b> e ganhe{" "}
                          <b>{x.oferta.desconto_percent}%</b> de desconto na mais barata.
                        </>
                      )}
                      {x.estado === "liberada" && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <b>{x.oferta.nome}</b> liberada: {x.oferta.desconto_percent}% de
                            desconto.
                          </span>
                          <Button
                            size="sm"
                            className="h-8 bg-[#1A56DB] text-xs font-semibold text-white hover:bg-[#1A44B4]"
                            onClick={() => o.onAceitar(x.oferta.id)}
                            data-testid="aceitar-oferta"
                          >
                            Aplicar desconto
                          </Button>
                        </div>
                      )}
                      {x.estado === "aplicada" && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[#067647]">
                          <span>
                            ✓ <b>{x.oferta.nome}</b> aplicada ({x.oferta.desconto_percent}%).
                          </span>
                          <button
                            type="button"
                            className="text-xs underline"
                            onClick={() => o.onDesfazer(x.oferta.id)}
                          >
                            Desfazer
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {o.sugestoes.combinam.length > 0 && (
                    <div>
                      Combina com o que a cliente escolheu:
                      {chips(o.sugestoes.combinam)}
                    </div>
                  )}
                </div>
              );
            })()}

          <div className="rounded-xl border border-[#E4E7EC] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm text-[#475467]">
              <span className="shrink-0">Vendedora:</span>
              <select
                value={vendedoraAtual}
                onChange={(e) => {
                  const v = p.vendedores.find((x) => x.id === e.target.value);
                  p.setVendedoresSelecionados(v ? [{ ...v, participacao: 100 }] : []);
                }}
                className="h-9 min-w-0 flex-1 rounded-md border border-[#D0D5DD] bg-white px-2 text-sm font-semibold text-[#101828] sm:max-w-[220px]"
              >
                <option value="">Selecione…</option>
                {p.vendedores.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-sm font-semibold text-[#475467]">Forma de pagamento</div>
            <div className="grid grid-cols-2 gap-2.5">
              {FORMAS_RAPIDAS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => cobrar(f.key)}
                  className={cn(
                    "h-11 rounded-lg border text-sm font-semibold transition-colors",
                    p.forma === f.key && p.cart.length > 0
                      ? "border-[#1A56DB] bg-[#EEF3FF] text-[#1A44B4]"
                      : "border-[#D0D5DD] bg-white text-[#101828] hover:border-[#98A2B3]",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <Button
              type="button"
              onClick={() => cobrar()}
              disabled={p.cart.length === 0}
              className="w-full h-12 text-[15px] font-semibold bg-[#1A56DB] hover:bg-[#1A44B4]"
            >
              Cobrar {brl(p.totalVenda)}
            </Button>
          </div>
        </aside>
      </div>

      {/* Janelas */}
      <Dialog open={janela === "cliente"} onOpenChange={(o) => !o && fechar()}>
        <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cliente da venda</DialogTitle>
            <DialogDescription>Busque um cliente ou siga como consumidor final.</DialogDescription>
          </DialogHeader>
          {janela === "cliente" && p.renderCliente(fechar)}
        </DialogContent>
      </Dialog>
      <Dialog open={janela === "ajustes"} onOpenChange={(o) => !o && fechar()}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Desconto, cupom e vendedoras</DialogTitle>
            <DialogDescription>Ajustes aplicados ao total da venda.</DialogDescription>
          </DialogHeader>
          {janela === "ajustes" && p.renderAjustes(fechar)}
        </DialogContent>
      </Dialog>
      <Dialog open={janela === "pagamento"} onOpenChange={(o) => !o && fechar()}>
        <DialogContent className="max-w-6xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pagamento</DialogTitle>
            <DialogDescription>Confira a forma de pagamento e finalize a venda.</DialogDescription>
          </DialogHeader>
          {janela === "pagamento" && p.renderPagamento(fechar)}
        </DialogContent>
      </Dialog>

      <Dialog open={!!variacao} onOpenChange={(o) => !o && setVariacao(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{variacao?.nome}</DialogTitle>
            <DialogDescription>Escolha a variação para adicionar à venda.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[60vh] overflow-y-auto">
            {(variacao?.variantes ?? []).map((v: any) => {
              const sem = v.estoque <= 0;
              return (
                <button
                  key={v.id}
                  disabled={sem}
                  onClick={() => {
                    adicionarVariante(variacao, v);
                    setVariacao(null);
                  }}
                  className={cn(
                    "p-3 rounded-lg border text-left",
                    sem
                      ? "border-[#E4E7EC] bg-[#F9FAFB] opacity-50 cursor-not-allowed"
                      : "border-[#D0D5DD] hover:border-[#1A56DB] hover:bg-[#EEF3FF]",
                  )}
                >
                  <p className="text-sm font-semibold truncate">{varianteLabel(v)}</p>
                  <p className={cn("text-xs mt-1", sem ? "text-red-600" : "text-[#667085]")}>
                    {sem ? "Sem estoque" : `${v.estoque} em estoque`}
                  </p>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <BarcodeScannerDialog
        open={scanner}
        onOpenChange={setScanner}
        produtos={p.produtos ?? []}
        onMatch={(x, v) => (v ? adicionarVariante(x, v) : adicionar(x))}
      />
    </div>
  );
}
