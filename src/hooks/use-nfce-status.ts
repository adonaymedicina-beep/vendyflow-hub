/**
 * VENDY360-DOC — Hook useNfceStatus / useFiscalAtivo
 * Arquivo: src/hooks/use-nfce-status.ts
 *
 * - useFiscalAtivo(): retorna se o módulo fiscal está ativo para o tenant atual.
 * - useNfceStatus(vendaId): busca a nota fiscal vinculada a uma venda e faz
 *   polling leve a cada 4s ENQUANTO o status for 'processando'. Para o polling
 *   automaticamente quando muda para autorizada/rejeitada/cancelada.
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export function useFiscalAtivo() {
  const { tenantId } = useTenant();
  const { data } = useQuery({
    queryKey: ["fiscal-ativo", tenantId],
    enabled: !!tenantId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("configuracoes_fiscais")
        .select("ativo")
        .eq("tenant_id", tenantId!)
        .maybeSingle();
      return !!data?.ativo;
    },
  });
  return !!data;
}

export type NotaFiscalStatus =
  | "processando"
  | "autorizada"
  | "rejeitada"
  | "cancelada"
  | null;

export interface NotaFiscalResumo {
  id: string;
  status: NotaFiscalStatus;
  numero: number | null;
  serie: number | null;
  chave_acesso: string | null;
  xml_url: string | null;
  danfe_url: string | null;
  motivo_rejeicao: string | null;
}

export function useNfceStatus(vendaId: string | null | undefined, enabled = true) {
  return useQuery<NotaFiscalResumo | null>({
    queryKey: ["nfce-status", vendaId],
    enabled: !!vendaId && enabled,
    refetchInterval: (query) => {
      const status = (query.state.data as NotaFiscalResumo | null)?.status;
      return status === "processando" || !status ? 4000 : false;
    },
    refetchIntervalInBackground: false,
    staleTime: 0,
    queryFn: async () => {
      const { data } = await supabase
        .from("notas_fiscais")
        .select("id, status, numero, serie, chave_acesso, xml_url, danfe_url, motivo_rejeicao")
        .eq("venda_id", vendaId!)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return (data as NotaFiscalResumo | null) ?? null;
    },
  });
}
