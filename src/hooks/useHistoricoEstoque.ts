/**
 * VENDY360-DOC — Hook useHistoricoEstoque
 * Arquivo: src/hooks/useHistoricoEstoque.ts
 *
 * Retorna produtos cadastrados e movimentações de estoque do tenant no período,
 * apenas quando os filtros forem aplicados (enabled = filtrosAplicados).
 *
 * Convenções:
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Sem dados mockados. Todas as queries filtram por tenant_id via useTenant().
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export interface HistoricoFiltros {
  dataInicio: string; // ISO date (yyyy-mm-dd)
  dataFim: string;    // ISO date (yyyy-mm-dd)
  lojaId: string | null;
  autorId: string | null;
  termoBusca: string;
  filtrosAplicados: boolean;
}

export interface AutorInfo {
  id: string | null;
  nome: string;
  iniciais: string;
}

export interface ProdutoCadastradoRow {
  id: string;
  nome: string;
  sku: string | null;
  codigo_barras: string | null;
  categoria: string | null;
  created_at: string;
  autor: AutorInfo;
}

export interface MovimentacaoRow {
  id: string;
  tipo: string;
  quantidade: number;
  motivo: string | null;
  created_at: string;
  produto: {
    id: string | null;
    nome: string | null;
    sku: string | null;
    codigo_barras: string | null;
    categoria: string | null;
  };
  autor: AutorInfo;
}

export interface HistoricoResult {
  produtos: ProdutoCadastradoRow[];
  movimentacoes: MovimentacaoRow[];
  totais: { produtos: number; movimentacoes: number };
}

function iniciaisDe(nome: string | null | undefined): string {
  if (!nome) return "—";
  const partes = nome.trim().split(/\s+/).slice(0, 2);
  return partes.map((p) => p[0]?.toUpperCase() ?? "").join("") || "—";
}

function fimDoDia(dataISO: string): string {
  // dataISO no formato yyyy-mm-dd -> inclui o dia inteiro
  return `${dataISO}T23:59:59.999`;
}
function inicioDoDia(dataISO: string): string {
  return `${dataISO}T00:00:00.000`;
}

export function useHistoricoEstoque(filtros: HistoricoFiltros) {
  const { tenantId } = useTenant();
  const enabled = !!tenantId && filtros.filtrosAplicados && !!filtros.dataInicio && !!filtros.dataFim;

  return useQuery<HistoricoResult>({
    queryKey: [
      "historico-estoque",
      tenantId,
      filtros.dataInicio,
      filtros.dataFim,
      filtros.lojaId,
      filtros.autorId,
      filtros.termoBusca,
    ],
    enabled,
    queryFn: async () => {
      const de = inicioDoDia(filtros.dataInicio);
      const ate = fimDoDia(filtros.dataFim);
      const termo = filtros.termoBusca.trim();

      // ============ AUTORES (tenant_members) ============
      const { data: membros } = await supabase
        .from("tenant_members")
        .select("user_id, nome")
        .eq("tenant_id", tenantId!);
      const autorMap = new Map<string, string>();
      (membros ?? []).forEach((m: any) => {
        if (m.user_id) autorMap.set(m.user_id, m.nome || "");
      });
      const resolverAutor = (userId: string | null | undefined): AutorInfo => {
        if (!userId) return { id: null, nome: "—", iniciais: "—" };
        const nome = autorMap.get(userId) || "";
        return { id: userId, nome: nome || "Usuário", iniciais: iniciaisDe(nome || "Usuário") };
      };

      // ============ PRODUTOS CADASTRADOS ============
      let prodQuery = supabase
        .from("produtos")
        .select("id, nome, sku, codigo_barras, ean, created_at, created_by, loja_id, categorias(nome)")
        .eq("tenant_id", tenantId!)
        .gte("created_at", de)
        .lte("created_at", ate)
        .order("created_at", { ascending: false });

      if (filtros.lojaId) prodQuery = prodQuery.eq("loja_id", filtros.lojaId);
      if (filtros.autorId) prodQuery = prodQuery.eq("created_by", filtros.autorId);
      if (termo) {
        const t = `%${termo}%`;
        prodQuery = prodQuery.or(
          `nome.ilike.${t},sku.ilike.${t},codigo_barras.ilike.${t},ean.ilike.${t}`
        );
      }

      const { data: prodData, error: prodErr } = await prodQuery;
      if (prodErr) throw prodErr;

      const produtos: ProdutoCadastradoRow[] = (prodData ?? []).map((p: any) => ({
        id: p.id,
        nome: p.nome,
        sku: p.sku ?? null,
        codigo_barras: p.codigo_barras ?? p.ean ?? null,
        categoria: p.categorias?.nome ?? null,
        created_at: p.created_at,
        autor: resolverAutor(p.created_by),
      }));

      // ============ MOVIMENTAÇÕES DE ESTOQUE ============
      let movimentacoes: MovimentacaoRow[] = [];
      {
        let movQuery = supabase
          .from("movimentacoes_estoque")
          .select(
            "id, tipo, quantidade, motivo, created_at, loja_id, variante_id, created_by, produto_variantes!inner(id, produto_id, produtos!inner(id, nome, sku, codigo_barras, ean, tenant_id, categorias(nome)))"
          )
          .eq("tenant_id", tenantId!)
          .gte("created_at", de)
          .lte("created_at", ate)
          .order("created_at", { ascending: false })
          .limit(1000);

        if (filtros.lojaId) movQuery = movQuery.eq("loja_id", filtros.lojaId);
        if (filtros.autorId) movQuery = movQuery.eq("created_by", filtros.autorId);

        const { data: movData, error: movErr } = await movQuery;
        if (movErr) throw movErr;

        movimentacoes = (movData ?? []).map((m: any) => {
          const prod = m.produto_variantes?.produtos;
          return {
            id: m.id,
            tipo: m.tipo,
            quantidade: m.quantidade,
            motivo: m.motivo ?? null,
            created_at: m.created_at,
            produto: {
              id: prod?.id ?? null,
              nome: prod?.nome ?? null,
              sku: prod?.sku ?? null,
              codigo_barras: prod?.codigo_barras ?? prod?.ean ?? null,
              categoria: prod?.categorias?.nome ?? null,
            },
            autor: resolverAutor(m.created_by),
          };
        });

        if (termo) {
          const t = termo.toLowerCase();
          movimentacoes = movimentacoes.filter((m) => {
            const p = m.produto;
            return (
              (p.nome && p.nome.toLowerCase().includes(t)) ||
              (p.sku && p.sku.toLowerCase().includes(t)) ||
              (p.codigo_barras && p.codigo_barras.toLowerCase().includes(t))
            );
          });
        }
      }

      return {
        produtos,
        movimentacoes,
        totais: { produtos: produtos.length, movimentacoes: movimentacoes.length },
      };
    },
  });
}

/**
 * Lista os autores distintos que já cadastraram produtos neste tenant,
 * para popular o filtro "Quem cadastrou".
 */
export function useAutoresHistorico() {
  const { tenantId } = useTenant();

  return useQuery<AutorInfo[]>({
    queryKey: ["historico-estoque-autores", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const [{ data: prods, error: prodErr }, { data: movs, error: movErr }] = await Promise.all([
        supabase
          .from("produtos")
          .select("created_by")
          .eq("tenant_id", tenantId!)
          .not("created_by", "is", null),
        supabase
          .from("movimentacoes_estoque")
          .select("created_by")
          .eq("tenant_id", tenantId!)
          .not("created_by", "is", null),
      ]);
      if (prodErr) throw prodErr;
      if (movErr) throw movErr;

      const ids = Array.from(
        new Set(
          [...(prods ?? []), ...(movs ?? [])]
            .map((r: any) => r.created_by)
            .filter(Boolean)
        )
      );
      if (ids.length === 0) return [];

      const { data: membros } = await supabase
        .from("tenant_members")
        .select("user_id, nome")
        .eq("tenant_id", tenantId!)
        .in("user_id", ids);

      const nomeMap = new Map<string, string>();
      (membros ?? []).forEach((m: any) => {
        if (m.user_id) nomeMap.set(m.user_id, m.nome || "");
      });

      return ids.map((id) => {
        const nome = nomeMap.get(id) || "Usuário";
        return { id, nome, iniciais: iniciaisDe(nome) };
      });
    },
  });
}
