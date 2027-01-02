/**
 * VENDY360-DOC — Formulário de Produto
 * Arquivo: src/components/estoque/ProdutoForm.tsx
 *
 * Cria/edita produto, variantes, preços, fotos e categoria.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Supabase).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { Link, useNavigate } from "@tanstack/react-router";
import { Switch } from "@/components/ui/switch";
import { PrecoSugerido } from "@/components/estoque/PrecoSugerido";
import { useEffect, useMemo, useState } from "react";
import { useTenant } from "@/hooks/use-tenant";
import { useMultiLojaStore } from "@/hooks/use-multi-loja";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  IconPlus,
  IconTrash,
  IconLoader2,
  IconSearch,
  IconFileText,
  IconPhoto,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

const CSOSN_OPTIONS = [
  { value: "101", label: "101 - Tributada pelo Simples Nacional com permissão de crédito" },
  { value: "102", label: "102 - Tributada pelo Simples Nacional sem permissão de crédito" },
  { value: "103", label: "103 - Isenção do ICMS no Simples Nacional para faixa de receita" },
  { value: "201", label: "201 - Tributada com permissão de crédito e cobrança de ICMS por ST" },
  { value: "202", label: "202 - Tributada sem permissão de crédito e com cobrança de ICMS por ST" },
  {
    value: "203",
    label: "203 - Isenção do ICMS no Simples para faixa com cobrança de ICMS por ST",
  },
  { value: "300", label: "300 - Imune" },
  { value: "400", label: "400 - Não tributada pelo Simples Nacional" },
  { value: "500", label: "500 - ICMS cobrado anteriormente por ST ou por antecipação" },
  { value: "900", label: "900 - Outros" },
];

const CST_OPTIONS = [
  { value: "00", label: "00 - Tributada integralmente" },
  { value: "10", label: "10 - Tributada e com cobrança de ICMS por ST" },
  { value: "20", label: "20 - Com redução de base de cálculo" },
  { value: "30", label: "30 - Isenta/não tributada e com cobrança de ICMS por ST" },
  { value: "40", label: "40 - Isenta" },
  { value: "41", label: "41 - Não tributada" },
  { value: "50", label: "50 - Suspensão" },
  { value: "51", label: "51 - Diferimento" },
  { value: "60", label: "60 - ICMS cobrado anteriormente por ST" },
  { value: "70", label: "70 - Com redução de base de cálculo e cobrança de ICMS por ST" },
  { value: "90", label: "90 - Outras" },
];

const ORIGEM_OPTIONS = [
  { value: "0", label: "0 - Nacional, exceto as indicadas nos códigos 3 a 5" },
  { value: "1", label: "1 - Estrangeira - Importação direta, exceto a indicada no código 6" },
  {
    value: "2",
    label: "2 - Estrangeira - Adquirida no mercado interno, exceto a indicada no código 7",
  },
  {
    value: "3",
    label: "3 - Nacional, com conteúdo de importação superior a 40% e inferior ou igual a 70%",
  },
  { value: "4", label: "4 - Nacional cuja produção tenha sido feita em conformidade com PPB" },
  { value: "5", label: "5 - Nacional, com conteúdo de importação inferior ou igual a 40%" },
  {
    value: "6",
    label: "6 - Estrangeira - Importação direta, sem similar nacional, constante na CAMEX",
  },
  {
    value: "7",
    label:
      "7 - Estrangeira - Adquirida no mercado interno, sem similar nacional, constante na CAMEX",
  },
  { value: "8", label: "8 - Nacional, com conteúdo de importação superior a 70%" },
];

const UNIDADE_OPTIONS = ["UN", "PC", "KG", "M", "CX", "PAR"];

interface Variante {
  id?: string; // uuid quando já persistida — preservado no upsert
  nome: string;
  cor: string;
  tamanho: string;
  estoque: number;
  estoque_minimo: number;
  estoque_inicial: number; // valor carregado do banco; usado para detectar alteração explícita
}

interface ProdutoFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  produto?: any | null;
  /** Renderiza como página inteira (duas colunas) em vez de janela. */
  page?: boolean;
}

export function ProdutoForm({ open, onOpenChange, onSuccess, produto, page }: ProdutoFormProps) {
  const { tenantId } = useTenant();
  const navigate = useNavigate();
  const { selectedLojaId } = useMultiLojaStore();
  const [loading, setLoading] = useState(false);
  const isEdit = !!produto?.id;

  const [nome, setNome] = useState("");
  const [sku, setSku] = useState("");
  const [precoVenda, setPrecoVenda] = useState("");
  const [precoCusto, setPrecoCusto] = useState("");
  const [variantes, setVariantes] = useState<Variante[]>([
    { nome: "Padrão", cor: "", tamanho: "", estoque: 0, estoque_minimo: 0, estoque_inicial: 0 },
  ]);

  // Campos fiscais
  const [ncm, setNcm] = useState("");
  const [csosn, setCsosn] = useState("");
  const [origemMercadoria, setOrigemMercadoria] = useState("0");
  const [unidadeMedida, setUnidadeMedida] = useState("UN");
  const [ncmSearch, setNcmSearch] = useState("");
  const [fotosAtuais, setFotosAtuais] = useState<{ id: string; url_imagem: string }[]>([]);
  const [fotosNovas, setFotosNovas] = useState<File[]>([]);
  const [fotosRemover, setFotosRemover] = useState<string[]>([]);
  const [vitrineAtiva, setVitrineAtiva] = useState(false);
  const [vitrineDestaque, setVitrineDestaque] = useState(false);
  const [vitrineReserva, setVitrineReserva] = useState(true);
  const [categoriaId, setCategoriaId] = useState<string>("");
  const [fornecedorId, setFornecedorId] = useState<string>("");
  const [ean, setEan] = useState("");

  const { data: categoriasLista = [] } = useQuery({
    queryKey: ["produto-form-categorias", tenantId],
    enabled: !!tenantId && open,
    queryFn: async () => {
      const { data } = await supabase.from("categorias").select("id, nome").order("nome");
      return (data ?? []) as { id: string; nome: string }[];
    },
  });
  const { data: fornecedoresLista = [] } = useQuery({
    queryKey: ["produto-form-fornecedores", tenantId],
    enabled: !!tenantId && open,
    queryFn: async () => {
      const { data } = await supabase
        .from("fornecedores")
        .select("id, nome")
        .eq("tenant_id", tenantId as string)
        .order("nome");
      return (data ?? []) as { id: string; nome: string }[];
    },
  });
  const { data: taxaCartao = null } = useQuery({
    queryKey: ["produto-form-taxa", tenantId],
    enabled: !!tenantId && open,
    queryFn: async () => {
      const { data } = await supabase
        .from("financeiro_taxas_maquininhas")
        .select("metodo, parcelas, taxa_porcentagem, ativo")
        .eq("tenant_id", tenantId as string)
        .eq("ativo", true);
      const l = (data ?? []) as any[];
      const cred = l.find((t) => t.metodo === "credito" && Number(t.parcelas) === 1) ?? l[0];
      return cred ? Number(cred.taxa_porcentagem) : null;
    },
  });
  const [ncmOpen, setNcmOpen] = useState(false);

  // Lê configuração fiscal do tenant — define visibilidade da seção e obrigatoriedade do NCM
  const { data: configFiscal } = useQuery({
    queryKey: ["configuracoes_fiscais", tenantId],
    enabled: !!tenantId && open,
    queryFn: async () => {
      const { data } = await supabase
        .from("configuracoes_fiscais")
        .select("ativo, regime_tributario")
        .eq("tenant_id", tenantId as string)
        .maybeSingle();
      return data;
    },
  });

  const fiscalAtivo = !!configFiscal?.ativo;
  const regime = configFiscal?.regime_tributario || "simples_nacional";
  const isSimples = regime === "simples_nacional";
  const ncmObrigatorio = fiscalAtivo;

  // Busca NCM via autocomplete (tabela de referência; se vazia, retorna [] sem quebrar)
  const { data: ncmResultados = [], isFetching: ncmLoading } = useQuery({
    queryKey: ["ncm_referencia", ncmSearch],
    enabled: ncmOpen && fiscalAtivo,
    queryFn: async () => {
      let q = supabase
        .from("ncm_referencia" as any)
        .select("codigo, descricao")
        .limit(20);
      if (ncmSearch.trim()) {
        const term = ncmSearch.trim();
        if (/^\d+$/.test(term)) {
          q = q.ilike("codigo", `${term}%`);
        } else {
          q = q.ilike("descricao", `%${term}%`);
        }
      }
      const { data, error } = await q;
      if (error) return [];
      return (data as any[]) || [];
    },
  });

  useEffect(() => {
    if (!open) return;
    if (produto) {
      setNome(produto.nome || "");
      setSku(produto.sku || "");
      setPrecoVenda(
        produto.preco_venda ? (produto.preco_venda / 100).toFixed(2).replace(".", ",") : "",
      );
      setPrecoCusto(
        produto.preco_custo ? (produto.preco_custo / 100).toFixed(2).replace(".", ",") : "",
      );
      setNcm(produto.ncm || "");
      setCsosn(produto.csosn || "");
      setOrigemMercadoria(
        produto.origem_mercadoria != null ? String(produto.origem_mercadoria) : "0",
      );
      setUnidadeMedida(produto.unidade_medida || "UN");
      const vs = produto.produto_variantes || produto.variantes || [];
      setVariantes(
        vs.length
          ? vs.map((v: any) => ({
              id: v.id,
              nome: v.nome || "",
              cor: v.cor || "",
              tamanho: v.tamanho || "",
              estoque: v.estoque || 0,
              estoque_minimo: v.estoque_minimo || 0,
              estoque_inicial: v.estoque || 0,
            }))
          : [
              {
                nome: "Padrão",
                cor: "",
                tamanho: "",
                estoque: 0,
                estoque_minimo: 0,
                estoque_inicial: 0,
              },
            ],
      );
    } else {
      setNome("");
      setSku("");
      setPrecoVenda("");
      setPrecoCusto("");
      setNcm("");
      setCsosn("");
      setOrigemMercadoria("0");
      setUnidadeMedida("UN");
      setVariantes([
        { nome: "Padrão", cor: "", tamanho: "", estoque: 0, estoque_minimo: 0, estoque_inicial: 0 },
      ]);
    }
  }, [open, produto]);

  useEffect(() => {
    setFotosNovas([]);
    setFotosRemover([]);
    setFotosAtuais([]);
    setVitrineAtiva(!!produto?.vitrine_ativa);
    setVitrineDestaque(!!produto?.vitrine_destaque);
    setVitrineReserva(produto?.vitrine_reserva ?? true);
    setCategoriaId(produto?.categoria_id ?? "");
    setFornecedorId(produto?.fornecedor_id ?? "");
    setEan(produto?.ean ?? "");
    if (!open || !produto?.id) return;
    (async () => {
      const { data } = await supabase
        .from("fotos_produto")
        .select("id, url_imagem")
        .eq("produto_id", produto.id)
        .order("ordem");
      setFotosAtuais((data as any[]) || []);
    })();
  }, [
    open,
    produto?.id,
    produto?.vitrine_ativa,
    produto?.vitrine_destaque,
    produto?.vitrine_reserva,
  ]);

  const addVariante = () => {
    setVariantes([
      ...variantes,
      { nome: "", cor: "", tamanho: "", estoque: 0, estoque_minimo: 0, estoque_inicial: 0 },
    ]);
  };

  const [gradeTam, setGradeTam] = useState("");
  const [gradeCor, setGradeCor] = useState("");
  /** Gera todas as combinações de tamanhos × cores que ainda não existem. */
  const gerarGrade = () => {
    const lista = (t: string) =>
      Array.from(
        new Set(
          t
            .split(/[,;/]+/)
            .map((x) => x.trim())
            .filter(Boolean),
        ),
      );
    const tams = lista(gradeTam);
    const cores = lista(gradeCor);
    if (!tams.length && !cores.length) return toast.error("Digite os tamanhos e/ou as cores");
    const combos: { tamanho: string; cor: string }[] = [];
    for (const t of tams.length ? tams : [""])
      for (const c of cores.length ? cores : [""]) combos.push({ tamanho: t, cor: c });
    const chave = (t: string, c: string) => `${t.trim().toLowerCase()}|${c.trim().toLowerCase()}`;
    // variação vazia (a "Padrão" sem nada preenchido) dá lugar à grade
    const atuais = variantes.filter(
      (v) => v.id || v.tamanho.trim() || v.cor.trim() || Number(v.estoque) > 0,
    );
    const existentes = new Set(atuais.map((v) => chave(v.tamanho, v.cor)));
    const novas = combos
      .filter((x) => !existentes.has(chave(x.tamanho, x.cor)))
      .map((x) => ({
        nome: "",
        cor: x.cor,
        tamanho: x.tamanho,
        estoque: 0,
        estoque_minimo: 0,
        estoque_inicial: 0,
      }));
    if (!novas.length) return toast.info("Essas variações já existem");
    setVariantes([...atuais, ...novas]);
    toast.success(`${novas.length} variação(ões) criada(s). Preencha o estoque de cada uma.`);
  };

  const removeVariante = (index: number) => {
    if (variantes.length === 1) return;
    setVariantes(variantes.filter((_, i) => i !== index));
  };

  const updateVariante = (index: number, field: keyof Variante, value: string | number) => {
    const newVariantes = [...variantes];
    newVariantes[index] = { ...newVariantes[index], [field]: value };
    setVariantes(newVariantes);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) return;

    // Validação fiscal: NCM obrigatório apenas se módulo fiscal ativo
    if (fiscalAtivo && ncmObrigatorio && !/^\d{8}$/.test(ncm)) {
      toast.error("NCM é obrigatório e deve ter 8 dígitos quando o módulo fiscal está ativo.");
      return;
    }

    // Variações repetidas (mesmo tamanho e cor) confundem estoque e etiqueta
    const chaves = variantes.map(
      (v) => `${v.tamanho.trim().toLowerCase()}|${v.cor.trim().toLowerCase()}`,
    );
    if (variantes.length > 1 && new Set(chaves).size !== chaves.length) {
      toast.error("Há variações repetidas (mesmo tamanho e cor). Junte as quantidades em uma só.");
      return;
    }
    if (variantes.length > 1 && variantes.some((v) => !v.tamanho.trim() && !v.cor.trim())) {
      toast.error("Com mais de uma variação, preencha o tamanho ou a cor de cada uma.");
      return;
    }

    setLoading(true);
    try {
      // Código de barras digitado não pode ser de outro produto nem de outra variação
      const codigo = ean.trim();
      if (codigo) {
        if (!/^[0-9A-Za-z._-]{1,64}$/.test(codigo)) {
          throw new Error("Código de barras inválido: use só letras, números, ponto, hífen ou _");
        }
        const [{ data: outros }, { data: outrasVars }] = await Promise.all([
          supabase
            .from("produtos")
            .select("id, nome")
            .eq("tenant_id", tenantId)
            .or(`ean.eq.${codigo},codigo_barras.eq.${codigo}`)
            .limit(2),
          supabase
            .from("produto_variantes")
            .select("id, produto_id")
            .eq("tenant_id", tenantId)
            .eq("ean", codigo)
            .limit(2),
        ]);
        const outro = (outros ?? []).find((o: any) => o.id !== produto?.id);
        if (outro) throw new Error(`Este código de barras já é do produto "${outro.nome}"`);
        if ((outrasVars ?? []).some((v: any) => v.produto_id !== produto?.id))
          throw new Error("Este código de barras já é de uma variação de outro produto");
      }

      const produtoData: any = {
        nome,
        sku,
        preco_venda: Math.round(parseFloat(precoVenda.replace(",", ".")) * 100) || 0,
        preco_custo: Math.round(parseFloat(precoCusto.replace(",", ".")) * 100) || 0,
        unidade_medida: unidadeMedida || "UN",
        origem_mercadoria: parseInt(origemMercadoria, 10) || 0,
      };
      if (fiscalAtivo) {
        if (ncm) produtoData.ncm = ncm;
        if (csosn) produtoData.csosn = csosn;
      }

      // Chama RPC transacional. Preserva IDs, marca variantes retiradas como
      // ativo=false (soft-delete) e gera movimentacoes_estoque tipo='ajuste'
      // apenas quando o campo estoque foi realmente alterado pelo usuário.
      const rpcPayload = {
        produto_id: isEdit ? produto.id : null,
        tenant_id: tenantId,
        loja_id: selectedLojaId ?? null,
        produto: produtoData,
        variantes: variantes.map((v) => ({
          id: v.id ?? null,
          nome: v.nome || `${nome} - ${v.cor} ${v.tamanho}`.trim(),
          cor: v.cor,
          tamanho: v.tamanho,
          estoque: v.estoque,
          estoque_minimo: v.estoque_minimo,
          // true = usuário mexeu no campo (para variante existente); para nova
          // variante, o estoque informado sempre entra como valor inicial.
          estoque_alterado: v.id ? v.estoque !== v.estoque_inicial : true,
        })),
      };

      const { data: savedId, error: rpcErr } = await supabase.rpc("salvar_produto" as any, {
        _payload: rpcPayload as any,
      });
      if (rpcErr) throw rpcErr;
      const produtoId = (savedId as string | null) || (isEdit ? produto.id : null);
      if (produtoId) {
        const { error: updErr } = await supabase
          .from("produtos")
          .update({
            vitrine_ativa: vitrineAtiva,
            vitrine_destaque: vitrineDestaque,
            vitrine_reserva: vitrineReserva,
            categoria_id: categoriaId || null,
            fornecedor_id: fornecedorId || null,
            ean: ean.trim() || null,
          } as any)
          .eq("id", produtoId);
        if (updErr)
          toast.error(
            "O produto foi salvo, mas categoria, vitrine ou código não: " + updErr.message,
          );
        if (fotosRemover.length) {
          const { error: delErr } = await supabase
            .from("fotos_produto")
            .delete()
            .in("id", fotosRemover);
          if (delErr) toast.error("Não foi possível remover uma foto: " + delErr.message);
        }
        let ordem = fotosAtuais.length;
        for (const f of fotosNovas) {
          const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
          const path = `${tenantId}/${produtoId}/${crypto.randomUUID()}.${ext}`;
          const up = await supabase.storage
            .from("produto-fotos")
            .upload(path, f, { contentType: f.type });
          if (up.error) {
            toast.error("Uma foto não foi enviada: " + up.error.message);
            continue;
          }
          const url = supabase.storage.from("produto-fotos").getPublicUrl(path).data.publicUrl;
          const { error: fotoErr } = await supabase
            .from("fotos_produto")
            .insert({ produto_id: produtoId, url_imagem: url, ordem: ordem++ });
          if (fotoErr) toast.error("Foto enviada, mas não registrada: " + fotoErr.message);
        }
      }

      toast.success(
        isEdit ? "Produto atualizado!" : "Produto cadastrado com sucesso!",
        isEdit
          ? undefined
          : {
              action: {
                label: "Imprimir etiquetas",
                onClick: () => navigate({ to: "/app/etiquetas" }),
              },
              duration: 8000,
            },
      );
      if (custoN > 0 && vendaN > 0 && vendaN < custoN)
        toast.warning("Atenção: o preço de venda está abaixo do custo.");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Erro ao salvar produto");
    } finally {
      setLoading(false);
    }
  };

  const numBR = (v: string) => Number(v.replace(/\./g, "").replace(",", ".")) || 0;
  const vendaN = numBR(precoVenda);
  const custoN = numBR(precoCusto);
  const margem = vendaN > 0 && custoN > 0 ? ((vendaN - custoN) / vendaN) * 100 : null;
  const margemLiquida =
    vendaN > 0 && custoN > 0 && taxaCartao !== null
      ? ((vendaN * (1 - taxaCartao / 100) - custoN) / vendaN) * 100
      : null;
  const brlN = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const blocoBasico = (
    <>
      {/* Informações Básicas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label className="text-[13px] font-medium text-[#344054]">Nome do Produto</Label>
          <Input
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex: Vestido Midi Floral"
            className="h-10 bg-white border border-[#D0D5DD] font-normal rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-[13px] font-medium text-[#344054]">SKU Base</Label>
          <Input
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="Ex: VEST-001"
            className="h-10 bg-white border border-[#D0D5DD] font-normal rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-[13px] font-medium text-[#344054]">Preço de Venda (R$)</Label>
          <Input
            required
            value={precoVenda}
            onChange={(e) => setPrecoVenda(e.target.value)}
            placeholder="0,00"
            className="h-10 bg-white border border-[#D0D5DD] font-normal text-lg rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-[13px] font-medium text-[#344054]">Preço de Custo (R$)</Label>
          <Input
            value={precoCusto}
            onChange={(e) => setPrecoCusto(e.target.value)}
            placeholder="0,00"
            className="h-10 bg-white border border-[#D0D5DD] font-normal text-lg rounded-xl"
          />
        </div>
      </div>
      <PrecoSugerido
        custo={custoN}
        precoAtual={vendaN}
        onUsar={(v) => setPrecoVenda(v.toFixed(2).replace(".", ","))}
      />
    </>
  );
  const blocoFiscal = (
    <>
      {fiscalAtivo && (
        <>
          <Separator className="bg-slate-100" />

          {/* Seção Fiscal — visível apenas se configuracoes_fiscais.ativo = true */}
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <IconFileText stroke={1.5} className="w-4 h-4 text-blue-600" />
              <h3 className="font-semibold text-[#101828]">Dados Fiscais (NFC-e)</h3>
              <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                Regime:{" "}
                {isSimples
                  ? "Simples Nacional"
                  : regime === "lucro_presumido"
                    ? "Lucro Presumido"
                    : "Lucro Real"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* NCM com autocomplete */}
              <div className="space-y-2 md:col-span-2">
                <Label className="text-[13px] font-medium text-[#344054]">
                  NCM {ncmObrigatorio && <span className="text-red-500">*</span>}
                </Label>
                <Popover open={ncmOpen} onOpenChange={setNcmOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="w-full h-10 bg-white border border-[#D0D5DD] font-normal rounded-xl px-4 text-left flex items-center justify-between"
                    >
                      <span className={ncm ? "text-slate-900" : "text-slate-400"}>
                        {ncm || "Buscar NCM por código ou descrição..."}
                      </span>
                      <IconSearch stroke={1.5} className="w-4 h-4 text-slate-400" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="w-[--radix-popover-trigger-width] p-0 rounded-xl"
                    align="start"
                  >
                    <div className="p-2 border-b border-slate-100">
                      <Input
                        autoFocus
                        value={ncmSearch}
                        onChange={(e) => setNcmSearch(e.target.value)}
                        placeholder="Digite código ou descrição"
                        className="h-10 border border-[#D0D5DD] bg-white font-normal text-sm rounded-lg"
                      />
                    </div>
                    <div className="max-h-64 overflow-auto">
                      {ncmLoading && (
                        <div className="p-4 text-center text-sm font-semibold text-slate-400">
                          Buscando...
                        </div>
                      )}
                      {!ncmLoading && ncmResultados.length === 0 && (
                        <div className="p-4 text-center text-sm font-semibold text-slate-400">
                          Nenhum resultado. Digite o código NCM manualmente abaixo.
                        </div>
                      )}
                      {ncmResultados.map((r: any) => (
                        <button
                          type="button"
                          key={r.codigo}
                          onClick={() => {
                            setNcm(r.codigo);
                            setNcmOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-slate-50 text-sm font-semibold"
                        >
                          <span className="text-slate-900">{r.codigo}</span>
                          <span className="text-slate-500 ml-2 font-medium">{r.descricao}</span>
                        </button>
                      ))}
                    </div>
                    <div className="p-2 border-t border-slate-100">
                      <Input
                        value={ncm}
                        onChange={(e) => setNcm(e.target.value.replace(/\D/g, "").slice(0, 8))}
                        placeholder="Ou digite o NCM (8 dígitos)"
                        className="h-10 border border-[#D0D5DD] bg-white font-mono text-sm rounded-lg"
                        maxLength={8}
                      />
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              {/* CSOSN ou CST conforme regime */}
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-[#344054]">
                  {isSimples ? "CSOSN" : "CST"}
                </Label>
                <Select value={csosn} onValueChange={setCsosn}>
                  <SelectTrigger className="h-10 bg-white border border-[#D0D5DD] font-normal rounded-xl">
                    <SelectValue
                      placeholder={isSimples ? "Selecione o CSOSN" : "Selecione o CST"}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {(isSimples ? CSOSN_OPTIONS : CST_OPTIONS).map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Origem da mercadoria */}
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-[#344054]">
                  Origem da Mercadoria
                </Label>
                <Select value={origemMercadoria} onValueChange={setOrigemMercadoria}>
                  <SelectTrigger className="h-10 bg-white border border-[#D0D5DD] font-normal rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORIGEM_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Unidade de medida */}
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-[#344054]">Unidade de Medida</Label>
                <Select value={unidadeMedida} onValueChange={setUnidadeMedida}>
                  <SelectTrigger className="h-10 bg-white border border-[#D0D5DD] font-normal rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNIDADE_OPTIONS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* CFOP informativo */}
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-[#344054]">CFOP</Label>
                <div className="h-12 bg-slate-100/60 border border-dashed border-slate-200 rounded-xl px-4 flex items-center text-sm text-[#475467]">
                  5102{" "}
                  <span className="ml-2 font-medium text-slate-400">
                    (ajustado automaticamente por operação)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <Separator className="bg-slate-100" />
    </>
  );
  const blocoMargem = (
    <>
      {/* Margem e etiqueta */}
      <div className={page ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 gap-4 md:grid-cols-2"}>
        <div className="rounded-xl border border-[#E4E7EC] bg-[#F6F7F9] p-4">
          <div className="text-[13px] font-medium text-[#344054]">Margem</div>
          {margem === null ? (
            <p className="mt-1 text-sm text-[#667085]">
              Preencha custo e preço de venda para ver a margem.
            </p>
          ) : (
            <>
              <div
                className={
                  "mt-1 text-2xl font-semibold " +
                  (margem >= 40
                    ? "text-emerald-600"
                    : margem >= 20
                      ? "text-amber-600"
                      : "text-red-600")
                }
              >
                {margem.toFixed(0)}%
              </div>
              <p className="text-sm text-[#667085]">
                Lucro de {brlN(vendaN - custoN)} por peça, antes da taxa da maquininha.
              </p>
            </>
          )}
        </div>
        <div className="rounded-xl border border-[#E4E7EC] bg-[#F6F7F9] p-4">
          <div className="text-[13px] font-medium text-[#344054]">Etiqueta</div>
          <div className="mt-2 flex items-center gap-3">
            <div className="flex h-14 w-28 items-center justify-center rounded-md border border-[#D0D5DD] bg-white font-mono text-[11px] text-[#667085]">
              ||| ||| |||
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[#101828]">
                {sku || "Sem código"}
              </div>
              <div className="text-sm text-[#667085]">
                {vendaN > 0 ? brlN(vendaN) : "Sem preço"}
              </div>
            </div>
          </div>
          <p className="mt-2 text-xs text-[#667085]">
            Salve o produto e imprima em Produtos e estoque → Etiquetas.
          </p>
        </div>
      </div>
    </>
  );
  const blocoFotos = (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-[#101828]">Fotos e vitrine online</h3>
        <p className="text-[13px] text-[#667085]">A primeira foto é a capa na vitrine.</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {fotosAtuais
          .filter((f) => !fotosRemover.includes(f.id))
          .map((f) => (
            <div
              key={f.id}
              className="group relative aspect-square overflow-hidden rounded-lg border border-[#E4E7EC]"
            >
              <img src={f.url_imagem} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setFotosRemover([...fotosRemover, f.id])}
                className="absolute right-1 top-1 rounded bg-white/90 p-1 text-[#B42318]"
                aria-label="Remover foto"
              >
                <IconTrash className="h-4 w-4" />
              </button>
            </div>
          ))}
        {fotosNovas.map((f, i) => (
          <div
            key={i}
            className="relative aspect-square overflow-hidden rounded-lg border border-[#E4E7EC]"
          >
            <img src={URL.createObjectURL(f)} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => setFotosNovas(fotosNovas.filter((_, j) => j !== i))}
              className="absolute right-1 top-1 rounded bg-white/90 p-1 text-[#B42318]"
              aria-label="Remover foto"
            >
              <IconTrash className="h-4 w-4" />
            </button>
          </div>
        ))}
        <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#D0D5DD] text-[12px] text-[#667085] hover:bg-[#F6F7F9]">
          <IconPhoto className="h-5 w-5" />
          Adicionar
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files || []).filter(
                (f) => f.size <= 5 * 1024 * 1024,
              );
              if (files.length < (e.target.files?.length || 0))
                toast.error("Fotos acima de 5 MB foram ignoradas.");
              setFotosNovas([...fotosNovas, ...files]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <label className="flex items-center justify-between gap-3 text-[13px] text-[#344054]">
        Mostrar na vitrine online
        <input
          type="checkbox"
          checked={vitrineAtiva}
          onChange={(e) => setVitrineAtiva(e.target.checked)}
          className="h-4 w-4"
        />
      </label>
      <label className="flex items-center justify-between gap-3 text-[13px] text-[#344054]">
        Destacar no topo da vitrine
        <input
          type="checkbox"
          checked={vitrineDestaque}
          onChange={(e) => setVitrineDestaque(e.target.checked)}
          className="h-4 w-4"
        />
      </label>
    </div>
  );

  const blocoVariantes = (
    <>
      {/* Variantes */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-[#101828] flex items-center gap-2">
            Tamanhos e estoque
            <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
              {variantes.length}
            </span>
          </h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addVariante}
            className="font-semibold gap-2 rounded-xl border-slate-200"
          >
            <IconPlus stroke={1.5} className="w-4 h-4" /> Adicionar Variante
          </Button>
        </div>

        <div className="space-y-4">
          {variantes.map((v, index) => (
            <div
              key={index}
              className="group p-4 bg-[#F6F7F9] rounded-xl relative border border-[#E4E7EC] hover:border-slate-200 transition-all"
            >
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-2 space-y-1">
                  <Label className="text-[13px] font-medium text-[#344054]">
                    Nome/Identificador
                  </Label>
                  <Input
                    value={v.nome}
                    onChange={(e) => updateVariante(index, "nome", e.target.value)}
                    placeholder="Ex: P / Azul"
                    className="h-10 bg-white border border-[#D0D5DD] font-normal text-sm rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[13px] font-medium text-[#344054]">Cor</Label>
                  <Input
                    value={v.cor}
                    onChange={(e) => updateVariante(index, "cor", e.target.value)}
                    placeholder="Azul"
                    className="h-10 bg-white border border-[#D0D5DD] font-normal text-sm rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[13px] font-medium text-[#344054]">Tamanho</Label>
                  <Input
                    value={v.tamanho}
                    onChange={(e) => updateVariante(index, "tamanho", e.target.value)}
                    placeholder="P"
                    className="h-10 bg-white border border-[#D0D5DD] font-normal text-sm rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[13px] font-medium text-[#344054]">Qtd. Inicial</Label>
                  <Input
                    type="number"
                    value={v.estoque}
                    onChange={(e) =>
                      updateVariante(index, "estoque", parseInt(e.target.value) || 0)
                    }
                    className="h-10 bg-white border border-[#D0D5DD] font-normal text-sm rounded-lg"
                  />
                </div>
              </div>

              {variantes.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeVariante(index)}
                  className="absolute -right-2 -top-2 w-8 h-8 bg-white border border-slate-100 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 shadow-sm opacity-0 group-hover:opacity-100 transition-all"
                >
                  <IconTrash stroke={1.5} className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );

  if (page) {
    const totalPecas = variantes.reduce((n, v) => n + (Number(v.estoque) || 0), 0);
    const inp = "h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm";
    const fotosVisiveis = fotosAtuais.filter((f) => !fotosRemover.includes(f.id));
    return (
      <form id="produto-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
              <h3 className="mb-3 text-[15px] font-semibold text-[#101828]">Dados do produto</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-[13px] text-[#475467]">
                  Nome
                  <input
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    className={inp + " mt-1"}
                  />
                </label>
                <label className="block text-[13px] text-[#475467]">
                  Código
                  <input
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Ex: VM-2041"
                    className={inp + " mt-1"}
                  />
                </label>
                <label className="block text-[13px] text-[#475467]">
                  Categoria
                  <select
                    value={categoriaId}
                    onChange={(e) => setCategoriaId(e.target.value)}
                    className={inp + " mt-1"}
                  >
                    <option value="">Sem categoria</option>
                    {categoriasLista.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-[13px] text-[#475467]">
                  Fornecedor
                  <select
                    value={fornecedorId}
                    onChange={(e) => setFornecedorId(e.target.value)}
                    className={inp + " mt-1"}
                  >
                    <option value="">Sem fornecedor</option>
                    {fornecedoresLista.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-[13px] text-[#475467] sm:col-span-2">
                  Código de barras (EAN)
                  <input
                    value={ean}
                    onChange={(e) => setEan(e.target.value.replace(/\D/g, ""))}
                    placeholder="Deixe em branco para criar um código interno"
                    className={inp + " mt-1"}
                  />
                  <span className="mt-1 block text-xs text-[#667085]">
                    Se o produto tem vários tamanhos ou cores, cada um recebe o seu próprio código
                    automaticamente.
                  </span>
                </label>
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2">
                {fotosVisiveis.map((f) => (
                  <div
                    key={f.id}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-[#E4E7EC]"
                  >
                    <img src={f.url_imagem} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFotosRemover([...fotosRemover, f.id])}
                      className="absolute right-1 top-1 rounded bg-white/90 p-1 text-[#B42318]"
                      aria-label="Remover foto"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {fotosNovas.map((f, i) => (
                  <div
                    key={i}
                    className="relative aspect-square overflow-hidden rounded-lg border border-[#E4E7EC]"
                  >
                    <img
                      src={URL.createObjectURL(f)}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setFotosNovas(fotosNovas.filter((_, j) => j !== i))}
                      className="absolute right-1 top-1 rounded bg-white/90 p-1 text-[#B42318]"
                      aria-label="Remover foto"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#D0D5DD] text-[12px] text-[#667085] hover:bg-[#F6F7F9]">
                  <IconPhoto className="h-5 w-5" />+ Adicionar foto
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []).filter(
                        (f) => f.size <= 5 * 1024 * 1024,
                      );
                      if (files.length < (e.target.files?.length || 0))
                        toast.error("Fotos acima de 5 MB foram ignoradas.");
                      setFotosNovas([...fotosNovas, ...files]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </section>

            <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-[#101828]">Tamanhos e estoque</h3>
                <span className="text-xs text-[#667085]">Total: {totalPecas} peças</span>
              </div>
              <div className="mb-3 grid grid-cols-1 gap-2 rounded-lg bg-[#F6F7F9] p-3 sm:grid-cols-[1fr_1fr_auto]">
                <input
                  value={gradeTam}
                  onChange={(e) => setGradeTam(e.target.value)}
                  placeholder="Tamanhos: P, M, G, GG"
                  data-testid="grade-tamanhos"
                  className={inp}
                />
                <input
                  value={gradeCor}
                  onChange={(e) => setGradeCor(e.target.value)}
                  placeholder="Cores: Azul, Preto"
                  data-testid="grade-cores"
                  className={inp}
                />
                <button
                  type="button"
                  onClick={gerarGrade}
                  data-testid="grade-gerar"
                  className="h-10 rounded-lg bg-[#1A56DB] px-4 text-[13px] font-semibold text-white"
                >
                  Gerar variações
                </button>
              </div>
              <div className="hidden grid-cols-[1fr_1fr_88px_88px_28px] gap-2 text-xs text-[#667085] sm:grid">
                <span>Tamanho</span>
                <span>Cor</span>
                <span>Estoque</span>
                <span>Mínimo</span>
                <span />
              </div>
              {variantes.map((v, index) => (
                <div
                  key={index}
                  className="mt-2 grid grid-cols-2 items-end gap-2 border-t border-[#EAECF0] pt-2 sm:grid-cols-[1fr_1fr_88px_88px_28px] sm:items-center"
                >
                  <label className="block">
                    <span className="mb-1 block text-xs text-[#667085] sm:hidden">Tamanho</span>
                    <input
                      value={v.tamanho}
                      onChange={(e) => updateVariante(index, "tamanho", e.target.value)}
                      placeholder="M"
                      className={inp}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-[#667085] sm:hidden">Cor</span>
                    <input
                      value={v.cor}
                      onChange={(e) => updateVariante(index, "cor", e.target.value)}
                      placeholder="Azul"
                      className={inp}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-[#667085] sm:hidden">Estoque</span>
                    <input
                      type="number"
                      min={0}
                      value={v.estoque}
                      onChange={(e) =>
                        updateVariante(index, "estoque", parseInt(e.target.value) || 0)
                      }
                      className={inp}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-[#667085] sm:hidden">Mínimo</span>
                    <input
                      type="number"
                      min={0}
                      value={v.estoque_minimo}
                      onChange={(e) =>
                        updateVariante(index, "estoque_minimo", parseInt(e.target.value) || 0)
                      }
                      className={inp}
                    />
                  </label>
                  {variantes.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => removeVariante(index)}
                      className="col-span-2 flex items-center justify-end gap-1.5 text-[13px] text-[#98A2B3] hover:text-[#B42318] sm:col-span-1"
                      aria-label="Remover tamanho"
                    >
                      <span className="sm:hidden">Remover</span>
                      <IconTrash className="h-4 w-4" />
                    </button>
                  ) : (
                    <span className="hidden sm:block" />
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addVariante}
                className="mt-3 text-[13px] font-semibold text-[#1A56DB]"
              >
                + Adicionar tamanho
              </button>
            </section>

            {fiscalAtivo && (
              <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
                {blocoFiscal}
              </section>
            )}
          </div>

          <div className="space-y-4">
            <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
              <h3 className="mb-3 text-[15px] font-semibold text-[#101828]">Preço</h3>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[13px] text-[#475467]">
                  Custo
                  <input
                    value={precoCusto}
                    onChange={(e) => setPrecoCusto(e.target.value)}
                    placeholder="0,00"
                    className={inp + " mt-1"}
                  />
                </label>
                <label className="block text-[13px] text-[#475467]">
                  Preço de venda
                  <input
                    required
                    value={precoVenda}
                    onChange={(e) => setPrecoVenda(e.target.value)}
                    placeholder="0,00"
                    className={inp + " mt-1"}
                  />
                </label>
              </div>
              <PrecoSugerido
                custo={custoN}
                precoAtual={vendaN}
                onUsar={(v) => setPrecoVenda(v.toFixed(2).replace(".", ","))}
              />
              <div className="mt-3 rounded-lg bg-[#ECFDF3] px-3 py-2.5 text-[13px] text-[#027A48]">
                {margem === null ? (
                  "Preencha custo e preço de venda para ver a margem."
                ) : margemLiquida !== null ? (
                  <>
                    Margem de <b>{margemLiquida.toFixed(0)}%</b> depois da taxa de cartão (
                    {String(taxaCartao).replace(".", ",")}%).
                  </>
                ) : (
                  <>
                    Margem de <b>{margem.toFixed(0)}%</b> antes da taxa de cartão. Cadastre as taxas
                    em Dinheiro → Custos e taxas.
                  </>
                )}
              </div>
            </section>

            <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
              <h3 className="mb-1 text-[15px] font-semibold text-[#101828]">Vitrine online</h3>
              {(
                [
                  [
                    "Mostrar na vitrine",
                    "Aparece para as clientes no celular",
                    vitrineAtiva,
                    setVitrineAtiva,
                  ],
                  [
                    "Permitir reserva por 48 h",
                    "A peça fica separada até ela buscar",
                    vitrineReserva,
                    setVitrineReserva,
                  ],
                  [
                    "Destacar no topo",
                    "Fica entre as primeiras da vitrine",
                    vitrineDestaque,
                    setVitrineDestaque,
                  ],
                ] as [string, string, boolean, (v: boolean) => void][]
              ).map(([l, sub, val, set]) => (
                <div
                  key={l}
                  className="flex items-center justify-between gap-3 border-b border-[#EAECF0] py-3 last:border-0"
                >
                  <div>
                    <div className="text-sm font-medium text-[#101828]">{l}</div>
                    <div className="text-xs text-[#667085]">{sub}</div>
                  </div>
                  <Switch checked={val} onCheckedChange={set} aria-label={l} />
                </div>
              ))}
            </section>

            <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
              <h3 className="mb-3 text-[15px] font-semibold text-[#101828]">Etiqueta</h3>
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-28 items-center justify-center rounded-md border border-[#D0D5DD] bg-white font-mono text-[11px] text-[#667085]">
                  ||| ||| |||
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#101828]">
                    {sku || "Sem código"}
                    {variantes[0]?.tamanho ? ` · ${variantes[0].tamanho}` : ""}
                  </div>
                  <div className="text-sm text-[#667085]">
                    {vendaN > 0 ? brlN(vendaN) : "Sem preço"}
                  </div>
                </div>
              </div>
              <Link
                to="/app/etiquetas"
                className="mt-3 flex h-9 items-center justify-center rounded-lg border border-[#D0D5DD] text-sm font-medium text-[#344054] hover:bg-[#F6F7F9]"
              >
                Imprimir etiqueta
              </Link>
            </section>
          </div>
        </div>
        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-[#E4E7EC] bg-[#F6F7F9] py-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-sm text-[#475467]"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="h-10 rounded-lg bg-[#1A56DB] px-6 font-medium text-white hover:bg-[#1A44B4]"
          >
            {loading ? <IconLoader2 stroke={1.5} className="h-5 w-5 animate-spin" /> : "Salvar"}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col p-0 rounded-xl border border-[#E4E7EC] shadow-xl">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-xl font-semibold text-[#101828]">
            {isEdit ? "Editar Produto" : "Novo Produto"}
          </DialogTitle>
          <DialogDescription className="text-sm text-[#475467]">
            {isEdit
              ? "Atualize as informações do produto e suas variações."
              : "Cadastre um novo item com suas respectivas variações de cor e tamanho."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col">
          <ScrollArea className="flex-1 p-6 pt-5">
            {page ? (
              <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
                <div className="space-y-5">
                  <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
                    <h3 className="mb-4 font-semibold text-[#101828]">Dados do produto</h3>
                    {blocoBasico}
                  </div>
                  <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
                    {blocoVariantes}
                  </div>
                </div>
                <div className="space-y-5">
                  <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
                    <h3 className="mb-4 font-semibold text-[#101828]">Preço e etiqueta</h3>
                    {blocoMargem}
                  </div>
                  {fiscalAtivo && (
                    <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
                      {blocoFiscal}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {blocoBasico}
                {blocoFiscal}
                {blocoMargem}
                {blocoVariantes}
              </div>
            )}
          </ScrollArea>

          <DialogFooter className="border-t border-[#E4E7EC] bg-white p-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-sm text-[#475467]"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-[#1A56DB] hover:bg-[#1A44B4] text-white font-medium h-10 px-6 rounded-lg"
            >
              {loading ? (
                <IconLoader2 stroke={1.5} className="w-5 h-5 animate-spin" />
              ) : isEdit ? (
                "Salvar Alterações"
              ) : (
                "Salvar Produto"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
