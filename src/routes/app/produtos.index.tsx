/**
 * VENDY360-DOC — Catálogo de Produtos
 * Arquivo: src/routes/app/produtos.index.tsx
 *
 * CRUD de produtos: listagem paginada (50/pg), busca e filtro NO BANCO,
 * criação/edição via ProdutoForm e ações (histórico, editar, arquivar).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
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
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const [page, setPage] = useState(0);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editProduto, setEditProduto] = useState<any | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { selectedLojaId } = useMultiLojaStore();

  // Ao mudar busca/filtro, volta pra primeira página
  useMemo(() => setPage(0), [debouncedSearch, categoriaFiltro, selectedLojaId]);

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
    queryKey: ["produtos", selectedLojaId, debouncedSearch, categoriaFiltro, page],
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
      if (categoriaFiltro !== "todas") {
        q = q.eq("categoria_id", categoriaFiltro);
      }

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
          const dias = Math.max(
            0,
            (now - new Date(r.produtos.created_at).getTime()) / 86_400_000,
          );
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

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Produtos
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="font-black gap-2 h-12 rounded-xl border-slate-200"
            onClick={() => navigate({ to: "/app/importacao" })}
          >
            <Upload className="w-5 h-5" /> Importar
          </Button>
          <Button
            onClick={() => {
              setEditProduto(null);
              setIsFormOpen(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-indigo-100"
          >
            <Plus className="w-5 h-5" /> Novo Produto
          </Button>
        </div>
      </div>

      {/* Summary Row — visão geral do estoque atual */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          {
            label: "Total do estoque",
            valor: (resumo?.totalUnidades ?? 0).toLocaleString("pt-BR"),
            sufixo: "unidades",
            Icon: Boxes,
            tone: "text-indigo-600",
          },
          {
            label: "Tempo médio de estoque",
            valor:
              resumo?.tempoMedioDias == null
                ? "—"
                : Math.round(resumo.tempoMedioDias).toLocaleString("pt-BR"),
            sufixo: resumo?.tempoMedioDias == null ? "sem dados" : "dias em média",
            Icon: Clock,
            tone: "text-amber-600",
          },
          {
            label: "Valor total do estoque",
            valor: `R$ ${((resumo?.valorCentavos ?? 0) / 100).toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`,
            sufixo: "a preço de venda",
            Icon: DollarSign,
            tone: "text-emerald-600",
          },
          {
            label: "SKUs cadastrados",
            valor: (resumo?.skus ?? 0).toLocaleString("pt-BR"),
            sufixo: `${total.toLocaleString("pt-BR")} produtos`,
            Icon: Barcode,
            tone: "text-sky-600",
          },
          {
            label: "Estoque baixo",
            valor: (resumo?.estoqueBaixo ?? 0).toLocaleString("pt-BR"),
            sufixo: "SKUs em ruptura",
            Icon: AlertTriangle,
            tone: "text-red-600",
          },
        ].map(({ label, valor, sufixo, Icon, tone }) => (
          <Card key={label} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {label}
                </span>
                <div className={tone}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-slate-900">{valor}</div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                {sufixo}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>


      {/* Toolbar */}
      <div className="flex items-center justify-between bg-white p-3 rounded-2xl shadow-sm border border-slate-50">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative w-80 max-w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar por nome, SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl"
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-11 px-4 rounded-xl gap-2 font-bold text-slate-500 hover:bg-slate-50"
              >
                <Filter className="w-4 h-4" /> {categoriaNome}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 max-h-72 overflow-auto">
              <DropdownMenuItem onClick={() => setCategoriaFiltro("todas")}>
                Todas as categorias
              </DropdownMenuItem>
              {categorias.map((cat) => (
                <DropdownMenuItem key={cat.id} onClick={() => setCategoriaFiltro(cat.id)}>
                  {cat.nome}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-50 p-1 rounded-xl">
            <Button
              variant={view === "grid" ? "outline" : "ghost"}
              size="icon"
              onClick={() => setView("grid")}
              className={cn(
                "h-9 w-9 rounded-lg shadow-sm transition-all",
                view === "grid" ? "bg-white text-indigo-600" : "text-slate-400",
              )}
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              variant={view === "list" ? "outline" : "ghost"}
              size="icon"
              onClick={() => setView("list")}
              className={cn(
                "h-9 w-9 rounded-lg shadow-sm transition-all",
                view === "list" ? "bg-white text-indigo-600" : "text-slate-400",
              )}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      {produtosError ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-500 gap-2">
          <AlertCircle className="h-8 w-8 text-red-400" />
          <p className="text-sm font-medium">Erro ao carregar dados. Tente recarregar a página.</p>
        </div>
      ) : isLoading ? (
        <div className="h-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      ) : produtos.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-2 border-slate-100 bg-white/50 rounded-[32px]">
          <Package className="w-12 h-12 text-slate-200 mx-auto mb-4" />
          <h3 className="text-xl font-black text-slate-900 mb-2">Nenhum produto encontrado</h3>
          <p className="text-slate-500 font-bold mb-8">
            Comece cadastrando seu primeiro item ou ajuste sua busca.
          </p>
          <Button
            onClick={() => {
              setEditProduto(null);
              setIsFormOpen(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black h-12 px-8 rounded-xl"
          >
            Cadastrar Produto
          </Button>
        </Card>
      ) : (
        <>
          <div
            className={cn(
              "grid gap-6",
              view === "grid"
                ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                : "grid-cols-1",
            )}
          >
            {produtos.map((p: any) => {
              const estoqueTotal =
                p.produto_variantes?.reduce((acc: number, v: any) => acc + (v.estoque || 0), 0) ||
                0;
              const emRuptura = p.produto_variantes?.some(
                (v: any) => (v.estoque || 0) <= (v.estoque_minimo || 0),
              );

              return (
                <Card
                  key={p.id}
                  className="border-none shadow-sm bg-white hover:shadow-md transition-all group rounded-[24px] overflow-hidden"
                >
                  <div className="aspect-square bg-slate-50 relative flex items-center justify-center text-slate-200">
                    <Tag className="w-16 h-16 opacity-50" />
                    <div className="absolute top-4 right-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 rounded-lg shadow-sm text-slate-400 hover:text-slate-900 bg-white"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl font-bold">
                          <DropdownMenuItem
                            className="gap-2 cursor-pointer"
                            onSelect={() =>
                              navigate({ to: "/app/produtos/$id/historico", params: { id: p.id } })
                            }
                          >
                            <HistoryIcon className="w-4 h-4" /> Ver histórico completo
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2 cursor-pointer"
                            onClick={() => {
                              setEditProduto(p);
                              setIsFormOpen(true);
                            }}
                          >
                            Editar Produto
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2 text-red-600 cursor-pointer"
                            onClick={() => deleteMutation.mutate(p.id)}
                          >
                            <Trash2 className="w-4 h-4" /> Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <div className="absolute bottom-4 left-4">
                      <Badge
                        className={cn(
                          "font-black text-[9px] uppercase tracking-widest px-2 py-0.5 border-none",
                          emRuptura ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600",
                        )}
                      >
                        {emRuptura ? (
                          <>
                            <AlertTriangle className="w-3 h-3 inline mr-1" />
                            Estoque Baixo
                          </>
                        ) : (
                          "Em Dia"
                        )}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500">
                        {categorias.find((c) => c.id === p.categoria_id)?.nome || "Geral"}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        {p.sku}
                      </span>
                    </div>
                    <h3 className="font-black text-slate-900 text-lg mb-1 line-clamp-1">
                      {p.nome}
                    </h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">
                      {p.produto_variantes?.length || 0} Variantes
                    </p>
                    <div className="flex items-end justify-between pt-4 border-t border-slate-50">
                      <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block">
                          Preço Venda
                        </span>
                        <div className="text-xl font-black text-slate-900">
                          R$ {((p.preco_venda || 0) / 100).toLocaleString("pt-BR")}
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block">
                          Estoque
                        </span>
                        <div className="text-sm font-black text-slate-900">{estoqueTotal} un</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <ListPager
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
            isFetching={isFetching}
          />
        </>
      )}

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
