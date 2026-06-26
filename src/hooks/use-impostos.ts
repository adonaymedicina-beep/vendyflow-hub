/**
 * VENDY360-DOC — Hook useImpostos
 * Arquivo: src/hooks/use-impostos.ts
 *
 * Cálculos e consultas de impostos por produto/regime.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { supabase } from "@/integrations/supabase/client";

export type ImpostoConfig = {
  id: string;
  nome: string;
  descricao: string | null;
  frequencia: 'mensal' | 'trimestral' | 'anual';
  vencimento_fixo: number | null;
  alerta_dias: number[];
};

export type ImpostoVencimento = {
  id: string;
  imposto_id: string | null;
  nome_imposto: string;
  data_vencimento: string;
  valor: number | null;
  competencia: string | null;
  status: 'pendente' | 'pago' | 'atrasado';
  pago_em: string | null;
  comprovante_url: string | null;
};

export const fetchImpostosConfig = async () => {
  const { data, error } = await supabase
    .from('impostos_config' as any)
    .select('*')
    .order('nome');
  
  if (error) throw error;
  return (data as any) as ImpostoConfig[];
};

export const fetchVencimentos = async (status?: string) => {
  let query = supabase
    .from('impostos_vencimentos' as any)
    .select('*')
    .order('data_vencimento');
  
  if (status) {
    query = (query as any).eq('status', status);
  }
  
  const { data, error } = await query;
  if (error) throw error;
  return (data as any) as ImpostoVencimento[];
};
