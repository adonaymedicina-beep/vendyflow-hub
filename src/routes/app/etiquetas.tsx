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
import { Textarea } from "@/components/ui/textarea";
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
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader, V2Card } from "@/components/layout/v2";
import { useTenant } from "@/hooks/use-tenant";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { EtiquetaCard } from "@/components/etiquetas/EtiquetaCard";
import { paginasParaPdf } from "@/lib/etiqueta-pdf";
import {
  ESPACO_ENTRE,
  FOLHAS,
  MARGEM_FOLHA,
  TAMANHOS,
  calcGrade,
  folhaDaCategoria,
  fraseInicial,
  logoPrecisaAssinar,
  parseTamanho,
} from "@/lib/etiqueta-layout";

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
  etiquetas_pendentes: number | null;
};
type Produto = {
  id: string;
  nome: string;
  sku: string | null;
  ean: string | null;
  preco_venda: number | null;
  categoria_id: string | null;
  produto_variantes: Variante[] | null;
};

const brl = (v: number | null) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((v || 0) / 100);

/** Uma linha = uma etiqueta possível: a variação (cor/tamanho) ou o produto inteiro. */
type Linha = {
  id: string;
  p: Produto;
  rotulo: string | null;
  codigo: string | null;
  estoque: number;
  /** variação que recebe a baixa de "pendentes" quando a etiqueta é impressa */
  varianteId: string | null;
  /** peças desta linha que ainda não foram etiquetadas */
  pendentes: number;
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
          varianteId: vs[0]?.id ?? null,
          pendentes: vs.reduce((s, v) => s + (v.etiquetas_pendentes || 0), 0),
        },
      ];
    }
    return vs.map((v) => ({
      id: v.id,
      p,
      rotulo: rotuloDe(v) || v.nome || "Variação",
      codigo: v.ean,
      estoque: v.estoque || 0,
      varianteId: v.id,
      pendentes: v.etiquetas_pendentes || 0,
    }));
  });
}

function Etiquetas() {
  const { tenantId } = useTenant();
  const [search, setSearch] = useState("");
  const [copias, setCopias] = useState<Record<string, number>>({});
  const [tamanho, setTamanho] = useState("40×60 mm");
  const [folhaKey, setFolhaKey] = useState<string>(FOLHAS[0].key);
  const [showPreco, setShowPreco] = useState(true);
  const [showMarca, setShowMarca] = useState(true);
  const [furinho, setFurinho] = useState(true);
  // medidas da folha adesiva (mm), ajustáveis e lembradas neste navegador
  const adesivaBase = FOLHAS.find((f) => f.adesiva)!.adesiva!;
  const medidasPadrao = {
    w: adesivaBase.w,
    h: adesivaBase.h,
    cols: adesivaBase.cols,
    rows: adesivaBase.rows,
    left: adesivaBase.left,
    top: adesivaBase.top,
    gapH: adesivaBase.gapH,
    gapV: adesivaBase.gapV,
  };
  type MedidasAdesiva = typeof medidasPadrao;
  const [ajuste, setAjuste] = useState<MedidasAdesiva>(() => {
    try {
      const j = JSON.parse(localStorage.getItem("etiquetas:medidas-adesiva-v4") || "{}");
      const pos = (v: unknown, d: number) =>
        Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d;
      const nn = (v: unknown, d: number) =>
        v !== "" && v != null && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d;
      return {
        w: pos(j.w, medidasPadrao.w),
        h: pos(j.h, medidasPadrao.h),
        cols: Math.round(pos(j.cols, medidasPadrao.cols)),
        rows: Math.round(pos(j.rows, medidasPadrao.rows)),
        left: nn(j.left, medidasPadrao.left),
        top: nn(j.top, medidasPadrao.top),
        gapH: nn(j.gapH, medidasPadrao.gapH),
        gapV: nn(j.gapV, medidasPadrao.gapV),
      };
    } catch {
      return medidasPadrao;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("etiquetas:medidas-adesiva-v4", JSON.stringify(ajuste));
    } catch {
      /* navegador sem armazenamento */
    }
  }, [ajuste]);
  // usado pelo desenho da folha: início a início = tamanho + espaço
  const medidas = {
    left: ajuste.left,
    top: ajuste.top,
    passoH: ajuste.w + ajuste.gapH,
    passoV: ajuste.h + ajuste.gapV,
  };
  const [modoTeste, setModoTeste] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [pdfPronto, setPdfPronto] = useState<{ url: string; teste: boolean } | null>(null);
  const pdfRaiz = useRef<HTMLDivElement>(null);
  const [fraseEdit, setFraseEdit] = useState<string | null>(null);
  const [enviandoLogo, setEnviandoLogo] = useState(false);
  const [salvandoFrase, setSalvandoFrase] = useState(false);
  const logoInput = useRef<HTMLInputElement>(null);
  const [mostrarTodas, setMostrarTodas] = useState(false);
  // "todas" | "sem" | id da categoria
  const [categoriaSel, setCategoriaSel] = useState<string>("todas");
  const [confirmar, setConfirmar] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const qc = useQueryClient();
  const preencheu = useRef(false);
  // folha escolhida à mão: volta para ela ao sair de uma categoria com formato próprio
  const folhaManual = useRef<string>(FOLHAS[0].key);

  // A fila e as opções de impressão ficam gravadas (por loja, neste navegador):
  // trocar de página ou recarregar não apaga o que estava na fila.
  const chaveFila = tenantId ? `etiquetas:fila:${tenantId}` : null;
  const [filaRestaurada, setFilaRestaurada] = useState(false);
  useEffect(() => {
    if (!chaveFila || filaRestaurada) return;
    try {
      const raw = localStorage.getItem(chaveFila);
      if (raw) {
        const j = JSON.parse(raw);
        if (j.copias && typeof j.copias === "object") {
          const ok: Record<string, number> = {};
          for (const [id, n] of Object.entries(j.copias)) {
            const q = Math.floor(Number(n));
            if (q > 0) ok[id] = q;
          }
          setCopias(ok);
          preencheu.current = true; // já há fila gravada: não preencher de novo sozinho
        }
        if (FOLHAS.some((f) => f.key === j.folhaKey)) {
          setFolhaKey(j.folhaKey);
          folhaManual.current = j.folhaKey;
        }
        if (typeof j.tamanho === "string") setTamanho(j.tamanho);
        if (typeof j.showPreco === "boolean") setShowPreco(j.showPreco);
        if (typeof j.showMarca === "boolean") setShowMarca(j.showMarca);
        if (typeof j.furinho === "boolean") setFurinho(j.furinho);
        if (typeof j.categoriaSel === "string") setCategoriaSel(j.categoriaSel);
        if (typeof j.mostrarTodas === "boolean") setMostrarTodas(j.mostrarTodas);
      }
    } catch {
      /* dado gravado inválido: começa do zero */
    }
    setFilaRestaurada(true);
  }, [chaveFila, filaRestaurada]);
  useEffect(() => {
    if (!chaveFila || !filaRestaurada) return;
    try {
      localStorage.setItem(
        chaveFila,
        JSON.stringify({
          copias,
          folhaKey,
          tamanho,
          showPreco,
          showMarca,
          furinho,
          categoriaSel,
          mostrarTodas,
        }),
      );
    } catch {
      /* navegador sem armazenamento */
    }
  }, [
    chaveFila,
    filaRestaurada,
    copias,
    folhaKey,
    tamanho,
    showPreco,
    showMarca,
    furinho,
    categoriaSel,
    mostrarTodas,
  ]);

  const { data: tenant } = useQuery({
    queryKey: ["tenant-logo", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tenants")
        .select("logo_url, store_name, settings")
        .eq("id", tenantId!)
        .maybeSingle();
      if (error) throw error;
      return data as { logo_url: string | null; store_name: string; settings: unknown } | null;
    },
  });

  // logo_url guarda o caminho no storage (bucket privado): precisa de URL assinada
  const logoValor = tenant?.logo_url ?? null;
  const { data: logoUrl = null } = useQuery({
    queryKey: ["tenant-logo-url", logoValor],
    enabled: !!logoValor,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      if (!logoPrecisaAssinar(logoValor)) return logoValor;
      const { data, error } = await supabase.storage
        .from("tenant-assets")
        .createSignedUrl(logoValor!, 3600);
      if (error) return null;
      return data?.signedUrl ?? null;
    },
  });

  const fraseSalva = fraseInicial(tenant?.store_name, tenant?.settings);
  const frase = fraseEdit ?? fraseSalva;

  /** Envia o logo da loja (o mesmo usado em todas as etiquetas). */
  const enviarLogo = async (file: File) => {
    if (!tenantId) return;
    if (!file.type.startsWith("image/")) return toast.error("Selecione uma imagem (PNG ou JPG)");
    if (file.size > 2 * 1024 * 1024) return toast.error("Imagem muito grande (máximo 2 MB)");
    setEnviandoLogo(true);
    try {
      const ext = (file.name.split(".").pop() || "png").toLowerCase();
      const path = `logos/${tenantId}/logo-${Date.now()}.${ext}`;
      const up = await supabase.storage.from("tenant-assets").upload(path, file, { upsert: true });
      if (up.error) throw up.error;
      const { data, error } = await supabase
        .from("tenants")
        .update({ logo_url: path })
        .eq("id", tenantId)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("só o administrador da loja pode trocar o logo");
      await qc.invalidateQueries({ queryKey: ["tenant-logo", tenantId] });
      toast.success("Logo da loja atualizado");
    } catch (e: any) {
      toast.error("Não foi possível enviar o logo: " + (e?.message || "erro"));
    } finally {
      setEnviandoLogo(false);
      if (logoInput.current) logoInput.current.value = "";
    }
  };

  /** Guarda a frase da loja em tenants.settings.etiqueta_frase. */
  const salvarFrase = async () => {
    if (!tenantId) return;
    setSalvandoFrase(true);
    try {
      const atual =
        tenant?.settings && typeof tenant.settings === "object" ? (tenant.settings as object) : {};
      const { data, error } = await supabase
        .from("tenants")
        .update({ settings: { ...atual, etiqueta_frase: frase.trim() } as any })
        .eq("id", tenantId)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("só o administrador da loja pode trocar a frase");
      await qc.invalidateQueries({ queryKey: ["tenant-logo", tenantId] });
      await qc.invalidateQueries({ queryKey: ["tenant"] });
      setFraseEdit(null);
      toast.success("Frase salva");
    } catch (e: any) {
      toast.error("Não foi possível salvar a frase: " + (e?.message || "erro"));
    } finally {
      setSalvandoFrase(false);
    }
  };

  const { data: produtos = [], isLoading } = useQuery({
    queryKey: ["produtos-etiquetas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select(
          "id, nome, sku, ean, preco_venda, categoria_id, produto_variantes(id, nome, cor, tamanho, estoque, ean, etiquetas_pendentes)",
        )
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .eq("produto_variantes.ativo", true)
        .order("nome");

      if (error) throw error;
      return data as Produto[];
    },
  });

  const { data: categorias = [] } = useQuery({
    queryKey: ["categorias-etiquetas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categorias")
        .select("id, nome")
        .eq("tenant_id", tenantId!)
        .order("nome");
      if (error) throw error;
      return (data ?? []) as { id: string; nome: string }[];
    },
  });
  const escolhasCategoria = useMemo(() => {
    const st =
      tenant?.settings && typeof tenant.settings === "object" ? (tenant.settings as any) : {};
    return (st.etiqueta_categoria_folha ?? {}) as Record<string, string>;
  }, [tenant]);

  const linhas = useMemo(() => montarLinhas(produtos), [produtos]);
  const pendentesTotal = useMemo(() => linhas.reduce((n, l) => n + l.pendentes, 0), [linhas]);
  // Por padrão só aparece o que ainda não foi etiquetado
  const visiveis = useMemo(
    () => (mostrarTodas ? linhas : linhas.filter((l) => l.pendentes > 0)),
    [linhas, mostrarTodas],
  );

  // Ao abrir, a fila já vem com as peças que faltam etiquetar
  useEffect(() => {
    if (!filaRestaurada || preencheu.current || isLoading || linhas.length === 0) return;
    preencheu.current = true;
    const ini: Record<string, number> = {};
    for (const l of linhas) if (l.codigo && l.pendentes > 0) ini[l.id] = l.pendentes;
    if (Object.keys(ini).length) setCopias(ini);
  }, [isLoading, linhas, filaRestaurada]);

  const daCategoria = (l: Linha) =>
    categoriaSel === "todas"
      ? true
      : categoriaSel === "sem"
        ? !l.p.categoria_id
        : l.p.categoria_id === categoriaSel;
  const porCategoria = useMemo(() => visiveis.filter(daCategoria), [visiveis, categoriaSel]);
  // quantas peças faltam etiquetar em cada categoria (para os botões)
  const contagemCategoria = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of visiveis) {
      const k = l.p.categoria_id ?? "sem";
      m.set(k, (m.get(k) ?? 0) + (mostrarTodas ? Math.max(l.pendentes, l.estoque) : l.pendentes));
    }
    return m;
  }, [visiveis, mostrarTodas]);

  // tira da fila gravada o que não existe mais (produto apagado)
  useEffect(() => {
    if (!filaRestaurada || isLoading || linhas.length === 0) return;
    const ids = new Set(linhas.map((l) => l.id));
    setCopias((c) => {
      const velhos = Object.keys(c).filter((id) => !ids.has(id));
      if (velhos.length === 0) return c;
      const n = { ...c };
      for (const id of velhos) delete n[id];
      return n;
    });
  }, [filaRestaurada, isLoading, linhas]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return porCategoria;
    return porCategoria.filter(
      (l) =>
        l.p.nome.toLowerCase().includes(q) ||
        (l.p.sku || "").toLowerCase().includes(q) ||
        (l.rotulo || "").toLowerCase().includes(q) ||
        (l.codigo || "").includes(q) ||
        (l.p.ean || "").includes(q),
    );
  }, [porCategoria, search]);

  /** Escolhe a categoria: a fila passa a ter só ela e a folha vira a padrão dessa categoria. */
  const escolherCategoria = (id: string) => {
    setCategoriaSel(id);
    const fila: Record<string, number> = {};
    for (const l of visiveis) {
      const k = l.p.categoria_id ?? "sem";
      if (id !== "todas" && k !== id) continue;
      const n = mostrarTodas ? Math.max(l.pendentes, l.estoque) : l.pendentes;
      if (l.codigo && n > 0) fila[l.id] = n;
    }
    setCopias(fila);
    const nome = categorias.find((c) => c.id === id)?.nome;
    const f = id === "todas" || id === "sem" ? null : folhaDaCategoria(id, nome, escolhasCategoria);
    setFolhaKey(f ?? folhaManual.current);
  };

  const salvarFolhaCategoria = async (catId: string, chave: string) => {
    if (!tenantId) return;
    try {
      const atual =
        tenant?.settings && typeof tenant.settings === "object" ? (tenant.settings as any) : {};
      const novo = { ...(atual.etiqueta_categoria_folha ?? {}), [catId]: chave };
      const { data, error } = await supabase
        .from("tenants")
        .update({ settings: { ...atual, etiqueta_categoria_folha: novo } as any })
        .eq("id", tenantId)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("só o administrador da loja pode mudar isso");
      await qc.invalidateQueries({ queryKey: ["tenant-logo", tenantId] });
      setFolhaKey(chave);
      toast.success("Formato da categoria salvo");
    } catch (e: any) {
      toast.error("Não foi possível salvar: " + (e?.message || "erro"));
    }
  };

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

  /** Uma etiqueta para cada peça que ainda falta etiquetar (ou do estoque, se estiver mostrando tudo). */
  const etiquetarPendentes = () => {
    const novo: Record<string, number> = { ...copias };
    for (const l of filtered) {
      const n = mostrarTodas ? Math.max(l.pendentes, l.estoque) : l.pendentes;
      if (l.codigo && n > 0) novo[l.id] = n;
    }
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

  // o que vai sair na impressão, por linha (só as que têm código)
  const printItemsLinhas = useMemo(
    () =>
      fila
        .filter((l) => l.codigo && (copias[l.id] || 0) > 0)
        .map((l) => ({ id: l.id, varianteId: l.varianteId, qtd: copias[l.id] || 0 })),
    [fila, copias],
  );

  const [logoData, setLogoData] = useState<string | null>(null);
  useEffect(() => {
    setLogoData(null);
    if (!logoUrl) return;
    let vivo = true;
    fetch(logoUrl)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("logo"))))
      .then(
        (b) =>
          new Promise<string>((ok, erro) => {
            const fr = new FileReader();
            fr.onload = () => ok(String(fr.result));
            fr.onerror = () => erro(fr.error);
            fr.readAsDataURL(b);
          }),
      )
      .then((d) => vivo && setLogoData(d))
      .catch(() => {
        /* sem CORS: usa o endereço direto */
      });
    return () => {
      vivo = false;
    };
  }, [logoUrl]);

  const folhaBase = FOLHAS.find((f) => f.key === folhaKey) ?? FOLHAS[0];
  // na folha adesiva valem as medidas digitadas no painel de ajuste
  const folha = folhaBase.adesiva ? { ...folhaBase, adesiva: { ...ajuste } } : folhaBase;
  const isAdesiva = !!folha.adesiva;
  const { w: wMm, h: hMm } = isAdesiva ? { w: ajuste.w, h: ajuste.h } : parseTamanho(tamanho);
  const isRolo = folha.key === "Rolo";
  const paginasAdesiva = useMemo(() => {
    if (!isAdesiva) return [];
    const porFolha = folha.adesiva!.cols * folha.adesiva!.rows;
    const out: (typeof printItems)[] = [];
    for (let i = 0; i < printItems.length; i += porFolha)
      out.push(printItems.slice(i, i + porFolha));
    return out;
  }, [isAdesiva, printItems, folha]);
  const grade = calcGrade(folha, wMm, hMm);
  const paginasGrade = useMemo(() => {
    if (isAdesiva || isRolo) return [];
    const out: (typeof printItems)[] = [];
    for (let i = 0; i < printItems.length; i += grade.porFolha)
      out.push(printItems.slice(i, i + grade.porFolha));
    return out;
  }, [isAdesiva, isRolo, printItems, grade.porFolha]);
  const folhasNecessarias = Math.max(1, Math.ceil(totalEtiquetas / grade.porFolha));
  const dadosDe = (l: Linha) => ({
    nome: l.p.nome,
    rotulo: l.rotulo,
    codigo: l.codigo,
    preco: l.p.preco_venda,
  });
  const propsCard = {
    wMm,
    hMm,
    logoUrl: logoData ?? logoUrl,
    storeName: tenant?.store_name,
    frase,
    showPreco,
    showMarca,
    furinho,
    borda: !isRolo && !isAdesiva,
  };

  /** Gera o PDF das etiquetas e abre para conferir (no celular não existe "imprimir" do navegador). */
  const gerarPdf = async (teste: boolean) => {
    if (!teste && printItems.length === 0) {
      toast.error("Adicione etiquetas com código de barras (EAN) à fila");
      return;
    }
    setModoTeste(teste);
    setGerandoPdf(true);
    try {
      // espera desenhar as páginas e os códigos de barras
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise((r) => setTimeout(r, 500));
      if (!pdfRaiz.current) throw new Error("páginas não montadas");
      const blob = await paginasParaPdf(pdfRaiz.current);
      const url = URL.createObjectURL(blob);
      setPdfPronto({ url, teste });
    } catch (e: any) {
      toast.error("Não foi possível gerar o PDF: " + (e?.message || "erro"));
    } finally {
      setGerandoPdf(false);
      setModoTeste(false);
    }
  };
  const imprimirTeste = () => void gerarPdf(true);
  const handlePrint = () => void gerarPdf(false);

  /** Baixa dos pendentes depois que a usuária confirma que saiu certo. */
  const marcarImpressas = async () => {
    setSalvando(true);
    try {
      const itens = printItemsLinhas
        .filter((x) => x.varianteId)
        .map((x) => ({ variante_id: x.varianteId, qtd: x.qtd }));
      if (itens.length) {
        const { error } = await supabase.rpc("confirmar_etiquetas_impressas" as any, {
          _itens: itens as any,
        });
        if (error) throw error;
      }
      const restante = { ...copias };
      for (const x of printItemsLinhas) delete restante[x.id];
      setCopias(restante);
      await qc.invalidateQueries({ queryKey: ["produtos-etiquetas", tenantId] });
      setConfirmar(false);
      toast.success("Etiquetas marcadas como impressas");
    } catch (e: any) {
      toast.error("Não foi possível marcar como impressas: " + (e?.message || "erro"));
    } finally {
      setSalvando(false);
    }
  };

  /** "Já tenho essa etiqueta": tira a linha dos pendentes sem imprimir. */
  const dispensar = async (l: Linha) => {
    if (!l.varianteId) return;
    const { error } = await supabase.rpc("confirmar_etiquetas_impressas" as any, {
      _itens: [{ variante_id: l.varianteId, qtd: 0 }] as any,
    });
    if (error) return toast.error("Não foi possível dispensar: " + error.message);
    setCopiaValor(l.id, 0);
    await qc.invalidateQueries({ queryKey: ["produtos-etiquetas", tenantId] });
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
            <div className="flex flex-wrap gap-3" data-testid="previa-etiquetas">
              {printItems.slice(0, 6).map(({ l, key }) => (
                <div key={key} className="shadow-sm">
                  <EtiquetaCard dados={dadosDe(l)} {...propsCard} />
                </div>
              ))}
            </div>
          )}
        </V2Card>

        <div className="space-y-4">
          <V2Card title="Imprimir">
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#667085]">Folha</label>
                <Select
                  value={folhaKey}
                  onValueChange={(v) => {
                    folhaManual.current = v;
                    setFolhaKey(v);
                  }}
                >
                  <SelectTrigger className="h-[42px] rounded-lg border-[#E4E7EC]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FOLHAS.map((f) => (
                      <SelectItem key={f.key} value={f.key}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#667085]">Tamanho</label>
                <Select
                  value={isAdesiva ? `${wMm}×${hMm} mm` : tamanho}
                  onValueChange={setTamanho}
                  disabled={isAdesiva}
                >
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
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-1">
                <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#101828]">
                  <Switch
                    checked={showPreco}
                    onCheckedChange={setShowPreco}
                    data-testid="sw-preco"
                  />{" "}
                  Preço
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#101828]">
                  <Switch
                    checked={showMarca}
                    onCheckedChange={setShowMarca}
                    data-testid="sw-marca"
                  />{" "}
                  Logo e frase
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#101828]">
                  <Switch checked={furinho} onCheckedChange={setFurinho} data-testid="sw-furinho" />{" "}
                  Furinho
                </label>
              </div>
              {isAdesiva && (
                <div
                  className="rounded-lg border border-[#E4E7EC] p-3"
                  data-testid="ajuste-adesiva"
                >
                  <p className="mb-2 text-xs font-medium text-[#667085]">
                    Medidas da folha em milímetros (pegue na embalagem ou meça com régua). Imprima a
                    folha de teste em papel comum, ponha contra a luz sobre a folha de etiquetas e
                    corrija aqui até coincidir.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        ["w", "Largura da etiqueta", "ajuste-w", "0.1"],
                        ["h", "Altura da etiqueta", "ajuste-h", "0.1"],
                        ["cols", "Etiquetas por linha (colunas)", "ajuste-cols", "1"],
                        ["rows", "Linhas por folha", "ajuste-rows", "1"],
                        ["left", "Margem esquerda", "ajuste-x", "0.1"],
                        ["top", "Margem do topo", "ajuste-y", "0.1"],
                        ["gapH", "Espaço entre colunas", "ajuste-gap-h", "0.1"],
                        ["gapV", "Espaço entre linhas", "ajuste-gap-v", "0.1"],
                      ] as const
                    ).map(([campo, rotulo, tid, passo]) => (
                      <label key={campo} className="text-xs text-[#667085]">
                        {rotulo}
                        <div className="relative mt-1">
                          <Input
                            type="number"
                            inputMode="decimal"
                            step={passo}
                            min={0}
                            value={Number.isFinite(ajuste[campo]) ? ajuste[campo] : ""}
                            onChange={(e) => {
                              const v = e.target.value === "" ? 0 : Number(e.target.value);
                              setAjuste((m) => ({
                                ...m,
                                [campo]:
                                  campo === "cols" || campo === "rows"
                                    ? Math.max(1, Math.round(v) || 1)
                                    : Math.max(0, v),
                              }));
                            }}
                            data-testid={tid}
                            className="h-9 pr-10"
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[#98A2B3]">
                            {campo === "cols" || campo === "rows" ? "un." : "mm"}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-[#667085]">
                    Total: {ajuste.cols}×{ajuste.rows} = {ajuste.cols * ajuste.rows} por folha.
                    Distância de uma etiqueta à próxima: {(ajuste.w + ajuste.gapH).toFixed(1)} mm
                    (colunas) e {(ajuste.h + ajuste.gapV).toFixed(1)} mm (linhas).
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      data-testid="folha-teste"
                      onClick={imprimirTeste}
                      disabled={gerandoPdf}
                    >
                      {gerandoPdf ? "Gerando PDF…" : "Imprimir folha de teste"}
                    </Button>
                    <button
                      type="button"
                      className="text-xs font-semibold text-[#1A56DB] hover:underline"
                      onClick={() => setAjuste(medidasPadrao)}
                    >
                      Voltar às medidas padrão
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] text-[#667085]">
                    Na janela de impressão: escala 100%, margens nenhuma, papel A4.
                  </p>
                </div>
              )}
              <div
                className="rounded-lg bg-[#F6F7F9] px-3 py-2 text-[13px] text-[#344054]"
                data-testid="resumo-folha"
              >
                {isRolo
                  ? `Rolo • ${wMm}×${hMm} mm • uma etiqueta por vez`
                  : isAdesiva
                    ? `Adesiva • ${wMm}×${hMm} mm • ${grade.cols}×${grade.rows} = ${grade.porFolha} por folha`
                    : `${folha.key} • ${wMm}×${hMm} mm • ${grade.cols}×${grade.rows} = ${grade.porFolha} por folha`}
                {!isRolo && totalEtiquetas > 0 && (
                  <>
                    {" "}
                    • {folhasNecessarias} folha{folhasNecessarias !== 1 ? "s" : ""}
                  </>
                )}
              </div>
              <div className="rounded-lg bg-[#EEF3FF] px-3 py-2.5 text-[13px] text-[#1A44B4]">
                Aqui aparece só o que ainda não foi impresso. Depois de imprimir, o sistema pergunta
                se saiu certo e tira da lista. Se saiu errado, é só reimprimir.
              </div>
              <Button
                onClick={handlePrint}
                disabled={totalEtiquetas === 0 || gerandoPdf}
                className="h-11 w-full rounded-lg bg-[#1A56DB] font-semibold text-white hover:bg-[#1A44B4]"
              >
                <IconPrinter className="mr-2 h-[17px] w-[17px]" stroke={1.8} />{" "}
                {gerandoPdf ? "Gerando PDF…" : `Imprimir ${totalEtiquetas} etiquetas`}
              </Button>
            </div>
          </V2Card>

          <V2Card title="Logo e frase da loja">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-24 items-center justify-center overflow-hidden rounded-lg border border-[#E4E7EC] bg-white">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Logo"
                      className="h-full w-full object-contain"
                      data-testid="logo-atual"
                    />
                  ) : (
                    <span className="px-1 text-center text-[10px] text-[#667085]">sem logo</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <input
                    ref={logoInput}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    data-testid="logo-arquivo"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void enviarLogo(f);
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={enviandoLogo}
                    onClick={() => logoInput.current?.click()}
                    className="h-9 rounded-lg text-[13px]"
                  >
                    {enviandoLogo ? "Enviando..." : logoUrl ? "Trocar logo" : "Enviar logo"}
                  </Button>
                  <p className="mt-1 text-[11px] text-[#667085]">
                    PNG ou JPG, fundo branco ou transparente. Sem logo, sai o nome da loja.
                  </p>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#667085]">
                  Frase da etiqueta
                </label>
                <Textarea
                  rows={2}
                  value={frase}
                  onChange={(e) => setFraseEdit(e.target.value)}
                  placeholder="Ex.: Realçar sua beleza e (Enter) elevar sua autoestima"
                  data-testid="frase-etiqueta"
                  className="rounded-lg border-[#E4E7EC] text-sm"
                />
                <div className="mt-2 flex items-center gap-3">
                  <Button
                    type="button"
                    onClick={() => void salvarFrase()}
                    disabled={salvandoFrase || fraseEdit === null || fraseEdit === fraseSalva}
                    data-testid="salvar-frase"
                    className="h-9 rounded-lg bg-[#1A56DB] text-[13px] text-white hover:bg-[#1A44B4]"
                  >
                    {salvandoFrase ? "Salvando..." : "Salvar frase"}
                  </Button>
                  <span className="text-[11px] text-[#667085]">
                    Vale para todas as etiquetas desta loja.
                  </span>
                </div>
              </div>
            </div>
          </V2Card>
        </div>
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
            {printItemsLinhas.length > 0 && (
              <button
                onClick={() => setConfirmar(true)}
                className="text-[13px] font-medium text-[#1A56DB] hover:underline"
              >
                Marcar fila como impressa
              </button>
            )}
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
              disabled={totalEtiquetas === 0 || gerandoPdf}
              className="h-[42px] rounded-lg bg-[#1A56DB] hover:bg-[#4335d6] text-white font-semibold gap-2 px-4"
            >
              <IconPrinter className="w-4 h-4" stroke={1.8} />{" "}
              {gerandoPdf ? "Gerando…" : "Imprimir"}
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
          <span
            className="rounded-full bg-[#EEF3FF] px-2.5 py-0.5 text-xs font-semibold text-[#1A44B4]"
            data-testid="pendentes-total"
          >
            {pendentesTotal} peça{pendentesTotal !== 1 ? "s" : ""} sem etiqueta
          </span>
          <button
            type="button"
            onClick={etiquetarPendentes}
            data-testid="etiquetar-estoque"
            className="text-[13px] font-semibold text-[#1A56DB] hover:underline"
          >
            {mostrarTodas ? "1 etiqueta por peça em estoque" : "Colocar todas na fila"}
          </button>
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#344054]">
            <Switch
              checked={mostrarTodas}
              onCheckedChange={setMostrarTodas}
              data-testid="mostrar-todas"
            />
            Mostrar também as já impressas
          </label>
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
        <div
          className="flex flex-wrap items-center gap-2 border-b border-[#E4E7EC] px-4 py-3"
          data-testid="categorias-etiquetas"
        >
          <span className="text-xs font-medium text-[#667085]">Categoria:</span>
          {[
            { id: "todas", nome: "Todas", n: pendentesTotal },
            ...categorias
              .filter((c) => (contagemCategoria.get(c.id) ?? 0) > 0 || categoriaSel === c.id)
              .map((c) => ({ id: c.id, nome: c.nome, n: contagemCategoria.get(c.id) ?? 0 })),
            ...((contagemCategoria.get("sem") ?? 0) > 0
              ? [{ id: "sem", nome: "Sem categoria", n: contagemCategoria.get("sem") ?? 0 }]
              : []),
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              data-testid={`cat-${c.id}`}
              onClick={() => escolherCategoria(c.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                categoriaSel === c.id
                  ? "border-[#1A56DB] bg-[#EEF3FF] text-[#1A44B4]"
                  : "border-[#E4E7EC] bg-white text-[#475467] hover:bg-[#F6F7F9]",
              )}
            >
              {c.nome} ({c.n})
            </button>
          ))}
          {categoriaSel !== "todas" && categoriaSel !== "sem" && (
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs text-[#667085]">Etiqueta desta categoria:</span>
              <Select
                value={
                  folhaDaCategoria(
                    categoriaSel,
                    categorias.find((c) => c.id === categoriaSel)?.nome,
                    escolhasCategoria,
                  ) ?? folhaKey
                }
                onValueChange={(v) => void salvarFolhaCategoria(categoriaSel, v)}
              >
                <SelectTrigger className="h-9 w-[260px] rounded-lg border-[#E4E7EC] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FOLHAS.map((f) => (
                    <SelectItem key={f.key} value={f.key}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <table className="w-full">
          <thead>
            <tr>
              <th className={cn(thBase, "text-left")}>Produto</th>
              <th className={cn(thBase, "text-left")}>Código</th>
              <th className={cn(thBase, "text-center")}>Estoque</th>
              <th className={cn(thBase, "text-right")}>Preço</th>
              <th className={cn(thBase, "text-center w-[120px]")}>Cópias</th>
              <th className={cn(thBase, "text-center w-[120px]")}></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[13px] text-[#667085]">
                  Carregando...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[13px] text-[#667085]">
                  {mostrarTodas || search
                    ? "Nenhum produto encontrado."
                    : "Tudo etiquetado. Produtos novos e compras aparecem aqui automaticamente."}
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
                        <div className="inline-flex items-center overflow-hidden rounded-[9px] border border-[#E4E7EC]">
                          <button
                            type="button"
                            onClick={() => bump(l.id, -1)}
                            aria-label="Menos uma cópia"
                            className="flex h-9 w-7 items-center justify-center text-[#1A44B4] hover:bg-[#EEF3FF]"
                          >
                            <IconMinus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            placeholder="0"
                            value={val > 0 ? String(val) : ""}
                            onChange={(e) =>
                              setCopiaValor(
                                l.id,
                                parseInt(e.target.value.replace(/\D/g, ""), 10) || 0,
                              )
                            }
                            data-testid="copias-input"
                            className="h-9 w-11 border-x border-[#E4E7EC] text-center text-sm font-semibold outline-none focus:bg-[#F5F8FF]"
                          />
                          <button
                            type="button"
                            onClick={() => bump(l.id, 1)}
                            aria-label="Mais uma cópia"
                            className="flex h-9 w-7 items-center justify-center text-[#1A44B4] hover:bg-[#EEF3FF]"
                          >
                            <IconPlus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      {l.pendentes > 0 && l.varianteId && (
                        <button
                          type="button"
                          onClick={() => void dispensar(l)}
                          data-testid="ja-tenho"
                          title="Tirar dos pendentes sem imprimir"
                          className="text-xs font-medium text-[#667085] hover:text-[#101828] hover:underline"
                        >
                          Já tenho a etiqueta
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* PÁGINAS DO PDF (fora da tela; só existem enquanto o PDF é gerado) */}
      {gerandoPdf && (
        <div
          ref={pdfRaiz}
          aria-hidden
          style={{ position: "fixed", left: "-20000px", top: 0, background: "#fff" }}
        >
          <div>
            {isAdesiva && modoTeste
              ? [0].map((i) => (
                  <div
                    key={i}
                    className="etq-pagina-adesiva"
                    data-pdf-pagina=""
                    data-w={folha.w}
                    data-h={folha.h - 0.5}
                    style={{
                      width: `${folha.w}mm`,
                      height: `${folha.h - 0.5}mm`,
                      boxSizing: "border-box",
                      paddingLeft: `${medidas.left}mm`,
                      paddingTop: `${medidas.top}mm`,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: `repeat(${grade.cols}, ${wMm}mm)`,
                        gridAutoRows: `${medidas.passoV}mm`,
                        columnGap: `${medidas.passoH - wMm}mm`,
                      }}
                    >
                      {Array.from({ length: grade.porFolha }).map((_, k) => (
                        <div
                          key={k}
                          style={{
                            width: `${wMm}mm`,
                            height: `${hMm}mm`,
                            boxSizing: "border-box",
                            border: "0.2mm solid #000",
                            fontSize: "7pt",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {k + 1}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              : isAdesiva
                ? paginasAdesiva.map((pg, i) => (
                    <div
                      key={i}
                      className="etq-pagina-adesiva"
                      data-pdf-pagina=""
                      data-w={folha.w}
                      data-h={folha.h - 0.5}
                      style={{
                        width: `${folha.w}mm`,
                        height: `${folha.h - 0.5}mm`,
                        boxSizing: "border-box",
                        paddingLeft: `${medidas.left}mm`,
                        paddingTop: `${medidas.top}mm`,
                        breakAfter: i < paginasAdesiva.length - 1 ? "page" : "auto",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: `repeat(${grade.cols}, ${wMm}mm)`,
                          gridAutoRows: `${medidas.passoV}mm`,
                          columnGap: `${medidas.passoH - wMm}mm`,
                        }}
                      >
                        {pg.map(({ l, key }) => (
                          <EtiquetaCard key={key} dados={dadosDe(l)} {...propsCard} />
                        ))}
                      </div>
                    </div>
                  ))
                : isRolo
                  ? printItems.map(({ l, key }) => (
                      <div
                        key={key}
                        data-pdf-pagina=""
                        data-w={wMm}
                        data-h={hMm}
                        style={{
                          width: `${wMm}mm`,
                          height: `${hMm}mm`,
                          overflow: "hidden",
                          background: "#fff",
                        }}
                      >
                        <EtiquetaCard dados={dadosDe(l)} {...propsCard} />
                      </div>
                    ))
                  : paginasGrade.map((pg, i) => (
                      <div
                        key={i}
                        data-pdf-pagina=""
                        data-w={folha.w}
                        data-h={folha.h}
                        style={{
                          width: `${folha.w}mm`,
                          height: `${folha.h}mm`,
                          boxSizing: "border-box",
                          padding: `${MARGEM_FOLHA}mm`,
                          overflow: "hidden",
                          background: "#fff",
                          display: "grid",
                          gridTemplateColumns: `repeat(${grade.cols}, ${wMm}mm)`,
                          gridAutoRows: `${hMm}mm`,
                          gap: `${ESPACO_ENTRE}mm`,
                          justifyContent: "center",
                          alignContent: "start",
                        }}
                      >
                        {pg.map(({ l, key }) => (
                          <EtiquetaCard key={key} dados={dadosDe(l)} {...propsCard} />
                        ))}
                      </div>
                    ))}
          </div>
        </div>
      )}

      <Dialog open={!!pdfPronto} onOpenChange={(o) => !o && setPdfPronto(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pdfPronto?.teste ? "PDF da folha de teste" : "PDF das etiquetas"}
            </DialogTitle>
            <DialogDescription>
              Toque em Abrir PDF para conferir como ficou e imprima por ele (escala 100%, sem
              margens, papel A4).
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2 flex-col sm:flex-col">
            <Button asChild className="bg-[#1A56DB] text-white hover:bg-[#1A44B4]">
              <a href={pdfPronto?.url} target="_blank" rel="noreferrer" data-testid="abrir-pdf">
                Abrir PDF
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={pdfPronto?.url} download="etiquetas.pdf">
                Baixar PDF
              </a>
            </Button>
            {!pdfPronto?.teste && (
              <Button
                variant="outline"
                data-testid="ja-imprimi"
                onClick={() => {
                  setPdfPronto(null);
                  setConfirmar(true);
                }}
              >
                Já imprimi — conferir se saíram certas
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmar} onOpenChange={setConfirmar}>
        <DialogContent className="max-w-md print:hidden">
          <DialogHeader>
            <DialogTitle>As etiquetas saíram certas?</DialogTitle>
            <DialogDescription>
              Se sim, elas saem da lista e só voltam quando chegar estoque novo. Se deu erro, a fila
              fica como está para imprimir de novo.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg bg-[#F6F7F9] px-3 py-2 text-sm text-[#344054]">
            {printItemsLinhas.reduce((n, x) => n + x.qtd, 0)} etiquetas em {printItemsLinhas.length}{" "}
            item(ns)
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setConfirmar(false)} disabled={salvando}>
              Não, imprimir de novo
            </Button>
            <Button
              onClick={() => void marcarImpressas()}
              disabled={salvando}
              data-testid="confirmar-impressas"
              className="bg-[#1A56DB] text-white hover:bg-[#1A44B4]"
            >
              Sim, saíram certas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
