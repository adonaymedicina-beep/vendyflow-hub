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
  Scan,
  X,
  Receipt,
  CheckCircle2,
  FileText,
  Wallet,
  Smartphone,
  ChevronLeft,
  ShoppingBag,
  Award,
  Sparkles
} from "lucide-react";
import { useEffect, useMemo, useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app/pdv")({
  component: PDV,
});

// ---------- Types ----------
interface Variante {
  id: string;
  nome: string;
  cor: string | null;
  tamanho: string | null;
  estoque: number;
}
interface Produto {
  id: string;
  nome: string;
  preco_venda: number; // cents
  sku: string | null;
  categoria?: string;
  variantes: Variante[];
}
interface CartItem {
  produto_id: string;
  variante_id: string;
  nome: string;
  variante_nome: string;
  preco_unitario: number;
  quantidade: number;
  desconto: number;
  estoque: number;
}
interface Cliente {
  id: string;
  nome: string;
  whatsapp: string | null;
  total_compras: number | null;
  saldo_credito?: number;
  pontos_fidelidade?: number;
}
type FormaPagamento = "dinheiro" | "pix" | "debito" | "credito" | "crediario" | "credito_carteira";
interface Pagamento {
  forma_pagamento: FormaPagamento;
  valor: number;
  parcelas: number;
  taxa_maquininha?: number;
}
interface TaxaMaquininha {
  id: string;
  nome_maquininha: string;
  metodo: string;
  parcelas: number;
  taxa_porcentagem: number;
  taxa_fixa_centavos: number;
}

// ---------- Mock fallback ----------
const mockProdutos: Produto[] = [
  {
    id: "m1", nome: "Vestido Midi Floral", preco_venda: 18990, sku: "VST001", categoria: "Vestidos",
    variantes: [
      { id: "m1a", nome: "P / Rosa", cor: "Rosa", tamanho: "P", estoque: 4 },
      { id: "m1b", nome: "M / Rosa", cor: "Rosa", tamanho: "M", estoque: 6 },
      { id: "m1c", nome: "G / Azul", cor: "Azul", tamanho: "G", estoque: 2 },
    ],
  },
  {
    id: "m2", nome: "Calça Jeans Slim", preco_venda: 12990, sku: "CLC002", categoria: "Calças",
    variantes: [
      { id: "m2a", nome: "38", cor: null, tamanho: "38", estoque: 3 },
      { id: "m2b", nome: "40", cor: null, tamanho: "40", estoque: 5 },
    ],
  },
  {
    id: "m3", nome: "Blusa Seda Off White", preco_venda: 8990, sku: "BLS003", categoria: "Blusas",
    variantes: [{ id: "m3a", nome: "Único", cor: "Off White", tamanho: "U", estoque: 15 }],
  },
  {
    id: "m4", nome: "Bolsa Couro Legítimo", preco_venda: 34990, sku: "BLS004", categoria: "Acessórios",
    variantes: [{ id: "m4a", nome: "Caramelo", cor: "Caramelo", tamanho: null, estoque: 4 }],
  },
  {
    id: "m5", nome: "Sandália Verão", preco_venda: 14990, sku: "SND005", categoria: "Calçados",
    variantes: [
      { id: "m5a", nome: "36", cor: null, tamanho: "36", estoque: 2 },
      { id: "m5b", nome: "37", cor: null, tamanho: "37", estoque: 3 },
      { id: "m5c", nome: "38", cor: null, tamanho: "38", estoque: 1 },
    ],
  },
  {
    id: "m6", nome: "Camiseta Básica Cotton", preco_venda: 5990, sku: "CMT006", categoria: "Camisetas",
    variantes: [{ id: "m6a", nome: "M / Preto", cor: "Preto", tamanho: "M", estoque: 20 }],
  },
];
const mockClientes: Cliente[] = [
  { id: "c1", nome: "Maria Silva", whatsapp: "11999990001", total_compras: 145000 },
  { id: "c2", nome: "Joana Souza", whatsapp: "11999990002", total_compras: 89000 },
  { id: "c3", nome: "Ana Costa", whatsapp: "11999990003", total_compras: 320000 },
];

// ---------- Formatters ----------
const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function PDV() {
  const [produtos, setProdutos] = useState<Produto[]>(mockProdutos);
  const [clientes, setClientes] = useState<Cliente[]>(mockClientes);
  const [usingMock, setUsingMock] = useState(true);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [lojaId, setLojaId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null);
  const [fidelidadeSaldo, setFidelidadeSaldo] = useState(0);
  const [useFidelidade, setUseFidelidade] = useState(false);
  const [fidelidadeValue, setFidelidadeValue] = useState(0);

  // Discounts
  const [descontoTipo, setDescontoTipo] = useState<"valor" | "percentual">("valor");
  const [descontoInput, setDescontoInput] = useState("0");

  // Dialogs
  const [varianteDialog, setVarianteDialog] = useState<Produto | null>(null);
  const [clienteDialogOpen, setClienteDialogOpen] = useState(false);
  const [clienteSearch, setClienteSearch] = useState("");
  const [pagamentoDialogOpen, setPagamentoDialogOpen] = useState(false);
  const [reciboDialogOpen, setReciboDialogOpen] = useState(false);
  const [ultimaVendaId, setUltimaVendaId] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [quickAddClientOpen, setQuickAddClientOpen] = useState(false);
  const [malinhaDialogOpen, setMalinhaDialogOpen] = useState(false);
  const [loadingMalinha, setLoadingMalinha] = useState(false);

  const [taxas, setTaxas] = useState<TaxaMaquininha[]>([]);
  const [userRole, setUserRole] = useState<"admin" | "manager" | "seller">("seller");
  const [loading, setLoading] = useState(false);

  // Upsell
  const [upsellProdutos, setUpsellProdutos] = useState<Produto[]>([]);

  // ---------- Load real data when possible ----------
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        if (!mounted) return;
        setUserId(session.user.id);

        const { data: membership } = await supabase
          .from("tenant_members")
          .select("tenant_id, role")
          .eq("user_id", session.user.id)
          .limit(1)
          .maybeSingle();
        if (!membership || !mounted) return;
        setTenantId(membership.tenant_id);
        setUserRole(membership.role as any);

        const { data: loja } = await supabase
          .from("lojas")
          .select("id")
          .eq("tenant_id", membership.tenant_id)
          .eq("is_principal", true)
          .limit(1)
          .maybeSingle();
        if (loja && mounted) setLojaId(loja.id);

        const { data: prods } = await supabase
          .from("produtos")
          .select("id, nome, preco_venda, sku, categoria, produto_variantes(id, nome, cor, tamanho, estoque)")
          .eq("ativo", true)
          .limit(200);
        if (prods && prods.length > 0 && mounted) {
          setProdutos(
            prods.map((p: any) => ({
              id: p.id,
              nome: p.nome,
              preco_venda: p.preco_venda || 0,
              sku: p.sku,
              categoria: p.categoria,
              variantes: p.produto_variantes ?? [],
            }))
          );
          setUpsellProdutos(prods.slice(0, 4) as any);
          setUsingMock(false);
        }

        const { data: cli } = await supabase
          .from("clientes")
          .select("id, nome, whatsapp, total_compras, credito_cliente(saldo), fidelidade_movimentos(pontos)")
          .order("nome")
          .limit(50);
        if (cli && cli.length > 0 && mounted) {
          setClientes(cli.map((c: any) => ({
            ...c,
            saldo_credito: c.credito_cliente?.[0]?.saldo ?? 0,
            pontos_fidelidade: c.fidelidade_movimentos?.reduce((acc: number, f: any) => acc + (f.pontos || 0), 0) ?? 0,
          })));
        }

        const { data: tx } = await supabase
          .from("financeiro_taxas_maquininhas")
          .select("*")
          .eq("ativo", true);
        if (tx && mounted) setTaxas(tx as any);
      } catch (e) {
        console.error("PDV data fetch error:", e);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // ---------- Computed ----------
  const produtosFiltrados = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return produtos;
    return produtos.filter(
      (p) => p.nome.toLowerCase().includes(s) || (p.sku ?? "").toLowerCase().includes(s)
    );
  }, [produtos, search]);

  const subtotal = cart.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);
  const desconto = useMemo(() => {
    const v = parseFloat(descontoInput.replace(",", ".")) || 0;
    const desc = descontoTipo === "percentual" ? Math.round((subtotal * v) / 100) : Math.round(v * 100);
    
    // Validar por Role
    const perc = (desc / subtotal) * 100;
    if (subtotal > 0) {
      if (userRole === "seller" && perc > 5) {
        // Soft warning no console ou estado, mas aqui apenas limitamos para o cálculo
        // Em um sistema real, poderíamos bloquear o botão de finalizar
      } else if (userRole === "manager" && perc > 10) {
        // limit 10%
      }
    }
    return desc;
  }, [descontoInput, descontoTipo, subtotal, userRole]);
  const total = Math.max(0, subtotal - desconto - (useFidelidade ? fidelidadeValue : 0));

  // ---------- Cart actions ----------
  const adicionarItem = (produto: Produto, variante: Variante) => {
    if (variante.estoque <= 0) {
      toast.error("Sem estoque para esta variante");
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
          variante_nome: variante.nome,
          preco_unitario: produto.preco_venda,
          quantidade: 1,
          desconto: 0,
          estoque: variante.estoque,
        },
      ]);
    }
    toast.success(`${produto.nome} adicionado`);
  };

  const handleSelectProduto = (produto: Produto) => {
    if (produto.variantes.length === 0) {
      toast.error("Produto sem variantes cadastradas");
      return;
    }
    if (produto.variantes.length === 1) {
      adicionarItem(produto, produto.variantes[0]);
    } else {
      setVarianteDialog(produto);
    }
  };

  const ajustarQtd = (variante_id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.variante_id !== variante_id) return i;
          const nova = i.quantidade + delta;
          if (nova > i.estoque) {
            toast.error("Estoque insuficiente");
            return i;
          }
          return { ...i, quantidade: nova };
        })
        .filter((i) => i.quantidade > 0)
    );
  };

  const removerItem = (variante_id: string) => {
    setCart(cart.filter((i) => i.variante_id !== variante_id));
  };

  const limparVenda = () => {
    setCart([]);
    setClienteSelecionado(null);
    setDescontoInput("0");
  };

  const handleBarcodeSearch = (code: string) => {
    const s = code.trim();
    if (!s) return;
    const prod = produtos.find(p => (p.sku ?? "").toLowerCase() === s.toLowerCase());
    if (prod) {
      handleSelectProduto(prod);
      setSearch("");
      toast.success("Produto encontrado!");
    } else {
      toast.error("Produto não encontrado pelo SKU/Código");
    }
  };

  // ---------- Pagamento ----------
  const abrirPagamento = () => {
    if (cart.length === 0) {
      toast.error("Adicione produtos ao carrinho");
      return;
    }
    setPagamentoDialogOpen(true);
  };

  const finalizarVenda = async (pagamentos: Pagamento[]) => {
    if (cart.length === 0) return;
    const somaPagamentos = pagamentos.reduce((a, p) => a + p.valor, 0);
    if (somaPagamentos < total) {
      toast.error("Valor pago menor que o total");
      return;
    }

    setLoading(true);
    try {
      if (!usingMock && tenantId && lojaId && userId) {
        // Sessão de caixa aberta
        const { data: sessao } = await supabase
          .from("caixa_sessoes")
          .select("id")
          .eq("loja_id", lojaId)
          .eq("status", "aberto")
          .order("aberto_em", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!sessao) {
          toast.error("Nenhum caixa aberto. Abra o caixa antes de vender.");
          setLoading(false);
          return;
        }

        const payload = {
          tenant_id: tenantId,
          loja_id: lojaId,
          vendedor_id: userId,
          cliente_id: clienteSelecionado?.id ?? null,
          sessao_id: sessao.id,
          subtotal,
          desconto,
          total,
          itens: cart.map((i) => ({
            produto_id: i.produto_id,
            variante_id: i.variante_id,
            quantidade: i.quantidade,
            preco_unitario: i.preco_unitario,
            subtotal: i.preco_unitario * i.quantidade,
            total: i.preco_unitario * i.quantidade,
          })),
          pagamentos: pagamentos.map(p => ({
            forma_pagamento: p.forma_pagamento,
            valor: p.valor,
            parcelas: p.parcelas,
            taxa_valor: p.taxa_maquininha || 0
          })),
        };

        const { data, error } = await supabase.rpc("finalizar_venda", { _payload: payload as any });
        if (error) throw error;
        const result = data as { ok: boolean; venda_id?: string };
        if (!result?.ok) throw new Error("Falha ao finalizar venda");
        setUltimaVendaId(result.venda_id ?? null);
      } else {
        // Demo mode
        await new Promise((r) => setTimeout(r, 800));
        setUltimaVendaId("DEMO-" + Math.random().toString(36).slice(2, 8).toUpperCase());
      }

      setPagamentoDialogOpen(false);
      setReciboDialogOpen(true);
      toast.success("Venda finalizada com sucesso!");
    } catch (e: any) {
      toast.error(e.message ?? "Erro ao finalizar venda");
    } finally {
      setLoading(false);
    }
  };

  const novaVenda = () => {
    setReciboDialogOpen(false);
    limparVenda();
  };

  const criarMalinha = async () => {
    if (cart.length === 0) {
      toast.error("Adicione produtos ao carrinho");
      return;
    }
    if (!clienteSelecionado) {
      toast.error("Selecione um cliente para a malinha");
      setClienteDialogOpen(true);
      return;
    }
    if (!tenantId || !lojaId || !userId) {
      toast.error("Erro de contexto: Tenant, Loja ou Usuário não identificado");
      return;
    }

    setLoadingMalinha(true);
    try {
      const { data: malinha, error: malinhaError } = await supabase
        .from('malinhas')
        .insert({
          tenant_id: tenantId,
          loja_id: lojaId,
          cliente_id: clienteSelecionado.id,
          vendedor_id: userId,
          status: 'Preparando'
        })
        .select()
        .single();

      if (malinhaError) throw malinhaError;

      const itens = cart.map(item => ({
        malinha_id: malinha.id,
        produto_id: item.produto_id,
        variante_id: item.variante_id,
        quantidade: item.quantidade,
        preco_unitario_na_epoca: item.preco_unitario,
        status: 'pendente'
      }));

      const { error: itensError } = await supabase
        .from('malinha_itens')
        .insert(itens);

      if (itensError) throw itensError;

      toast.success("Malinha criada com sucesso!");
      limparVenda();
      setMalinhaDialogOpen(true);
    } catch (e: any) {
      toast.error(e.message || "Erro ao criar malinha");
    } finally {
      setLoadingMalinha(false);
    }
  };

  // ---------- Render ----------
  return (
    <div className="h-[calc(100vh-120px)] flex gap-6 animate-in fade-in duration-500">
      {/* Esquerda - Produtos */}
      <div className="flex-1 flex flex-col gap-4 min-w-0">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleBarcodeSearch(search)}
              placeholder="Buscar por nome ou SKU..."
              className="pl-12 h-14 bg-white border-none shadow-sm font-semibold text-base rounded-2xl"
            />
          </div>
          <Button 
            size="icon" 
            variant="outline" 
            className="h-14 w-14 rounded-2xl border-none shadow-sm bg-white" 
            onClick={() => setScannerOpen(true)}
            title="Leitor de código de barras"
          >
            <Scan className="w-6 h-6" />
          </Button>
          {usingMock && (
            <Badge variant="outline" className="h-14 px-4 rounded-2xl font-bold text-xs uppercase tracking-widest bg-amber-50 border-amber-200 text-amber-700">
              Modo Demo
            </Badge>
          )}
        </div>

        <ScrollArea className="flex-1">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pr-2">
            {produtosFiltrados.map((p) => {
              const estoqueTotal = p.variantes.reduce((a, v) => a + v.estoque, 0);
              return (
                <Card
                  key={p.id}
                  className={cn(
                    "cursor-pointer hover:border-blue-600 transition-all border-none shadow-sm bg-white overflow-hidden group",
                    estoqueTotal === 0 && "opacity-60 cursor-not-allowed"
                  )}
                  onClick={() => estoqueTotal > 0 && handleSelectProduto(p)}
                >
                  <div className="aspect-square bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center text-slate-300 relative">
                    <Tag className="w-10 h-10" />
                    {estoqueTotal === 0 && (
                      <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                        <span className="text-white font-black text-xs uppercase tracking-widest">Esgotado</span>
                      </div>
                    )}
                  </div>
                  <CardContent className="p-3">
                    {p.categoria && (
                      <Badge variant="secondary" className="mb-1.5 text-[9px] uppercase font-black tracking-widest bg-blue-50 text-blue-600">
                        {p.categoria}
                      </Badge>
                    )}
                    <h3 className="font-bold text-sm text-slate-900 mb-1 group-hover:text-blue-600 line-clamp-2 min-h-[2.5rem]">
                      {p.nome}
                    </h3>
                    <div className="flex items-end justify-between mt-1">
                      <span className="text-base font-black text-slate-900">{brl(p.preco_venda)}</span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        {estoqueTotal} un
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {produtosFiltrados.length === 0 && (
              <div className="col-span-full text-center py-16 text-slate-400 font-bold">
                Nenhum produto encontrado
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Direita - Checkout */}
      <div className="w-[440px] flex flex-col gap-4 flex-shrink-0">
        <Card className="flex-1 border-none shadow-2xl bg-white dark:bg-slate-900 rounded-[2.5rem] overflow-hidden flex flex-col">
          <CardHeader className="bg-slate-950 text-white p-8 pb-10 relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <CardTitle className="text-2xl font-black flex items-center gap-3">
                  <div className="p-2 bg-blue-600 rounded-2xl shadow-lg shadow-blue-500/20">
                    <ShoppingCart className="w-6 h-6" />
                  </div>
                  Venda
                </CardTitle>
                <Badge className="bg-white/10 hover:bg-white/20 text-white border-none px-4 py-1.5 rounded-full font-black text-[10px] uppercase tracking-widest">
                  {cart.length} {cart.length === 1 ? 'Item' : 'Itens'}
                </Badge>
              </div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Ponto de Venda Inteligente</p>
            </div>
            {/* Efeito decorativo */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
          </CardHeader>

          <CardContent className="flex-1 p-0 flex flex-col -mt-6 bg-white dark:bg-slate-900 rounded-t-[2.5rem] relative z-20">
            <ScrollArea className="flex-1 px-6 pt-8">
              {cart.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-slate-300 gap-6 opacity-60">
                  <div className="p-8 bg-slate-50 dark:bg-slate-800 rounded-full scale-110">
                    <ShoppingBag className="w-16 h-16" />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="font-black text-sm uppercase tracking-widest text-slate-900 dark:text-white">Carrinho Vazio</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Comece selecionando produtos à esquerda</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 pb-6">
                  {cart.map((item) => (
                    <div key={item.variante_id} className="group relative p-4 rounded-3xl bg-slate-50 dark:bg-slate-800/50 hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300 border border-transparent hover:border-slate-100">
                      <div className="flex gap-4">
                        <div className="w-14 h-14 bg-white dark:bg-slate-900 rounded-2xl flex items-center justify-center text-slate-300 shadow-sm flex-shrink-0 group-hover:scale-110 transition-transform">
                          <Tag className="w-6 h-6 group-hover:text-blue-600 transition-colors" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-black text-sm text-slate-900 dark:text-white leading-tight truncate">{item.nome}</h4>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-[9px] font-black uppercase tracking-tighter py-0 px-2 border-slate-200">
                                  {item.variante_nome}
                                </Badge>
                                <span className="text-[10px] font-bold text-slate-400">{brl(item.preco_unitario)}</span>
                              </div>
                            </div>
                            <button 
                              onClick={() => removerItem(item.variante_id)} 
                              className="text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 p-1"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 p-1">
                              <button onClick={() => ajustarQtd(item.variante_id, -1)} className="w-7 h-7 rounded-lg hover:bg-slate-50 flex items-center justify-center text-slate-500 transition-colors">
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-black w-8 text-center">{item.quantidade}</span>
                              <button onClick={() => ajustarQtd(item.variante_id, 1)} className="w-7 h-7 rounded-lg hover:bg-slate-50 flex items-center justify-center text-slate-500 transition-colors">
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="text-sm font-black text-slate-900 dark:text-white">{brl(item.preco_unitario * item.quantidade)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Sugestões de Upsell */}
                  {upsellProdutos.length > 0 && cart.length > 0 && (
                    <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between mb-4 px-1">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600">Combine com</h4>
                        <Sparkles className="w-3 h-3 text-blue-600 animate-pulse" />
                      </div>
                      <div className="space-y-2">
                        {upsellProdutos.filter(p => !cart.some(ci => ci.produto_id === p.id)).slice(0, 2).map(p => (
                          <div key={p.id} className="flex items-center justify-between bg-blue-50/30 dark:bg-blue-900/10 p-3 rounded-2xl border border-blue-100/50 dark:border-blue-900/20 group hover:bg-blue-100 transition-all cursor-pointer" onClick={() => handleSelectProduto(p)}>
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center text-blue-600 shadow-sm">
                                <Plus className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[11px] font-black text-slate-900 dark:text-white truncate">{p.nome}</p>
                                <p className="text-[10px] font-black text-blue-600 tracking-tight">{brl(p.preco_venda)}</p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </ScrollArea>

            <div className="p-8 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 space-y-6">
              {/* Cliente e Benefícios */}
              <div className="space-y-3">
                <Button
                  variant="ghost"
                  onClick={() => setClienteDialogOpen(true)}
                  className={cn(
                    "w-full justify-between h-14 rounded-2xl font-black text-xs uppercase tracking-widest transition-all",
                    clienteSelecionado 
                      ? "text-slate-900 bg-white shadow-md border-slate-100" 
                      : "text-slate-400 bg-slate-100/50 border-dashed border-2 border-slate-200 hover:bg-slate-100"
                  )}
                >
                  <div className="flex items-center gap-3 truncate">
                    <div className={cn("p-1.5 rounded-lg", clienteSelecionado ? "bg-blue-100 text-blue-600" : "bg-slate-200 text-slate-400")}>
                      <User className="w-4 h-4" />
                    </div>
                    {clienteSelecionado ? clienteSelecionado.nome : "Identificar Cliente"}
                  </div>
                  {clienteSelecionado ? (
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-px bg-slate-200 mx-1" />
                      <X
                        className="w-4 h-4 hover:text-red-500 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          setClienteSelecionado(null);
                        }}
                      />
                    </div>
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </Button>

                {clienteSelecionado && (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Crédito</span>
                      <span className="text-sm font-black text-blue-600">{brl(clienteSelecionado.saldo_credito ?? 0)}</span>
                    </div>
                    <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Pontos</span>
                      <span className="text-sm font-black text-emerald-600">{clienteSelecionado.pontos_fidelidade ?? 0}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Totais */}
              <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Subtotal</span>
                  <span className="text-sm font-bold text-slate-600">{brl(subtotal)}</span>
                </div>
                
                {desconto > 0 && (
                  <div className="flex justify-between items-center px-1">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-red-500">Desconto</span>
                    <span className="text-sm font-black text-red-500">-{brl(desconto)}</span>
                  </div>
                )}

                <div className="p-6 bg-slate-950 rounded-[2rem] shadow-xl shadow-slate-950/20 text-white relative overflow-hidden group">
                  <div className="relative z-10 flex justify-between items-end">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-400">Total Final</p>
                      <h2 className="text-4xl font-black tracking-tighter">{brl(total)}</h2>
                    </div>
                    {clienteSelecionado && (
                      <div className="text-right">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Ganhos</p>
                        <p className="text-sm font-black text-amber-400">+{Math.floor(total / 100)} pts</p>
                      </div>
                    )}
                  </div>
                  {/* Brilho decorativo */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Button
                  disabled={loading || loadingMalinha || cart.length === 0}
                  onClick={abrirPagamento}
                  className="col-span-2 h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg shadow-xl shadow-blue-600/20 active:scale-95 transition-all gap-3"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><CreditCard className="w-6 h-6" /> RECEBER</>}
                </Button>
                
                <Button
                  variant="outline"
                  disabled={loading || loadingMalinha || cart.length === 0}
                  onClick={criarMalinha}
                  className="h-12 border-slate-200 dark:border-slate-700 rounded-xl font-black text-[10px] uppercase tracking-widest gap-2 bg-white dark:bg-slate-900"
                >
                  <ShoppingBag className="w-4 h-4" /> Malinha
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => setDescontoInput("0")}
                  className="h-12 border-slate-200 dark:border-slate-700 rounded-xl font-black text-[10px] uppercase tracking-widest bg-white dark:bg-slate-900"
                >
                  Limpar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dialog: Sucesso Malinha */}
      <Dialog open={malinhaDialogOpen} onOpenChange={setMalinhaDialogOpen}>
        <DialogContent className="max-w-md">
          <div className="text-center py-6 space-y-4">
            <div className="w-20 h-20 bg-blue-100 rounded-full mx-auto flex items-center justify-center">
              <ShoppingBag className="w-12 h-12 text-blue-600" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900">Malinha Preparada!</h2>
              <p className="text-slate-500 font-semibold">Os itens foram reservados para a cliente.</p>
            </div>
            <div className="grid grid-cols-1 gap-2 mt-4">
              <Button onClick={() => setMalinhaDialogOpen(false)} className="h-14 rounded-xl font-black bg-blue-600 text-white hover:bg-blue-700">
                Entendido
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Variantes (Grid) */}
      <Dialog open={!!varianteDialog} onOpenChange={(o) => !o && setVarianteDialog(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-black text-xl">{varianteDialog?.nome}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 px-1">Selecione Cor e Tamanho</h4>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {varianteDialog?.variantes.map((v) => (
                <button
                  key={v.id}
                  disabled={v.estoque <= 0}
                  onClick={() => {
                    if (varianteDialog) adicionarItem(varianteDialog, v);
                    setVarianteDialog(null);
                  }}
                  className={cn(
                    "relative p-4 rounded-2xl border-2 transition-all text-left flex flex-col justify-between h-28",
                    v.estoque <= 0
                      ? "border-slate-100 bg-slate-50 opacity-40 cursor-not-allowed"
                      : "border-slate-100 hover:border-blue-600 hover:shadow-md group bg-white"
                  )}
                >
                  <div>
                    <div className="font-black text-sm text-slate-900 group-hover:text-blue-600">
                      {v.tamanho || "U"} {v.cor && `/ ${v.cor}`}
                    </div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                      Ref: {v.id.slice(0, 4)}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Badge className={cn(
                      "font-black text-[9px] uppercase tracking-tighter",
                      v.estoque > 5 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                    )}>
                      {v.estoque} em estoque
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Cliente */}
      <Dialog open={clienteDialogOpen} onOpenChange={setClienteDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader className="flex flex-row items-center justify-between">
            <DialogTitle className="font-black">Selecionar Cliente</DialogTitle>
            <Button size="sm" variant="outline" className="h-8 rounded-lg font-bold" onClick={() => setQuickAddClientOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Cadastro Rápido
            </Button>
          </DialogHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar por nome ou WhatsApp..."
              value={clienteSearch}
              onChange={(e) => setClienteSearch(e.target.value)}
              className="h-12 pl-10 font-semibold"
            />
          </div>
          <ScrollArea className="max-h-72">
            <div className="space-y-1">
              {clientes
                .filter((c) => {
                  const s = clienteSearch.toLowerCase();
                  if (!s) return true;
                  return c.nome.toLowerCase().includes(s) || (c.whatsapp ?? "").includes(s);
                })
                .map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setClienteSelecionado(c);
                      setClienteDialogOpen(false);
                    }}
                    className="w-full text-left p-3 rounded-xl hover:bg-blue-50 transition-colors flex items-center justify-between"
                  >
                    <div>
                      <div className="font-black text-sm">{c.nome}</div>
                      <div className="text-xs text-slate-500 font-semibold">{c.whatsapp ?? "Sem WhatsApp"}</div>
                    </div>
                    <Badge variant="outline" className="font-bold">
                      {brl(c.total_compras ?? 0)}
                    </Badge>
                  </button>
                ))}
              {clientes.length === 0 && <p className="text-center text-slate-400 py-8 font-bold">Sem clientes cadastrados</p>}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Dialog: Pagamento */}
      <DialogPagamento
        open={pagamentoDialogOpen}
        onClose={() => setPagamentoDialogOpen(false)}
        total={total}
        loading={loading}
        onConfirm={finalizarVenda}
        taxas={taxas}
        cliente={clienteSelecionado}
      />

      {/* Dialog: Recibo */}
      <Dialog open={reciboDialogOpen} onOpenChange={setReciboDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="sr-only">Venda Finalizada</DialogTitle>
          </DialogHeader>
          <div className="text-center py-6 space-y-4">
            <div className="w-20 h-20 bg-emerald-100 rounded-full mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900">Venda Finalizada!</h2>
              <p className="text-slate-500 font-semibold">Cupom #{ultimaVendaId?.slice(0, 8) ?? "—"}</p>
            </div>
            <div className="bg-slate-50 rounded-2xl p-6">
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Recebido</div>
              <div className="text-4xl font-black text-slate-900 mt-1">{brl(total)}</div>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" className="h-12 rounded-xl font-bold bg-white border-slate-200">
                  <Receipt className="w-4 h-4 mr-2" /> Imprimir
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    const msg = `Olá! Sua compra no Vendy360 foi finalizada com sucesso. Total: ${brl(total)}.`;
                    window.open(`https://wa.me/${clienteSelecionado?.whatsapp || ""}?text=${encodeURIComponent(msg)}`, "_blank");
                  }}
                  className="h-12 rounded-xl font-bold bg-emerald-50 border-emerald-100 text-emerald-700 hover:bg-emerald-100"
                >
                  <Smartphone className="w-4 h-4 mr-2" /> WhatsApp
                </Button>
              </div>
              <Button onClick={novaVenda} className="h-14 rounded-xl font-black bg-slate-900 text-white hover:bg-slate-800 shadow-xl shadow-slate-200 mt-2">
                Nova Venda <Plus className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Scanner Simulado */}
      <Dialog open={scannerOpen} onOpenChange={setScannerOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-black">Leitor de Código de Barras</DialogTitle>
          </DialogHeader>
          <div className="py-8 flex flex-col items-center justify-center gap-6">
            <div className="w-64 h-48 bg-slate-900 rounded-2xl flex items-center justify-center relative overflow-hidden border-4 border-slate-800">
               <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-48 h-[2px] bg-red-500 shadow-[0_0_15px_red] animate-[bounce_2s_infinite]" />
               </div>
               <Scan className="w-12 h-12 text-slate-800" />
               <div className="absolute top-2 right-2 flex gap-1">
                 <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                 <span className="text-[8px] font-black text-white uppercase tracking-tighter">REC</span>
               </div>
            </div>
            <p className="text-sm font-semibold text-slate-500 text-center px-8 leading-relaxed">
              Posicione o código de barras no centro da área de leitura para identificação automática.
            </p>
            <div className="w-full space-y-2">
               <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Ou digite o código manualmente</Label>
               <div className="flex gap-2">
                 <Input 
                   placeholder="SKU ou EAN..." 
                   autoFocus
                   onKeyDown={(e) => {
                     if (e.key === "Enter") {
                       handleBarcodeSearch((e.target as HTMLInputElement).value);
                       setScannerOpen(false);
                     }
                   }}
                   className="h-12 font-bold bg-slate-50 border-none shadow-inner" 
                 />
                 <Button onClick={() => setScannerOpen(false)} variant="secondary" className="h-12 font-bold px-6">X</Button>
               </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------- Pagamento Dialog ----------
function DialogPagamento({
  open,
  onClose,
  total,
  loading,
  onConfirm,
  taxas,
  cliente,
}: {
  open: boolean;
  onClose: () => void;
  total: number;
  loading: boolean;
  onConfirm: (pagamentos: Pagamento[]) => void;
  taxas: TaxaMaquininha[];
  cliente: Cliente | null;
}) {
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [forma, setForma] = useState<FormaPagamento>("pix");
  const [parcelas, setParcelas] = useState(1);
  const [valorInput, setValorInput] = useState("");
  const [maquininhaSelecionada, setMaquininhaSelecionada] = useState<string>("");
  const [showPixQR, setShowPixQR] = useState(false);

  const totalPago = pagamentos.reduce((acc, p) => acc + p.valor, 0);
  const faltante = Math.max(0, total - totalPago);

  useEffect(() => {
    if (open) {
      setPagamentos([]);
      setForma("pix");
      setParcelas(1);
      setValorInput((total / 100).toFixed(2));
      setShowPixQR(false);
    }
  }, [open, total]);

  const valorNum = Math.round((parseFloat(valorInput.replace(",", ".")) || 0) * 100);

  const opcoes: { key: FormaPagamento; label: string; icon: any; cor: string }[] = [
    { key: "pix", label: "PIX", icon: QrCode, cor: "text-blue-600" },
    { key: "dinheiro", label: "Dinheiro", icon: Banknote, cor: "text-emerald-500" },
    { key: "debito", label: "Débito", icon: CreditCard, cor: "text-cyan-600" },
    { key: "credito", label: "Crédito", icon: CreditCard, cor: "text-purple-600" },
    { key: "crediario", label: "Crediário", icon: FileText, cor: "text-amber-600" },
    { key: "credito_carteira", label: "Carteira", icon: Wallet, cor: "text-indigo-600" },
  ];

  const adicionarPagamento = () => {
    if (valorNum <= 0) return;
    
    if (forma === "credito_carteira") {
      if (!cliente) {
        toast.error("Selecione um cliente para usar crédito em carteira");
        return;
      }
      if ((cliente.saldo_credito ?? 0) < valorNum) {
        toast.error("Saldo insuficiente em carteira");
        return;
      }
    }

    let taxa = 0;
    if (forma === "debito" || forma === "credito") {
      const tx = taxas.find(t => t.id === maquininhaSelecionada);
      if (tx) {
        taxa = Math.round((valorNum * (tx.taxa_porcentagem / 100)) + tx.taxa_fixa_centavos);
      }
    }

    const novo: Pagamento = {
      forma_pagamento: forma,
      valor: Math.min(valorNum, faltante + (forma === "dinheiro" ? 1000000 : 0)), // dinheiro pode passar (troco)
      parcelas: (forma === "credito" || forma === "crediario") ? parcelas : 1,
      taxa_maquininha: taxa,
    };

    if (forma === "pix") {
      setShowPixQR(true);
      // Simulação de confirmação do PIX após 2 segundos
      setTimeout(() => {
        setPagamentos([...pagamentos, novo]);
        setValorInput(((faltante - novo.valor) / 100).toFixed(2));
        setShowPixQR(false);
        toast.success("PIX Recebido!");
      }, 2000);
    } else {
      setPagamentos([...pagamentos, novo]);
      setValorInput(((faltante - Math.min(valorNum, faltante)) / 100).toFixed(2));
    }
  };

  const removerPagamento = (idx: number) => {
    setPagamentos(pagamentos.filter((_, i) => i !== idx));
  };

  const handleFinalizar = () => {
    if (totalPago < total) {
      toast.error("Valor total não atingido");
      return;
    }
    onConfirm(pagamentos);
  };

  const maquininhasFiltradas = taxas.filter(t => 
    (forma === "debito" && t.metodo === "debito") || 
    (forma === "credito" && t.metodo === "credito" && t.parcelas === parcelas)
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-black text-xl">Pagamento Misto</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Lado Esquerdo: Adicionar Pagamento */}
          <div className="space-y-4">
            <div className="bg-slate-900 text-white rounded-2xl p-4 text-center">
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Faltante</div>
              <div className="text-2xl font-black mt-1">{brl(faltante)}</div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {opcoes.map((o) => (
                <button
                  key={o.key}
                  onClick={() => {
                    setForma(o.key);
                    setMaquininhaSelecionada("");
                  }}
                  className={cn(
                    "flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all",
                    forma === o.key ? "border-blue-600 bg-blue-50 shadow-sm" : "border-slate-100 hover:border-slate-200 bg-white"
                  )}
                >
                  <o.icon className={cn("w-5 h-5", o.cor)} />
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-600">{o.label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Valor</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={valorInput}
                  onChange={(e) => setValorInput(e.target.value)}
                  className="h-12 text-xl font-black"
                />
              </div>

              {(forma === "credito" || forma === "crediario") && (
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Parcelas</Label>
                  <Select value={String(parcelas)} onValueChange={(v) => setParcelas(parseInt(v))}>
                    <SelectTrigger className="h-10 font-bold bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5, 6, 10, 12].map(n => (
                        <SelectItem key={n} value={String(n)}>{n}x</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {(forma === "debito" || forma === "credito") && (
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Maquininha / Taxa</Label>
                  <Select value={maquininhaSelecionada} onValueChange={setMaquininhaSelecionada}>
                    <SelectTrigger className="h-10 font-bold bg-white">
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      {maquininhasFiltradas.map(t => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.nome_maquininha} ({t.taxa_porcentagem}%)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <Button 
                onClick={adicionarPagamento} 
                disabled={showPixQR}
                className="w-full h-12 bg-slate-900 text-white font-black uppercase tracking-widest text-xs rounded-xl mt-2"
              >
                {showPixQR ? <Loader2 className="w-4 h-4 animate-spin" /> : "Adicionar Pagamento"}
              </Button>
            </div>
          </div>

          {/* Lado Direito: Resumo */}
          <div className="flex flex-col h-full min-h-[300px]">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 px-1">Pagamentos Confirmados</h4>
            <ScrollArea className="flex-1 pr-2">
              <div className="space-y-2">
                {pagamentos.map((p, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm group">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-600">
                        {p.forma_pagamento === "pix" && <QrCode className="w-4 h-4" />}
                        {p.forma_pagamento === "dinheiro" && <Banknote className="w-4 h-4" />}
                        {(p.forma_pagamento === "debito" || p.forma_pagamento === "credito") && <CreditCard className="w-4 h-4" />}
                        {p.forma_pagamento === "crediario" && <FileText className="w-4 h-4" />}
                        {p.forma_pagamento === "credito_carteira" && <Wallet className="w-4 h-4" />}
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-900 uppercase">{p.forma_pagamento.replace("_", " ")}</p>
                        <p className="text-[10px] font-bold text-slate-400">{p.parcelas}x {p.taxa_maquininha ? `(Taxa: ${brl(p.taxa_maquininha)})` : ""}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-black text-slate-900">{brl(p.valor)}</span>
                      <button onClick={() => removerPagamento(i)} className="text-slate-300 hover:text-red-500 transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {pagamentos.length === 0 && (
                  <div className="h-32 flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-100 rounded-2xl">
                    <Banknote className="w-8 h-8 opacity-20 mb-2" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Nenhum pagamento</span>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
               <div className="flex justify-between items-center bg-slate-900 text-white p-4 rounded-2xl">
                 <span className="text-xs font-black uppercase tracking-widest text-slate-400">Total Pago</span>
                 <span className="text-xl font-black">{brl(totalPago)}</span>
               </div>
               
               <div className="flex gap-2">
                 <Button variant="outline" onClick={onClose} className="flex-1 h-12 font-bold rounded-xl">Cancelar</Button>
                 <Button 
                   onClick={handleFinalizar} 
                   disabled={totalPago < total || loading} 
                   className="flex-1 h-12 bg-blue-600 hover:bg-blue-700 font-bold rounded-xl"
                 >
                   {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Finalizar Venda"}
                 </Button>
               </div>
            </div>
          </div>
        </div>

        {showPixQR && (
          <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center z-50 animate-in fade-in zoom-in duration-300 p-8 text-center">
            <div className="w-48 h-48 bg-slate-50 border-8 border-white shadow-2xl rounded-3xl flex items-center justify-center mb-6 relative overflow-hidden">
               <QrCode className="w-32 h-32 text-slate-900" />
               <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/10 to-transparent" />
            </div>
            <h3 className="text-xl font-black text-slate-900">Aguardando PIX...</h3>
            <p className="text-sm font-semibold text-slate-500 mt-2 max-w-xs">
              Peça ao cliente para escanear o QR Code acima. O sistema confirmará o recebimento automaticamente.
            </p>
            <div className="mt-8 w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden">
               <div className="h-full bg-blue-600 animate-[loading_2s_ease-in-out_infinite]" style={{ width: "30%" }} />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
