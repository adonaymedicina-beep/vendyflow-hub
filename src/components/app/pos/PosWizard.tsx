/**
 * VENDY360-DOC — Wizard do PDV
 * Arquivo: src/components/app/pos/PosWizard.tsx
 *
 * Fluxo: Cliente → Produtos → Carrinho → Finalização (aba Pagamento removida).
 */

import { useNavigate } from "@tanstack/react-router";
import { useBrindesAtivos } from "@/components/brindes/BrindesPanel";
import { useCoOcorrencia, useOfertasPdv } from "@/hooks/use-ofertas-pdv";
import {
  aplicarOfertasAceitas,
  avaliarOfertas,
  sugerirCombinam,
  sugerirParaCompletar,
} from "@/lib/ofertas-pdv";
import React, { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { invalidateDashboardQueries } from "@/hooks/use-dashboard-realtime";
import { reportError } from "@/lib/report-error.functions";
import { reportError as reportErrorClient } from "@/lib/report-error";
import { WizardProgress } from "./WizardProgress";
import { ClienteStage } from "./stages/ClienteStage";
import { ProdutosStage } from "./stages/ProdutosStage";
import { CarrinhoStage } from "./stages/CarrinhoStage";
import { PagamentoStage } from "./stages/PagamentoStage";
import { PreflightBlocker } from "./PreflightBlocker";
import { FinalizacaoStage } from "./stages/FinalizacaoStage";
import { PosTelaUnica } from "./PosTelaUnica";

const steps = ["Cliente", "Produtos", "Carrinho", "Pagamento", "Finalização"];

export interface CupomAplicado {
  id: string;
  codigo: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
}

export const PosWizard = ({ modo = "classico" }: { modo?: "classico" | "novo" }) => {
  const novo = modo === "novo";
  const [formaRapida, setFormaRapida] = useState<string>("dinheiro");
  const { tenantId } = useTenant();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [vendaNumero, setVendaNumero] = useState<string | null>(null);
  const [vendaId, setVendaId] = useState<string | null>(null);
  // Totais oficiais retornados pelo backend (fonte de verdade após finalizar)
  const [totaisServidor, setTotaisServidor] = useState<{
    subtotal: number;
    desconto: number;
    total: number;
  } | null>(null);
  const [trocoServidor, setTrocoServidor] = useState<number>(0);

  const [clienteSelecionado, setClienteSelecionado] = useState<any>(null);
  const [cart, setCart] = useState<any[]>([]);
  const [vendedoresSelecionados, setVendedoresSelecionados] = useState<any[]>([]);
  const [descontoVenda, setDescontoVenda] = useState<{ tipo: "percent" | "reais"; valor: number }>({
    tipo: "percent",
    valor: 0,
  });
  const [observacao, setObservacao] = useState("");
  const [cupomAplicado, setCupomAplicado] = useState<CupomAplicado | null>(null);
  const [pagamentos, setPagamentos] = useState<any[]>([]);
  const [taxas, setTaxas] = useState<any[]>([]);
  const [saldoCliente, setSaldoCliente] = useState<number>(0);
  // Loja ativa do PDV (principal do tenant) e sessão de caixa dessa loja.
  // Ambos são pré-requisitos: sem loja o onboarding está incompleto; sem caixa
  // aberto vendas em dinheiro/pix/cartão/boleto são bloqueadas.
  const [lojaAtiva, setLojaAtiva] = useState<{ id: string; nome: string } | null>(null);
  const [lojaError, setLojaError] = useState<string | null>(null);
  const [sessaoCaixa, setSessaoCaixa] = useState<{ id: string } | null>(null);
  const [caixaError, setCaixaError] = useState<string | null>(null);
  // Chave de idempotência: gerada uma única vez por "tentativa de venda" e reenviada em
  // caso de retry. Regerada quando o carrinho é resetado (após venda ou cancelamento).
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => crypto.randomUUID());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setCurrentUserId(data?.user?.id ?? null);
    })();
  }, []);

  // Carrega saldo de crédito/troca do cliente sempre que a seleção mudar.
  useEffect(() => {
    (async () => {
      if (!tenantId || !clienteSelecionado?.id) {
        setSaldoCliente(0);
        return;
      }
      try {
        const { data, error } = await supabase
          .from("credito_cliente")
          .select("saldo")
          .eq("tenant_id", tenantId)
          .eq("cliente_id", clienteSelecionado.id)
          .maybeSingle();
        if (error) throw error;
        setSaldoCliente((data as any)?.saldo ?? 0);
      } catch (e) {
        console.warn("Falha ao carregar saldo do cliente:", e);
        setSaldoCliente(0);
      }
    })();
  }, [tenantId, clienteSelecionado?.id]);

  const [clientes, setClientes] = useState<any[]>([]);
  const [produtosBase, setProdutos] = useState<any[]>([]);
  const [reservasAtivas, setReservasAtivas] = useState<any[]>([]);
  // Estoque disponível = estoque − reservas de OUTRAS clientes (a cliente que reservou pode comprar a própria peça).
  const produtos = React.useMemo(() => {
    const porVariante = new Map<string, number>();
    reservasAtivas.forEach((r: any) => {
      if (clienteSelecionado?.id && r.cliente_id === clienteSelecionado.id) return;
      porVariante.set(r.variante_id, (porVariante.get(r.variante_id) ?? 0) + (r.quantidade ?? 0));
    });
    return produtosBase.map((p: any) => ({
      ...p,
      variantes: (p.variantes || []).map((v: any) => ({
        ...v,
        estoque: Math.max(0, (v.estoque_fisico ?? v.estoque ?? 0) - (porVariante.get(v.id) ?? 0)),
      })),
    }));
  }, [produtosBase, reservasAtivas, clienteSelecionado?.id]);
  const [vendedores, setVendedores] = useState<any[]>([]);

  useEffect(() => {
    if (tenantId) loadInitialData(tenantId);
  }, [tenantId]);

  // Devolve o que acabou de ler além de gravar no estado. Quem chama dentro de
  // um handler (finalizarVenda) PRECISA usar o retorno: setState do React é
  // assíncrono, e ler `lojaAtiva`/`sessaoCaixa` logo após o await devolveria o
  // valor do render anterior — era isso que fazia a venda acusar "caixa
  // fechado" logo depois de abrir o caixa e só funcionar no segundo clique.
  const loadLojaESessao = React.useCallback(async (): Promise<{
    loja: { id: string; nome: string } | null;
    sessao: { id: string } | null;
  }> => {
    if (!tenantId) return { loja: null, sessao: null };
    setLojaError(null);
    setCaixaError(null);
    const { data: lojaRow, error: lojaErr } = await supabase
      .from("lojas")
      .select("id, nome, is_principal")
      .eq("tenant_id", tenantId)
      .eq("ativa", true)
      .order("is_principal", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (lojaErr) {
      setLojaError(lojaErr.message);
      setLojaAtiva(null);
      setSessaoCaixa(null);
      return { loja: null, sessao: null };
    }
    if (!lojaRow) {
      setLojaAtiva(null);
      setSessaoCaixa(null);
      return { loja: null, sessao: null };
    }
    const loja = { id: (lojaRow as any).id, nome: (lojaRow as any).nome };
    setLojaAtiva(loja);

    const { data: sessao, error: sessErr } = await supabase
      .from("caixa_sessoes")
      .select("id")
      .eq("tenant_id", tenantId)
      .eq("loja_id", loja.id)
      .eq("status", "aberto")
      .order("aberto_em", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (sessErr) {
      setCaixaError(sessErr.message);
      setSessaoCaixa(null);
      return { loja, sessao: null };
    }
    const sessaoAtual = sessao ? { id: (sessao as any).id } : null;
    setSessaoCaixa(sessaoAtual);
    return { loja, sessao: sessaoAtual };
  }, [tenantId]);

  useEffect(() => {
    loadLojaESessao();
  }, [loadLojaESessao]);

  // Formas de pagamento que NÃO exigem caixa aberto (usam saldo/carteira/crediário).
  const formasSemCaixa = ["credito_loja", "credito_carteira", "saldo_troca", "crediario"];
  const requiresCaixa =
    pagamentos.length === 0
      ? true // default é dinheiro
      : pagamentos.some((p: any) => !formasSemCaixa.includes(p.forma_pagamento));

  const loadInitialData = async (tid: string) => {
    if (!tid) return;

    // Produtos — filtro explícito por tenant_id além da RLS
    try {
      const { data: prods, error: prodsErr } = await supabase
        .from("produtos")
        .select("*, produto_variantes(*)")
        .eq("tenant_id", tid)
        .eq("ativo", true)
        .eq("produto_variantes.ativo", true)
        .limit(100);

      if (prodsErr) throw prodsErr;
      if (prods) {
        const { data: res } = await supabase
          .from("reservas_pecas")
          .select("variante_id, cliente_id, quantidade")
          .eq("tenant_id", tid)
          .eq("status", "ativa")
          .gt("expira_em", new Date().toISOString());
        setReservasAtivas(res ?? []);
        setProdutos(
          prods.map((p: any) => ({
            ...p,
            variantes: (p.produto_variantes || []).map((v: any) => ({
              ...v,
              estoque_fisico: v.estoque,
            })),
          })),
        );
      }
    } catch (error) {
      console.error("Error loading PDV produtos:", error);
      toast.error("Não foi possível carregar os produtos desta loja.");
    }

    // Clientes — filtro explícito por tenant_id
    try {
      const { data: clis, error: clisErr } = await supabase
        .from("clientes")
        .select("*")
        .eq("tenant_id", tid)
        .limit(50);
      if (clisErr) throw clisErr;
      if (clis) setClientes(clis);
    } catch (error) {
      console.error("Error loading PDV clientes:", error);
      toast.error("Não foi possível carregar os clientes desta loja.");
    }

    // Vendedores (tenant_members) — já filtrado por tenant_id
    try {
      const { data: vends, error: vendsErr } = await supabase
        .from("tenant_members")
        .select("id, user_id, role, comissao_percentual, nome, avatar_url")
        .eq("tenant_id", tid)
        .in("role", ["vendedor", "gerente", "admin", "caixa"])
        .eq("ativo", true);
      if (vendsErr) throw vendsErr;

      if (vends) {
        setVendedores(
          vends.map((v: any) => ({
            id: v.user_id,
            member_id: v.id,
            nome: v.nome ?? "Usuário",
            avatar_url: v.avatar_url ?? null,
            cargo:
              v.role === "admin"
                ? "Administrador"
                : v.role === "gerente"
                  ? "Gerente"
                  : v.role === "caixa"
                    ? "Caixa"
                    : "Vendedor",
            comissao_percentual: v.comissao_percentual ?? 5,
          })),
        );
      }
    } catch (error) {
      console.error("Error loading PDV vendedores:", error);
      toast.error("Não foi possível carregar a equipe de vendas.");
    }

    // Taxas de maquininhas — usadas para seleção e estimativa no PDV.
    // O snapshot definitivo é gravado no banco pela RPC finalizar_venda.
    try {
      const { data: taxasData, error: taxasErr } = await (supabase as any)
        .from("financeiro_taxas_maquininhas")
        .select(
          "id, nome_maquininha, metodo, parcelas, taxa_porcentagem, taxa_fixa_centavos, prazo_recebimento_dias",
        )
        .eq("tenant_id", tid)
        .eq("ativo", true);
      if (taxasErr) throw taxasErr;
      setTaxas((taxasData as any[]) || []);
    } catch (error) {
      console.error("Error loading PDV taxas:", error);
      // Falha na carga não bloqueia venda — sem taxas apenas não sugere maquininha.
    }
  };

  const handleNext = () =>
    setCurrentStep((prev) => (novo ? steps.length : Math.min(prev + 1, steps.length)));
  const handleBack = () => {
    // Na primeira etapa não há etapa anterior: o botão sai do PDV em vez de ficar sem efeito.
    if (currentStep <= 1) {
      navigate({ to: "/app/hoje" });
      return;
    }
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const subtotalBruto = cart.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);

  // ATENÇÃO: a aritmética abaixo espelha EXATAMENTE public.finalizar_venda.
  // O banco trabalha só com centavos inteiros: desconto percentual usa floor(),
  // desconto em reais usa arredondamento na conversão para centavos. Sem isso o
  // total calculado aqui fica fracionário, o pagamento enviado é arredondado
  // pelo Postgres e a RPC rejeita a venda com "Pagamentos não fecham com o
  // total da venda".
  const subtotal = cart.reduce((acc, i) => {
    const bruto = i.preco_unitario * i.quantidade;
    const desc =
      i.desconto_tipo === "percent"
        ? Math.floor((bruto * (i.desconto_valor || 0)) / 100)
        : Math.round((i.desconto_valor || 0) * 100);
    return acc + Math.max(0, bruto - desc);
  }, 0);

  const descontoManualCents =
    descontoVenda.tipo === "percent"
      ? Math.floor((subtotal * descontoVenda.valor) / 100)
      : Math.round(descontoVenda.valor * 100);

  // O cupom é aplicado sobre o subtotal líquido e limitado ao que sobra depois
  // do desconto manual — mesma regra do least(...)/greatest(...) da RPC.
  const descontoCupomBrutoCents = cupomAplicado
    ? cupomAplicado.discount_type === "percentage"
      ? Math.floor((subtotal * (cupomAplicado.discount_value || 0)) / 100)
      : Math.round((cupomAplicado.discount_value || 0) * 100)
    : 0;
  const descontoCupomCents = Math.min(
    descontoCupomBrutoCents,
    Math.max(subtotal - descontoManualCents, 0),
  );

  const descontoVendaCents = descontoManualCents + descontoCupomCents;
  const totalVenda = Math.max(0, subtotal - descontoVendaCents);

  // Brinde por meta: quanto falta, brindes liberados e o escolhido.
  const { data: brindesAtivos = [] } = useBrindesAtivos(tenantId);
  const [pedidoDescontoId, setPedidoDescontoId] = useState<string | null>(null);
  const [brindeEscolhidoId, setBrindeEscolhidoId] = useState<string | "nenhum" | null>(null);
  const brindesLiberados = brindesAtivos.filter((b) => totalVenda >= b.valor_minimo);
  const proximoBrinde = brindesAtivos.find((b) => totalVenda < b.valor_minimo) ?? null;
  const brindeEfetivo =
    brindeEscolhidoId === "nenhum"
      ? null
      : (brindesLiberados.find((b) => b.id === brindeEscolhidoId) ??
        brindesLiberados[brindesLiberados.length - 1] ??
        null);
  const descontoTotalCents = Math.max(0, subtotalBruto - totalVenda);

  // Ofertas do PDV (upsell): desconto liberado por valor/quantidade, aceito com um toque.
  const { data: ofertasAtivas = [] } = useOfertasPdv(tenantId, true);
  const { data: coMap = {} } = useCoOcorrencia(tenantId);
  const [ofertasAceitas, setOfertasAceitas] = useState<Set<string>>(() => new Set());
  const custosProdutos = React.useMemo(() => {
    const m: Record<string, number | undefined> = {};
    for (const p of produtos) {
      const c = Number(p.preco_custo);
      if (c > 0) m[p.id] = c;
    }
    return m;
  }, [produtos]);
  React.useEffect(() => {
    if (ofertasAtivas.length === 0 && ofertasAceitas.size === 0) return;
    const novo = aplicarOfertasAceitas(ofertasAtivas, cart, custosProdutos, ofertasAceitas);
    if (novo !== cart) setCart(novo);
  }, [ofertasAtivas, ofertasAceitas, cart, custosProdutos]);
  const statusOfertas = React.useMemo(
    () => avaliarOfertas(ofertasAtivas, cart, custosProdutos, ofertasAceitas),
    [ofertasAtivas, cart, custosProdutos, ofertasAceitas],
  );
  const sugestoesOfertas = React.useMemo(() => {
    if (cart.length === 0) return { completar: [] as any[], combinam: [] as any[] };
    const idsCart = cart.map((i: any) => i.produto_id);
    const cands = produtos.map((p: any) => ({
      ...p,
      estoque: (p.variantes ?? []).reduce((a: number, v: any) => a + (v.estoque ?? 0), 0),
    }));
    const faltaValor = statusOfertas.find(
      (s) => s.estado === "faltam" && s.oferta.tipo === "valor",
    );
    return {
      completar: faltaValor ? sugerirParaCompletar(faltaValor.falta, idsCart, cands) : [],
      combinam: sugerirCombinam(idsCart, coMap, cands),
    };
  }, [cart, produtos, coMap, statusOfertas]);

  // Sugestões "Compre Junto": produtos ativos com estoque que NÃO estão no cart.
  // Heurística mínima (top por preço desc, limit 6) — pode evoluir para consultar
  // upsell_config/eventos por co-ocorrência sem afetar o contrato do stage.
  const sugestoesCompreJunto = React.useMemo(() => {
    const idsNoCart = new Set(cart.map((i: any) => i.produto_id));
    const comEstoque = produtos.filter((p: any) => {
      if (idsNoCart.has(p.id)) return false;
      const variantes = p.variantes ?? p.produto_variantes ?? [];
      return variantes.some((v: any) => (v.estoque ?? 0) > 0);
    });
    return [...comEstoque]
      .sort((a: any, b: any) => (b.preco_venda ?? 0) - (a.preco_venda ?? 0))
      .slice(0, 6);
  }, [produtos, cart]);

  // Adiciona sugestão do Compre Junto na primeira variante com estoque disponível.
  const adicionarSugestao = (produto: any) => {
    const variantes = produto.variantes ?? produto.produto_variantes ?? [];
    const variante = variantes.find((v: any) => (v.estoque ?? 0) > 0);
    if (!variante) {
      toast.error("Sem estoque disponível para esta sugestão.");
      return;
    }
    const existing = cart.find((i: any) => i.variante_id === variante.id);
    if (existing) {
      if (existing.quantidade + 1 > variante.estoque) {
        toast.error("Estoque insuficiente.");
        return;
      }
      setCart(
        cart.map((i: any) =>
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
          variante_nome: variante.nome ?? "Padrão",
          preco_unitario: produto.preco_venda,
          quantidade: 1,
          estoque: variante.estoque,
          desconto_tipo: "percent",
          desconto_valor: 0,
        },
      ]);
      toast.success(`${produto.nome} adicionado ao carrinho!`);
    }
  };

  // Auto-inicializa vendedores com o usuário logado a 100% quando entra no
  // step do Carrinho sem seleção prévia (fluxo mais comum: operador vende para si).
  useEffect(() => {
    if (novo ? currentStep >= 5 : currentStep !== 3) return;
    if (vendedoresSelecionados.length > 0) return;
    if (!currentUserId) return;
    const self = vendedores.find((v: any) => v.id === currentUserId);
    if (self) {
      setVendedoresSelecionados([{ ...self, participacao: 100 }]);
    }
  }, [novo, currentStep, currentUserId, vendedores, vendedoresSelecionados.length]);

  const resetVenda = () => {
    setCurrentStep(1);
    setFormaRapida("dinheiro");
    setCart([]);
    setOfertasAceitas(new Set());
    setClienteSelecionado(null);
    setVendedoresSelecionados([]);
    setDescontoVenda({ tipo: "percent", valor: 0 });
    setBrindeEscolhidoId(null);
    setPedidoDescontoId(null);
    setObservacao("");
    setVendaNumero(null);
    setVendaId(null);
    setCupomAplicado(null);
    setTotaisServidor(null);
    setTrocoServidor(0);
    // Nova venda → nova chave de idempotência.
    setIdempotencyKey(crypto.randomUUID());
  };

  // Dispara emissão de NFC-e de forma fire-and-forget (não bloqueia o recibo).
  // Só chama se o módulo fiscal estiver ATIVO para o tenant — caso contrário
  // a função silenciaria mesmo, mas evitamos a requisição.
  const dispararEmissaoNfce = async (vId: string, tId: string) => {
    try {
      const { data: cfg } = await supabase
        .from("configuracoes_fiscais")
        .select("ativo")
        .eq("tenant_id", tId)
        .maybeSingle();
      if (!cfg?.ativo) return;
      // Fire-and-forget: NÃO usamos await na resposta para não bloquear a UI.
      void supabase.functions.invoke("emitir-nfce", { body: { venda_id: vId } }).catch((e) => {
        console.warn("[nfce] falha ao invocar emissão:", e);
        void reportError({ data: { context: "pos.nfce.invoke", error: e, tenant_id: tId } });
      });
    } catch (e) {
      console.warn("[nfce] erro ao checar config fiscal:", e);
      void reportError({ data: { context: "pos.nfce.config", error: e, tenant_id: tId } });
    }
  };

  const invalidarTudo = () => {
    invalidateDashboardQueries(queryClient);
    [
      "dashboard",
      "vendas",
      "estoque",
      "financeiro",
      "caixa",
      "metas",
      "metas-desempenho",
      "goal-progress",
      "clientes",
      "historico-vendas",
      "fin-receita",
      "fin-despesas",
      "fin-ticket",
      "estoque-classificacao",
      "crm-funil-clientes",
      "cupons",
      "caixa_vendas_sessao",
      "caixa_movimentacoes",
      "caixa_sessao",
    ].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
  };

  const finalizarVenda = async () => {
    if (cart.length === 0) {
      toast.error("Carrinho vazio");
      return;
    }
    if (!tenantId) {
      toast.error("Tenant não identificado");
      return;
    }

    // Validação de pagamentos que exigem saldo do cliente (credito_loja / saldo_troca)
    const formasSaldo = ["credito_loja", "credito_carteira", "saldo_troca"];
    const usoSaldo = (pagamentos || [])
      .filter((p: any) => formasSaldo.includes(p.forma_pagamento))
      .reduce((s: number, p: any) => s + (Number(p.valor) || 0), 0);
    if (usoSaldo > 0) {
      if (!clienteSelecionado?.id) {
        toast.error("Selecione um cliente para usar Crédito da Loja ou Saldo de Troca.");
        return;
      }
      if (usoSaldo > saldoCliente) {
        toast.error(
          `Saldo insuficiente. Disponível: R$ ${(saldoCliente / 100).toFixed(2)} — solicitado: R$ ${(usoSaldo / 100).toFixed(2)}`,
        );
        return;
      }
    }

    setLoading(true);
    try {
      // 1) Vendedores — rateio explícito. Se nada foi escolhido, cai para o
      //    usuário logado com 100%. A RPC valida que a soma dos percentuais = 100.
      const { data: userData } = await supabase.auth.getUser();
      const loggedUserId = userData?.user?.id ?? null;
      const vendedoresParaPayload =
        vendedoresSelecionados.length > 0
          ? vendedoresSelecionados.map((v: any) => ({
              id: v.id,
              percentual: Number(v.participacao ?? v.percentual ?? 0),
            }))
          : loggedUserId
            ? [{ id: loggedUserId, percentual: 100 }]
            : [];
      if (vendedoresParaPayload.length === 0) {
        throw new Error("Selecione ao menos uma vendedora antes de finalizar a venda.");
      }
      const somaPct = vendedoresParaPayload.reduce((s, v) => s + (v.percentual || 0), 0);
      if (Math.abs(somaPct - 100) > 0.01) {
        throw new Error(
          `A soma da participação das vendedoras deve ser 100% (atual: ${somaPct}%).`,
        );
      }
      const vendedorId = vendedoresParaPayload[0].id;

      // 2) Itens precisam de variante_id
      const itemSemVariante = cart.find((i: any) => !i.variante_id);
      if (itemSemVariante) {
        throw new Error(
          `O produto "${itemSemVariante.nome ?? "sem nome"}" não tem variante de estoque cadastrada.`,
        );
      }

      // 3) Loja ativa — deve existir. Se não existe, é falha de onboarding,
      //    NÃO algo para o PDV consertar em silêncio.
      const { loja, sessao } = await loadLojaESessao();
      if (!loja) {
        throw new Error(
          "Nenhuma loja ativa configurada. Configure sua loja em Configurações antes de vender.",
        );
      }

      // 4) Caixa aberto — obrigatório para pagamentos em dinheiro/pix/cartão/boleto.
      //    NÃO abre automaticamente com saldo 0 (destruiria o controle de caixa).
      const precisaCaixa = requiresCaixa;
      if (precisaCaixa && !sessao) {
        throw new Error(`Abra o caixa da loja "${loja.nome}" antes de finalizar a venda.`);
      }

      const pagamentosFinal =
        pagamentos.length > 0
          ? pagamentos
          : [{ forma_pagamento: "dinheiro", valor: totalVenda, parcelas: 1 }];

      // Payload: NÃO enviamos subtotal/desconto/total nem preco_unitario.
      // O banco recalcula tudo a partir de produto_variantes/produtos/cupons.
      const payload = {
        tenant_id: tenantId,
        loja_id: loja.id,
        sessao_id: sessao?.id ?? null,
        cliente_id: clienteSelecionado?.id ?? null,
        vendedor_id: vendedorId,
        vendedores: vendedoresParaPayload,
        observacao,
        cupom_id: cupomAplicado?.id ?? null,
        idempotency_key: idempotencyKey,
        pedido_desconto_id: pedidoDescontoId,
        desconto_tipo: descontoVenda.tipo === "percent" ? "percent" : "reais",
        desconto_valor: descontoVenda.valor,
        itens: cart.map((i: any) => ({
          produto_id: i.produto_id,
          variante_id: i.variante_id,
          quantidade: i.quantidade,
          desconto_tipo: i.desconto_tipo ?? "percent",
          desconto_valor: i.desconto_valor ?? 0,
        })),
        pagamentos: pagamentosFinal.map((p: any) => ({
          forma_pagamento: p.forma_pagamento,
          valor: p.valor,
          parcelas: p.parcelas ?? 1,
          taxa_valor: p.taxa_valor ?? 0,
          maquininha_nome: p.maquininha_nome ?? null,
          taxa_porcentagem_aplicada: p.taxa_porcentagem_aplicada ?? null,
          taxa_fixa_aplicada_centavos: p.taxa_fixa_aplicada_centavos ?? null,
          // Troco (dinheiro): opcional. Só é enviado quando o operador informou
          // um valor recebido maior que o valor do pagamento.
          valor_recebido:
            p.forma_pagamento === "dinheiro" &&
            p.valor_recebido != null &&
            p.valor_recebido > p.valor
              ? p.valor_recebido
              : undefined,
        })),
      };

      const { data, error } = await supabase.rpc("finalizar_venda" as any, { _payload: payload });
      if (error) throw error;

      const resp = (data as any) ?? {};
      const novaVendaId: string | null = resp.venda_id ?? null;
      setVendaId(novaVendaId);
      setVendaNumero(resp.numero || `#${(novaVendaId ?? "").slice(-8).toUpperCase()}`);
      // Guarda os totais oficiais do banco para exibir na tela de finalização
      setTotaisServidor({
        subtotal: Number(resp.subtotal ?? 0),
        desconto: Number(resp.desconto ?? 0),
        total: Number(resp.total ?? 0),
      });
      setTrocoServidor(Number(resp.troco ?? 0));
      toast.success("Venda finalizada com sucesso! 🎉");

      // Dispara emissão fiscal em paralelo — não bloqueia o recibo
      if (novaVendaId && tenantId) {
        void dispararEmissaoNfce(novaVendaId, tenantId);
      }

      // Consumo do cupom (usage_count + cupom_usos) é feito atomicamente
      // dentro da RPC finalizar_venda. Nada a fazer aqui.

      invalidarTudo();

      // Brinde por meta: registra a concessão (idempotente no banco).
      if (novaVendaId && tenantId && brindeEfetivo) {
        const { data: g, error: gErr } = await supabase.rpc("conceder_brinde" as any, {
          _tenant: tenantId,
          _venda: novaVendaId,
          _brinde: brindeEfetivo.id,
        });
        if (gErr) {
          toast.error(`Venda feita, mas o brinde não foi registrado: ${gErr.message}`);
        } else if ((g as any)?.concedido) {
          toast.success(`Brinde entregue: ${brindeEfetivo.descricao}`);
        }
      }

      // Indicação: concede o crédito (uma única vez) quando a cliente indicada compra.
      if (clienteSelecionado?.id) {
        void supabase.rpc("conceder_credito_indicacao" as any, {
          p_cliente: clienteSelecionado.id,
        });
      }

      // O segmento do cliente é recalculado dentro da própria RPC
      // finalizar_venda, depois que subtotal/desconto/total já foram gravados.
      // A chamada direta a atualizar_segmento_cliente que existia aqui não
      // funcionava: o EXECUTE dessa função é revogado de `authenticated`
      // (migration 20260707235648), então toda venda com cliente disparava um
      // "permission denied" silencioso e um insert extra em app_errors.

      if (clienteSelecionado?.id && clienteSelecionado?.whatsapp) {
        try {
          const token = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
          await supabase.from("csat_tokens").insert({
            tenant_id: tenantId,
            loja_id: loja!.id,
            cliente_id: clienteSelecionado.id,
            atendente_id: vendedorId,
            token,
            canal: "whatsapp",
            contexto: "pos_venda",
            expira_em: new Date(Date.now() + 7 * 86400000).toISOString(),
          });
        } catch (e) {
          console.warn("CSAT token não gerado:", e);
          void reportError({ data: { context: "pos.csat.token", error: e, tenant_id: tenantId } });
        }
      }

      handleNext();
    } catch (err: any) {
      void reportErrorClient("pdv.finalizar_venda", err, { tenant_id: tenantId });
      const msg =
        err?.message || err?.hint || err?.details || "Erro desconhecido ao finalizar a venda.";
      if (msg.includes("excede o limite do cargo")) {
        const pct = parseFloat((msg.match(/\(([\d.,]+)/)?.[1] ?? "0").replace(",", "."));
        toast.error(msg, {
          duration: 12000,
          action: {
            label: "Pedir aprovação",
            onClick: async () => {
              const { data: ped, error: pedErr } = await supabase.rpc("pedir_desconto" as any, {
                _tenant: tenantId,
                _percentual: pct,
                _descricao: `Venda no PDV`,
                _valor: Math.round(totalVenda),
              });
              if (pedErr) return toast.error("Não foi possível pedir: " + pedErr.message);
              setPedidoDescontoId(ped as string);
              toast.success(
                "Pedido enviado à gerente. Quando ela aprovar em Configurações → Descontos, finalize de novo.",
              );
            },
          },
        });
      } else if (msg.includes("Feature PDV")) {
        toast.error("PDV não habilitado para este plano.");
      } else if (msg.includes("Estoque insuficiente") || msg.includes("estoque_nao_negativo")) {
        // Tenta identificar qual item está sem estoque a partir do UUID citado.
        const uuidMatch = msg.match(
          /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
        );
        const varianteId = uuidMatch?.[0];
        const item = varianteId
          ? cart.find((c: any) => c.varianteId === varianteId || c.variante_id === varianteId)
          : null;
        const nome = item?.nome || item?.produto_nome || item?.produtoNome;
        toast.error(
          nome
            ? `Sem estoque suficiente para "${nome}". A venda foi cancelada.`
            : "Sem estoque suficiente para um dos itens do carrinho. A venda foi cancelada.",
        );
      } else {
        toast.error(`Erro ao finalizar venda: ${msg}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-6 animate-in fade-in duration-500">
      {!novo && <WizardProgress currentStep={currentStep} steps={steps} />}

      {novo && currentStep < 5 && (
        <PosTelaUnica
          produtos={produtos}
          cart={cart}
          setCart={setCart}
          cliente={clienteSelecionado}
          vendedores={vendedores}
          vendedoresSelecionados={vendedoresSelecionados}
          setVendedoresSelecionados={setVendedoresSelecionados}
          subtotal={subtotal}
          descontoVendaCents={descontoVendaCents}
          totalVenda={totalVenda}
          brinde={{
            proximo: proximoBrinde,
            liberados: brindesLiberados,
            escolhidoId: brindeEfetivo?.id ?? "nenhum",
            onEscolher: setBrindeEscolhidoId,
          }}
          ofertas={{
            status: statusOfertas,
            sugestoes: sugestoesOfertas,
            onAceitar: (id: string) => setOfertasAceitas((a) => new Set(a).add(id)),
            onDesfazer: (id: string) =>
              setOfertasAceitas((a) => {
                const n = new Set(a);
                n.delete(id);
                return n;
              }),
          }}
          lojaNome={lojaAtiva?.nome ?? null}
          caixaAberto={!!sessaoCaixa}
          forma={formaRapida}
          setForma={setFormaRapida}
          renderCliente={(fechar) => (
            <ClienteStage
              clienteSelecionado={clienteSelecionado}
              onSelect={setClienteSelecionado}
              onContinue={fechar}
              onBack={fechar}
              clientes={clientes}
            />
          )}
          renderAjustes={(fechar) => (
            <CarrinhoStage
              cart={cart}
              setCart={setCart}
              descontoVenda={descontoVenda}
              setDescontoVenda={setDescontoVenda}
              observacao={observacao}
              setObservacao={setObservacao}
              vendedoresSelecionados={vendedoresSelecionados}
              setVendedoresSelecionados={setVendedoresSelecionados}
              vendedoresDisponiveis={vendedores}
              subtotal={subtotal}
              totalVenda={totalVenda}
              descontoVendaCents={descontoVendaCents}
              cupomAplicado={cupomAplicado}
              setCupomAplicado={setCupomAplicado}
              descontoCupomCents={descontoCupomCents}
              onContinue={fechar}
              onBack={fechar}
              loading={loading}
            />
          )}
          renderPagamento={(fechar) =>
            !lojaAtiva ? (
              <PreflightBlocker
                titulo="Nenhuma loja configurada"
                descricao={
                  lojaError ??
                  "Configure a loja da sua operação antes de vender. Isso é feito uma única vez, no onboarding."
                }
                acaoLabel="Ir para Configurações"
                acaoHref="/app/configuracoes"
                onBack={fechar}
              />
            ) : requiresCaixa && !sessaoCaixa ? (
              <PreflightBlocker
                titulo={`Caixa da loja "${lojaAtiva.nome}" está fechado`}
                descricao={
                  caixaError ??
                  "Abra o caixa (com o fundo de troco correto) antes de registrar vendas em dinheiro, pix, cartão ou boleto. Pagamentos por crédito da loja, saldo de troca e crediário não exigem caixa aberto."
                }
                acaoLabel="Abrir caixa"
                acaoHref="/app/caixa"
                onBack={fechar}
                onRefresh={loadLojaESessao}
              />
            ) : (
              <PagamentoStage
                totalVenda={totalVenda}
                pagamentos={pagamentos}
                setPagamentos={setPagamentos}
                onContinue={finalizarVenda}
                onBack={fechar}
                cliente={clienteSelecionado}
                taxas={taxas}
                saldoCliente={saldoCliente}
                loading={loading}
                formaInicial={formaRapida}
              />
            )
          }
        />
      )}

      <div className={novo && currentStep < 5 ? "hidden" : "flex-1 min-h-0 overflow-hidden"}>
        {!novo && currentStep === 1 && (
          <ClienteStage
            clienteSelecionado={clienteSelecionado}
            onSelect={setClienteSelecionado}
            onContinue={handleNext}
            onBack={handleBack}
            clientes={clientes}
          />
        )}

        {!novo && currentStep === 2 && (
          <ProdutosStage
            produtos={produtos}
            cart={cart}
            setCart={setCart}
            onContinue={handleNext}
            onBack={handleBack}
          />
        )}

        {!novo && currentStep === 3 && (
          <CarrinhoStage
            cart={cart}
            setCart={setCart}
            descontoVenda={descontoVenda}
            setDescontoVenda={setDescontoVenda}
            observacao={observacao}
            setObservacao={setObservacao}
            vendedoresSelecionados={vendedoresSelecionados}
            setVendedoresSelecionados={setVendedoresSelecionados}
            vendedoresDisponiveis={vendedores}
            subtotal={subtotal}
            totalVenda={totalVenda}
            descontoVendaCents={descontoVendaCents}
            cupomAplicado={cupomAplicado}
            setCupomAplicado={setCupomAplicado}
            descontoCupomCents={descontoCupomCents}
            onContinue={handleNext}
            onBack={handleBack}
            loading={loading}
          />
        )}

        {!novo &&
          currentStep === 4 &&
          (!lojaAtiva ? (
            <PreflightBlocker
              titulo="Nenhuma loja configurada"
              descricao={
                lojaError ??
                "Configure a loja da sua operação antes de vender. Isso é feito uma única vez, no onboarding."
              }
              acaoLabel="Ir para Configurações"
              acaoHref="/app/configuracoes"
              onBack={handleBack}
            />
          ) : requiresCaixa && !sessaoCaixa ? (
            <PreflightBlocker
              titulo={`Caixa da loja "${lojaAtiva.nome}" está fechado`}
              descricao={
                caixaError ??
                "Abra o caixa (com o fundo de troco correto) antes de registrar vendas em dinheiro, pix, cartão ou boleto. Pagamentos por crédito da loja, saldo de troca e crediário não exigem caixa aberto."
              }
              acaoLabel="Abrir caixa"
              acaoHref="/app/caixa"
              onBack={handleBack}
              onRefresh={loadLojaESessao}
            />
          ) : (
            <PagamentoStage
              totalVenda={totalVenda}
              pagamentos={pagamentos}
              setPagamentos={setPagamentos}
              onContinue={finalizarVenda}
              onBack={handleBack}
              cliente={clienteSelecionado}
              taxas={taxas}
              saldoCliente={saldoCliente}
              loading={loading}
            />
          ))}

        {currentStep === 5 && (
          <FinalizacaoStage
            venda={{
              id: vendaId,
              cart,
              pagamentos:
                pagamentos.length > 0
                  ? pagamentos
                  : [
                      {
                        forma_pagamento: "dinheiro",
                        valor: totaisServidor?.total ?? totalVenda,
                        parcelas: 1,
                      },
                    ],
              vendedores: vendedoresSelecionados,
              total: totaisServidor?.total ?? totalVenda,
              subtotal: totaisServidor?.subtotal ?? subtotalBruto,
              desconto: totaisServidor?.desconto ?? descontoTotalCents,
              cliente: clienteSelecionado,
              numero: vendaNumero,
              troco: trocoServidor,
              observacao: observacao || null,
              cupom: cupomAplicado
                ? {
                    codigo: (cupomAplicado as any).codigo ?? null,
                    nome: (cupomAplicado as any).nome ?? null,
                  }
                : null,
            }}
            onNovaVenda={resetVenda}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
};
