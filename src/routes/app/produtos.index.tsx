/**
 * VENDY360-DOC — Catálogo de Produtos
 * Arquivo: src/routes/app/produtos.index.tsx
 *
 * CRUD de produtos: listagem paginada (50/pg), busca e filtro NO BANCO,
 * criação/edição via ProdutoForm e ações (histórico, editar, arquivar).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Package,
  Plus,
  Search,
  Filter,
  MoreVertical,
  Tag,
  AlertTriangle,
  Grid,
  List,
  Upload,
  Layers,
  Loader2,
  Trash2,
  History as HistoryIcon,
  AlertCircle,
  Boxes,
  Clock,
  DollarSign,
  Barcode,
} from "lucide-react";
import { useMemo, useState } from "react";
import { GridTable, PageHeader, Pill, StatStrip, V2Card } from "@/components/layout/v2";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FiltroValorCampos } from "@/components/ui/filtro-valor";
import { faixaDeValor } from "@/lib/filtro-valor";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ProdutoForm } from "@/components/estoque/ProdutoForm";
import { useMultiLojaStore } from "@/hooks/use-multi-loja";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ListPager } from "@/components/ui/list-pager";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/app/produtos/")({
  component: Produtos,
});

const PAGE_SIZE = 50;

function Produtos() {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>("todas");
  const [valorMin, setValorMin] = useState("");
  const [valorMax, setValorMax] = useState("");
  const debMin = useDebouncedValue(valorMin, 400);
  const debMax = useDebouncedValue(valorMax, 400);
  const faixa = useMemo(() => faixaDeValor(debMin, debMax), [debMin, debMax]);
  const [page, setPage] = useState(0);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editProduto, setEditProduto] = useState<any | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { selectedLojaId } = useMultiLojaStore();

  // Ao mudar busca/filtro, volta pra primeira página
  useMemo(
    () => setPage(0),
    [debouncedSearch, categoriaFiltro, selectedLojaId, faixa.min, faixa.max],
  );

  // Categorias para o dropdown (tabela dedicada)
  const { data: categorias = [] } = useQuery({
    queryKey: ["produtos-categorias-lista"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categorias").select("id, nome").order("nome");
      if (error) throw error;
      return (data ?? []) as { id: string; nome: string }[];
    },
    staleTime: 5 * 60_000,
  });
  const categoriaNome =
    categoriaFiltro === "todas"
      ? "Categorias"
      : (categorias.find((c) => c.id === categoriaFiltro)?.nome ?? "Categoria");

  const {
    data,
    isLoading,
    isFetching,
    error: produtosError,
  } = useQuery({
    queryKey: [
      "produtos",
      selectedLojaId,
      debouncedSearch,
      categoriaFiltro,
      faixa.min,
      faixa.max,
      page,
    ],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let q = supabase
        .from("produtos")
        .select(`*, produto_variantes ( * )`, { count: "exact" })
        .eq("ativo", true)
        .eq("produto_variantes.ativo", true)
        .order("created_at", { ascending: false });

      const termo = debouncedSearch.trim();
      if (termo) {
        // Busca em nome OU sku via .or (ilike no banco)
        const safe = termo.replace(/[,()]/g, " ");
        q = q.or(`nome.ilike.%${safe}%,sku.ilike.%${safe}%`);
      }
      if (categoriaFiltro !== "todas" && categoriaFiltro !== "sem_estoque") {
        q = q.eq("categoria_id", categoriaFiltro);
      }
      if (faixa.min !== null) q = q.gte("preco_venda", faixa.min);
      if (faixa.max !== null) q = q.lte("preco_venda", faixa.max);

      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, error, count } = await q.range(from, to);
      if (error) throw error;
      return { rows: data ?? [], total: count ?? 0 };
    },
  });

  const produtos = data?.rows ?? [];
  const total = data?.total ?? 0;

  // Resumo geral do estoque (todas as variantes ativas do tenant, sem paginação)
  const { data: resumo } = useQuery({
    queryKey: ["produtos", "resumo-estoque", selectedLojaId],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produto_variantes")
        .select("estoque, estoque_minimo, produtos!inner(preco_venda, created_at, ativo)")
        .eq("ativo", true)
        .eq("produtos.ativo", true)
        .range(0, 9999);
      if (error) throw error;
      const rows = (data ?? []) as Array<{
        estoque: number | null;
        estoque_minimo: number | null;
        produtos: { preco_venda: number | null; created_at: string } | null;
      }>;
      const now = Date.now();
      let totalUnidades = 0;
      let valorCentavos = 0;
      let estoqueBaixo = 0;
      let idadePonderadaDias = 0;
      for (const r of rows) {
        const q = r.estoque ?? 0;
        totalUnidades += q;
        valorCentavos += q * (r.produtos?.preco_venda ?? 0);
        if (q <= (r.estoque_minimo ?? 0)) estoqueBaixo += 1;
        if (r.produtos?.created_at) {
          const dias = Math.max(0, (now - new Date(r.produtos.created_at).getTime()) / 86_400_000);
          idadePonderadaDias += dias * q;
        }
      }
      const tempoMedioDias = totalUnidades > 0 ? idadePonderadaDias / totalUnidades : null;
      return {
        totalUnidades,
        valorCentavos,
        estoqueBaixo,
        skus: rows.length,
        tempoMedioDias,
      };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("produtos").update({ ativo: false }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["produtos"] });
      toast.success("Produto arquivado!");
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao arquivar produto");
    },
  });

  const abrirNovo = () => navigate({ to: "/app/produtos/novo" });
  const catAtiva = categoriaFiltro;
  return (
    <div className="space-y-5">
      <PageHeader
        title="Catálogo"
        actions={
          <>
            <Button
              variant="outline"
              className="bg-white"
              onClick={() => navigate({ to: "/app/importacao" })}
            >
              Importar planilha
            </Button>
            <Button onClick={abrirNovo} className="bg-[#1A56DB] hover:bg-[#1A44B4]">
              Novo produto
            </Button>
          </>
        }
      />

      <StatStrip
        items={[
          [
            "Peças em estoque",
            (resumo?.totalUnidades ?? 0).toLocaleString("pt-BR"),
            `${total.toLocaleString("pt-BR")} produtos`,
          ],
          [
            "Valor do estoque",
            `R$ ${((resumo?.valorCentavos ?? 0) / 100).toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`,
            "a preço de venda",
          ],
          [
            "Tempo médio parado",
            resumo?.tempoMedioDias == null ? "—" : `${Math.round(resumo.tempoMedioDias)} dias`,
            "peças no estoque",
          ],
          [
            "Estoque baixo",
            (resumo?.estoqueBaixo ?? 0).toLocaleString("pt-BR"),
            "variações no mínimo",
          ],
        ]}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
          <Input
            placeholder="Buscar por nome, código ou etiqueta"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-10 bg-white border-[#D0D5DD] rounded-lg"
          />
        </div>
        <FiltroValorCampos
          min={valorMin}
          max={valorMax}
          onMin={setValorMin}
          onMax={setValorMax}
          className="h-10 bg-white border-[#D0D5DD] rounded-lg"
        />
        <div className="flex gap-2 overflow-x-auto">
          {[
            { id: "todas", nome: "Todas" },
            ...categorias,
            { id: "sem_estoque", nome: "Sem estoque" },
          ].map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setCategoriaFiltro(c.id);
                setPage(0);
              }}
              className={cn(
                "shrink-0 h-9 px-4 rounded-full border text-[13px] font-semibold",
                catAtiva === c.id
                  ? "bg-[#101828] text-white border-[#101828]"
                  : "bg-white text-[#344054] border-[#E4E7EC] hover:border-[#D0D5DD]",
              )}
            >
              {c.nome}
            </button>
          ))}
        </div>
      </div>

      <V2Card
        title="Produtos"
        right={`${total.toLocaleString("pt-BR")} produtos`}
        className="min-w-0"
      >
        {produtosError ? (
          <div className="flex flex-col items-center justify-center py-12 text-[#667085] gap-2">
            <AlertCircle className="h-8 w-8 text-red-400" />
            <p className="text-sm">Erro ao carregar dados. Tente recarregar a página.</p>
          </div>
        ) : isLoading ? (
          <div className="h-48 flex items-center justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#1A56DB]" />
          </div>
        ) : (
          <GridTable
            cols={[
              ["", "44px"],
              ["Produto", "1.6fr"],
              ["Categoria", "110px"],
              ["Preço", "100px"],
              ["Estoque", "120px"],
              ["Vitrine", "100px"],
              ["", "210px"],
            ]}
            empty="Nenhum produto encontrado. Cadastre o primeiro ou ajuste a busca."
            rows={produtos
              .filter((p: any) =>
                categoriaFiltro === "sem_estoque"
                  ? (p.produto_variantes ?? []).reduce(
                      (a: number, v: any) => a + (v.estoque || 0),
                      0,
                    ) === 0
                  : true,
              )
              .map((p: any) => {
                const vars: any[] = p.produto_variantes ?? [];
                const estoqueTotal = vars.reduce((acc, v) => acc + (v.estoque || 0), 0);
                const baixo = vars.some((v) => (v.estoque || 0) <= (v.estoque_minimo || 0));
                return {
                  key: p.id,
                  cells: [
                    <span className="block w-9 h-9 rounded-md bg-[#F2F4F7]" />,
                    <div className="min-w-0">
                      <div className="font-semibold break-words sm:truncate">{p.nome}</div>
                      <div className="text-xs text-[#667085] break-words sm:truncate">
                        {p.sku || "—"} ·{" "}
                        {vars.length === 1 ? "1 variação" : `${vars.length} variações`}
                      </div>
                    </div>,
                    <span className="text-[#475467]">
                      {categorias.find((c) => c.id === p.categoria_id)?.nome || "Geral"}
                    </span>,
                    <span className="tabular-nums">
                      R${" "}
                      {((p.preco_venda || 0) / 100).toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                      })}
                    </span>,
                    estoqueTotal === 0 ? (
                      <Pill tone="red">Sem estoque</Pill>
                    ) : estoqueTotal === 1 ? (
                      <Pill tone="red">Última peça</Pill>
                    ) : baixo ? (
                      <Pill tone="amber">Poucas · {estoqueTotal}</Pill>
                    ) : (
                      <span>{estoqueTotal} un.</span>
                    ),
                    p.vitrine_ativa ? (
                      <Pill tone="green">Na vitrine</Pill>
                    ) : (
                      <Pill tone="gray">Oculto</Pill>
                    ),
                    <div className="flex justify-end gap-3 text-sm font-semibold">
                      <button
                        className="text-[#667085] hover:underline"
                        onClick={() =>
                          navigate({ to: "/app/produtos/$id/historico", params: { id: p.id } })
                        }
                      >
                        Histórico
                      </button>
                      <button
                        className="text-[#1A56DB] hover:underline"
                        onClick={() =>
                          navigate({ to: "/app/produtos/$id/editar", params: { id: p.id } })
                        }
                      >
                        Editar
                      </button>
                      <button
                        className="text-red-600 hover:underline"
                        onClick={() => {
                          if (window.confirm(`Arquivar "${p.nome}"?`)) deleteMutation.mutate(p.id);
                        }}
                      >
                        Arquivar
                      </button>
                    </div>,
                  ],
                };
              })}
          />
        )}
        <div className="pt-3">
          <ListPager
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
            isFetching={isFetching}
          />
        </div>
      </V2Card>

      <ProdutoForm
        open={isFormOpen}
        onOpenChange={(o) => {
          setIsFormOpen(o);
          if (!o) setEditProduto(null);
        }}
        produto={editProduto}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ["produtos"] })}
      />
    </div>
  );
}
