/**
 * VENDY360-DOC — Catálogo público da loja
 * Arquivo: src/routes/c.$slug.tsx
 *
 * Vitrine pública (rota /c/:slug) com produtos do tenant para compartilhamento via link/WhatsApp.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Search, Instagram, MapPin, MessageCircle, Minus, Plus, X } from "lucide-react";

export const Route = createFileRoute("/c/$slug")({ component: CatalogoPublico });

type Config = {
  id: string; tenant_id: string; loja_id: string; slug: string; titulo: string | null;
  descricao: string | null; cor_primaria: string; banner_url: string | null; logo_url: string | null;
  whatsapp_pedido: string | null; mostrar_preco: boolean; mostrar_estoque: boolean;
  instagram: string | null; endereco: string | null;
};
type Produto = { id: string; nome: string; preco: number; descricao: string | null; categoria: string | null; fotos_produto?: { url: string }[]; produto_variantes?: { id: string; sku: string; estoque: number; preco: number | null }[] };
type ItemCarrinho = { produto: Produto; qtd: number };

const fmt = (c: number) => `R$ ${(c / 100).toFixed(2).replace(".", ",")}`;

function CatalogoPublico() {
  const { slug } = useParams({ from: "/c/$slug" });
  const [cfg, setCfg] = useState<Config | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [busca, setBusca] = useState("");
  const [carrinho, setCarrinho] = useState<ItemCarrinho[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: c } = await supabase.from("catalogo_config").select("*").eq("slug", slug).eq("ativo", true).maybeSingle();
      if (!c) { setNotFound(true); setLoading(false); return; }
      setCfg(c as Config);
      const { data: p } = await supabase
        .from("produtos")
        .select("id, nome, preco, descricao, categoria, fotos_produto(url), produto_variantes(id, sku, estoque, preco)")
        .eq("tenant_id", c.tenant_id)
        .order("nome");
      setProdutos((p as any) || []);
      setLoading(false);
    })();
  }, [slug]);

  const filtrados = produtos.filter(p => !busca || p.nome.toLowerCase().includes(busca.toLowerCase()) || (p.categoria || "").toLowerCase().includes(busca.toLowerCase()));

  const add = (p: Produto) => {
    setCarrinho(c => {
      const i = c.findIndex(x => x.produto.id === p.id);
      if (i >= 0) { const n = [...c]; n[i] = { ...n[i], qtd: n[i].qtd + 1 }; return n; }
      return [...c, { produto: p, qtd: 1 }];
    });
    setShowCart(true);
  };
  const altQtd = (id: string, d: number) => setCarrinho(c => c.flatMap(x => x.produto.id === id ? (x.qtd + d <= 0 ? [] : [{ ...x, qtd: x.qtd + d }]) : [x]));
  const total = carrinho.reduce((s, x) => s + (x.produto.preco || 0) * x.qtd, 0);

  const enviarWpp = () => {
    if (!cfg?.whatsapp_pedido) return;
    const linhas = carrinho.map(x => `• ${x.qtd}x ${x.produto.nome} — ${fmt((x.produto.preco || 0) * x.qtd)}`);
    const txt = `Olá! Quero fazer um pedido:\n\n${linhas.join("\n")}\n\n*Total: ${fmt(total)}*`;
    const tel = cfg.whatsapp_pedido.replace(/\D/g, "");
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(txt)}`, "_blank");
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Carregando catálogo…</div>;
  if (notFound) return <div className="min-h-screen flex flex-col items-center justify-center gap-2"><h1 className="text-2xl font-bold">Catálogo não encontrado</h1><p className="text-slate-500">Verifique o link.</p></div>;

  const cor = cfg!.cor_primaria || "#0D1B3E";

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="text-white shadow-md" style={{ background: cor }}>
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col md:flex-row items-center gap-4">
          {cfg!.logo_url && <img src={cfg!.logo_url} alt={cfg!.titulo || ""} className="w-20 h-20 rounded-2xl object-cover bg-white" />}
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-3xl font-black">{cfg!.titulo || "Catálogo"}</h1>
            {cfg!.descricao && <p className="text-sm opacity-90 mt-1">{cfg!.descricao}</p>}
            <div className="flex flex-wrap gap-3 mt-3 text-xs justify-center md:justify-start">
              {cfg!.instagram && <a href={`https://instagram.com/${cfg!.instagram}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 opacity-90 hover:opacity-100"><Instagram className="w-3.5 h-3.5" />@{cfg!.instagram}</a>}
              {cfg!.endereco && <span className="flex items-center gap-1 opacity-90"><MapPin className="w-3.5 h-3.5" />{cfg!.endereco}</span>}
              {cfg!.whatsapp_pedido && <span className="flex items-center gap-1 opacity-90"><MessageCircle className="w-3.5 h-3.5" />{cfg!.whatsapp_pedido}</span>}
            </div>
          </div>
          <Button onClick={() => setShowCart(true)} className="bg-white text-slate-900 hover:bg-slate-100 font-bold gap-2">
            <ShoppingCart className="w-4 h-4" /> {carrinho.length > 0 && <Badge>{carrinho.reduce((s, x) => s + x.qtd, 0)}</Badge>}
          </Button>
        </div>
        {cfg!.banner_url && <img src={cfg!.banner_url} alt="banner" className="w-full h-48 object-cover" />}
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="relative mb-6 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Buscar produto…" value={busca} onChange={e => setBusca(e.target.value)} className="pl-9" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtrados.map(p => {
            const estoque = (p.produto_variantes || []).reduce((s, v) => s + (v.estoque || 0), 0);
            const foto = p.fotos_produto?.[0]?.url;
            return (
              <Card key={p.id} className="overflow-hidden group hover:shadow-lg transition">
                <div className="aspect-square bg-slate-100 overflow-hidden">
                  {foto ? <img src={foto} alt={p.nome} className="w-full h-full object-cover group-hover:scale-105 transition" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 text-xs">sem foto</div>}
                </div>
                <CardContent className="p-3 space-y-2">
                  <h3 className="font-bold text-sm line-clamp-2 min-h-[2.5rem]">{p.nome}</h3>
                  {cfg!.mostrar_preco && <p className="text-lg font-black" style={{ color: cor }}>{fmt(p.preco || 0)}</p>}
                  {cfg!.mostrar_estoque && <p className="text-[10px] text-slate-400 uppercase font-bold">{estoque > 0 ? `${estoque} em estoque` : "Esgotado"}</p>}
                  <Button size="sm" className="w-full font-bold" disabled={cfg!.mostrar_estoque && estoque <= 0} onClick={() => add(p)} style={{ background: cor }}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
        {filtrados.length === 0 && <p className="text-center text-slate-400 py-12">Nenhum produto encontrado.</p>}
      </main>

      {showCart && (
        <div className="fixed inset-0 bg-black/50 z-50 flex justify-end" onClick={() => setShowCart(false)}>
          <div className="bg-white w-full max-w-md h-full flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="font-black text-lg">Seu pedido</h2>
              <Button size="icon" variant="ghost" onClick={() => setShowCart(false)}><X className="w-4 h-4" /></Button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {carrinho.length === 0 && <p className="text-slate-400 text-center py-8">Carrinho vazio</p>}
              {carrinho.map(x => (
                <div key={x.produto.id} className="flex gap-3 items-center border-b pb-3">
                  <div className="flex-1">
                    <p className="font-bold text-sm">{x.produto.nome}</p>
                    <p className="text-xs text-slate-500">{fmt(x.produto.preco || 0)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => altQtd(x.produto.id, -1)}><Minus className="w-3 h-3" /></Button>
                    <span className="w-6 text-center font-bold text-sm">{x.qtd}</span>
                    <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => altQtd(x.produto.id, 1)}><Plus className="w-3 h-3" /></Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t space-y-3">
              <div className="flex justify-between font-black text-lg"><span>Total</span><span>{fmt(total)}</span></div>
              <Button className="w-full font-black gap-2" size="lg" disabled={carrinho.length === 0 || !cfg!.whatsapp_pedido} onClick={enviarWpp} style={{ background: cor }}>
                <MessageCircle className="w-4 h-4" /> Pedir no WhatsApp
              </Button>
              {!cfg!.whatsapp_pedido && <p className="text-xs text-amber-600 text-center">Loja sem WhatsApp configurado.</p>}
            </div>
          </div>
        </div>
      )}

      <footer className="py-6 text-center text-xs text-slate-400">Catálogo por <strong>Vendy360</strong></footer>
    </div>
  );
}
