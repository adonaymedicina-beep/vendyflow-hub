/**
 * VENDY360-DOC — Hook useHistoricoCaixa
 * Arquivo: src/hooks/useHistoricoCaixa.ts
 *
 * Retorna sessões de caixa do tenant no período com totais derivados (vendas,
 * suprimentos, sangrias) e metadados de operador/loja, para a visão de
 * "Histórico de Caixa" mostrada quando não existe caixa aberto.
 *
 * Convenções:
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Sem dados mockados. Todas as queries filtram por tenant_id via useTenant().
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useAuth } from "@/contexts/AuthContext";

export interface HistoricoCaixaFiltros {
  dataInicio: string; // yyyy-mm-dd
  dataFim: string; // yyyy-mm-dd
  lojaId: string | null;
  operadorId: string | null;
}

export interface OperadorInfo {
  id: string | null;
  nome: string;
  iniciais: string;
}

export interface SessaoCaixaRow {
  id: string;
  aberto_em: string;
  fechado_em: string | null;
  status: string;
  saldo_inicial: number | null;
  saldo_final: number | null;
  saldo_declarado: number | null;
  diferenca: number | null;
  reaberto_em: string | null;
  reaberto_por_nome: string | null;
  loja_id: string;
  loja_nome: string;
  operador: OperadorInfo;
  totalVendas: number;
  totalSuprimentos: number;
  totalSangrias: number;
  ehUltimaDoDia: boolean;
  podeReabrir: boolean;
}

function iniciaisDe(nome: string | null | undefined): string {
  if (!nome) return "—";
  const partes = nome.trim().split(/\s+/).slice(0, 2);
  return partes.map((p) => p[0]?.toUpperCase() ?? "").join("") || "—";
}

function inicioDoDia(iso: string) {
  return `${iso}T00:00:00.000`;
}
function fimDoDia(iso: string) {
  return `${iso}T23:59:59.999`;
}

function diaCivilKey(iso: string): string {
  // agrupar pelo dia civil (yyyy-mm-dd) na timezone local
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function useHistoricoCaixa(filtros: HistoricoCaixaFiltros) {
  const { tenantId } = useTenant();
  const { user } = useAuth();
  const enabled = !!tenantId && !!filtros.dataInicio && !!filtros.dataFim;

  return useQuery<SessaoCaixaRow[]>({
    queryKey: [
      "historico-caixa",
      tenantId,
      filtros.dataInicio,
      filtros.dataFim,
      filtros.lojaId,
      filtros.operadorId,
      user?.id,
    ],
    enabled,
    queryFn: async () => {
      const de = inicioDoDia(filtros.dataInicio);
      const ate = fimDoDia(filtros.dataFim);

      // Papel do usuário atual no tenant (para podeReabrir)
      let currentRole: string | null = null;
      if (user?.id) {
        const { data: me } = await supabase
          .from("tenant_members")
          .select("role")
          .eq("tenant_id", tenantId!)
          .eq("user_id", user.id)
          .maybeSingle();
        currentRole = (me as any)?.role ?? null;
      }
      const isAdmin = currentRole === "admin";

      // Sessões no período
      let q = supabase
        .from("caixa_sessoes")
        .select(
          "id, aberto_em, fechado_em, status, saldo_inicial, saldo_final, saldo_declarado, diferenca, reaberto_em, reaberto_por, usuario_id, loja_id",
        )
        .eq("tenant_id", tenantId!)
        .gte("aberto_em", de)
        .lte("aberto_em", ate)
        .order("aberto_em", { ascending: false });
      if (filtros.lojaId) q = q.eq("loja_id", filtros.lojaId);
      if (filtros.operadorId) q = q.eq("usuario_id", filtros.operadorId);

      const { data: sessoes, error } = await q;
      if (error) throw error;
      const rows = sessoes ?? [];

      if (rows.length === 0) return [];

      const sessaoIds = rows.map((s: any) => s.id);
      const userIds = Array.from(
        new Set(rows.flatMap((s: any) => [s.usuario_id, s.reaberto_por]).filter(Boolean)),
      );
      const lojaIds = Array.from(new Set(rows.map((s: any) => s.loja_id).filter(Boolean)));

      const [{ data: membros }, { data: lojas }, { data: vendas }, { data: movs }] =
        await Promise.all([
          userIds.length > 0
            ? supabase
                .from("tenant_members")
                .select("user_id, nome")
                .eq("tenant_id", tenantId!)
                .in("user_id", userIds)
            : Promise.resolve({ data: [] as any[] }),
          lojaIds.length > 0
            ? supabase.from("lojas").select("id, nome").in("id", lojaIds)
            : Promise.resolve({ data: [] as any[] }),
          supabase
            .from("vendas")
            .select("sessao_id, total, status")
            .eq("tenant_id", tenantId!)
            .in("sessao_id", sessaoIds),
          supabase
            .from("caixa_movimentacoes")
            .select("sessao_id, tipo, valor")
            .eq("tenant_id", tenantId!)
            .in("sessao_id", sessaoIds),
        ]);

      const nomeUser = new Map<string, string>();
      (membros ?? []).forEach((m: any) => {
        if (m.user_id) nomeUser.set(m.user_id, m.nome || "");
      });
      const nomeLoja = new Map<string, string>();
      (lojas ?? []).forEach((l: any) => {
        nomeLoja.set(l.id, l.nome || "");
      });

      const vendasBySess = new Map<string, number>();
      (vendas ?? []).forEach((v: any) => {
        if (v.status === "cancelada") return;
        vendasBySess.set(v.sessao_id, (vendasBySess.get(v.sessao_id) || 0) + (v.total || 0));
      });

      const supByS = new Map<string, number>();
      const sangByS = new Map<string, number>();
      (movs ?? []).forEach((m: any) => {
        const val = Number(m.valor) || 0;
        if (m.tipo === "suprimento" || m.tipo === "entrada") {
          supByS.set(m.sessao_id, (supByS.get(m.sessao_id) || 0) + Math.abs(val));
        } else if (m.tipo === "sangria") {
          sangByS.set(m.sessao_id, (sangByS.get(m.sessao_id) || 0) + Math.abs(val));
        }
      });

      // Para "última do dia" por loja: agrupar por (loja_id + dia) e marcar a mais recente
      // Precisamos considerar TODAS as sessões do dia/loja (não só do filtro).
      // Buscar apenas os dias/lojas presentes.
      const paresDiaLoja = new Set(
        rows.map((s: any) => `${s.loja_id}|${diaCivilKey(s.aberto_em)}`),
      );
      // Se filtros de loja/operador restringiram, ainda precisamos saber a última DE FATO do dia por loja.
      const diasUnicos = Array.from(new Set(rows.map((s: any) => diaCivilKey(s.aberto_em))));
      const lojaSet = Array.from(new Set(rows.map((s: any) => s.loja_id).filter(Boolean)));
      const ultimaPorDiaLoja = new Map<string, string>(); // key `${loja}|${dia}` -> sessaoId
      if (diasUnicos.length > 0 && lojaSet.length > 0) {
        const minDia = diasUnicos.reduce((a, b) => (a < b ? a : b));
        const maxDia = diasUnicos.reduce((a, b) => (a > b ? a : b));
        const { data: allDia } = await supabase
          .from("caixa_sessoes")
          .select("id, loja_id, aberto_em")
          .eq("tenant_id", tenantId!)
          .in("loja_id", lojaSet)
          .gte("aberto_em", inicioDoDia(minDia))
          .lte("aberto_em", fimDoDia(maxDia))
          .order("aberto_em", { ascending: false });
        (allDia ?? []).forEach((s: any) => {
          const key = `${s.loja_id}|${diaCivilKey(s.aberto_em)}`;
          if (!paresDiaLoja.has(key)) return;
          if (!ultimaPorDiaLoja.has(key)) ultimaPorDiaLoja.set(key, s.id);
        });
      }

      return rows.map((s: any): SessaoCaixaRow => {
        const opNome = nomeUser.get(s.usuario_id) || "Usuário";
        const reabNome = s.reaberto_por ? nomeUser.get(s.reaberto_por) || "Usuário" : null;
        const key = `${s.loja_id}|${diaCivilKey(s.aberto_em)}`;
        const ehUltima = ultimaPorDiaLoja.get(key) === s.id;
        return {
          id: s.id,
          aberto_em: s.aberto_em,
          fechado_em: s.fechado_em,
          status: s.status,
          saldo_inicial: s.saldo_inicial,
          saldo_final: s.saldo_final,
          saldo_declarado: s.saldo_declarado,
          diferenca: s.diferenca,
          reaberto_em: s.reaberto_em,
          reaberto_por_nome: reabNome,
          loja_id: s.loja_id,
          loja_nome: nomeLoja.get(s.loja_id) || "Loja",
          operador: {
            id: s.usuario_id ?? null,
            nome: opNome,
            iniciais: iniciaisDe(opNome),
          },
          totalVendas: vendasBySess.get(s.id) || 0,
          totalSuprimentos: supByS.get(s.id) || 0,
          totalSangrias: sangByS.get(s.id) || 0,
          ehUltimaDoDia: ehUltima,
          podeReabrir: s.status === "fechado" && ehUltima && isAdmin,
        };
      });
    },
  });
}

/**
 * Lista operadores distintos que já operaram caixa neste tenant,
 * para popular o filtro "Operador".
 */
export function useOperadoresCaixa() {
  const { tenantId } = useTenant();
  return useQuery<OperadorInfo[]>({
    queryKey: ["historico-caixa-operadores", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("caixa_sessoes")
        .select("usuario_id")
        .eq("tenant_id", tenantId!)
        .not("usuario_id", "is", null);
      const ids = Array.from(new Set((data ?? []).map((r: any) => r.usuario_id).filter(Boolean)));
      if (ids.length === 0) return [];
      const { data: membros } = await supabase
        .from("tenant_members")
        .select("user_id, nome")
        .eq("tenant_id", tenantId!)
        .in("user_id", ids);
      const nome = new Map<string, string>();
      (membros ?? []).forEach((m: any) => {
        if (m.user_id) nome.set(m.user_id, m.nome || "");
      });
      return ids.map((id) => {
        const n = nome.get(id) || "Usuário";
        return { id, nome: n, iniciais: iniciaisDe(n) };
      });
    },
  });
}
