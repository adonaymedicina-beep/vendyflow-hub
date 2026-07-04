/**
 * VENDY360-DOC — Hook useLuConfig
 * Arquivo: src/hooks/useLuConfig.ts
 *
 * Carrega e salva a configuração da assistente Lu Bot (tabela lubot_config)
 * para o tenant atual, com loja_id NULL (config padrão do tenant).
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { toast } from "sonner";

export type Formalidade = "formal" | "equilibrada" | "descontraida";
export type NivelEmoji = "nenhum" | "moderado" | "bastante";
export type ProdutoNaoEncontrado = "nao_responder" | "similares" | "categoria" | "avisar";
export type CampoClienteNovo = "nome" | "aniversario" | "email" | "como_conheceu";

export interface LuConfig {
  id?: string;
  tenant_id?: string;
  loja_id?: string | null;

  ativa: boolean;
  nome_bot: string;
  instrucoes_extras: string | null;
  horario_inicio: string | null;
  horario_fim: string | null;
  mensagem_ausencia: string | null;

  formalidade: Formalidade;
  nivel_emoji: NivelEmoji;
  saudacao: string | null;

  analisar_historico: boolean;
  considerar_avaliacoes: boolean;
  construir_memoria: boolean;
  cadastrar_cliente_novo: boolean;
  campos_cliente_novo: CampoClienteNovo[];

  responde_precos: boolean;
  responde_estoque: boolean;
  responde_promocoes: boolean;
  responde_horario_endereco: boolean;
  responde_pagamento: boolean;

  ic_upsell: boolean;
  ic_crosssell: boolean;
  ic_novidades: boolean;
  ic_lancamentos: boolean;
  ic_mais_vendidos: boolean;
  ic_relacionados: boolean;
  ic_premium: boolean;
  ic_mais_baratos: boolean;

  produto_nao_encontrado: ProdutoNaoEncontrado;

  handoff_compra: boolean;
  handoff_reclamacao: boolean;
  handoff_pede_atendente: boolean;
  handoff_duvida_desconhecida: boolean;
  mensagem_transferencia: string | null;

  recuperacao_ativa: boolean;
  recuperacao_minutos: number;
  recuperacao_mensagem: string | null;
}

export const LU_CONFIG_DEFAULTS: LuConfig = {
  ativa: true,
  nome_bot: "Lu",
  instrucoes_extras: null,
  horario_inicio: null,
  horario_fim: null,
  mensagem_ausencia: null,
  formalidade: "equilibrada",
  nivel_emoji: "moderado",
  saudacao: null,

  analisar_historico: true,
  considerar_avaliacoes: true,
  construir_memoria: true,
  cadastrar_cliente_novo: true,
  campos_cliente_novo: ["nome", "aniversario"],

  responde_precos: true,
  responde_estoque: true,
  responde_promocoes: true,
  responde_horario_endereco: true,
  responde_pagamento: false,

  ic_upsell: true,
  ic_crosssell: true,
  ic_novidades: true,
  ic_lancamentos: true,
  ic_mais_vendidos: true,
  ic_relacionados: true,
  ic_premium: false,
  ic_mais_baratos: false,

  produto_nao_encontrado: "similares",

  handoff_compra: true,
  handoff_reclamacao: true,
  handoff_pede_atendente: true,
  handoff_duvida_desconhecida: true,
  mensagem_transferencia: null,

  recuperacao_ativa: true,
  recuperacao_minutos: 30,
  recuperacao_mensagem: null,
};

function normalize(row: any): LuConfig {
  if (!row) return { ...LU_CONFIG_DEFAULTS };
  const campos = Array.isArray(row.campos_cliente_novo)
    ? (row.campos_cliente_novo as CampoClienteNovo[])
    : LU_CONFIG_DEFAULTS.campos_cliente_novo;
  return {
    ...LU_CONFIG_DEFAULTS,
    ...row,
    campos_cliente_novo: campos,
  };
}

export function useLuConfig() {
  const { tenantId } = useTenant();

  return useQuery({
    queryKey: ["lubot_config", tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<LuConfig> => {
      const { data, error } = await supabase
        .from("lubot_config")
        .select("*")
        .eq("tenant_id", tenantId!)
        .is("loja_id", null)
        .maybeSingle();
      if (error) throw error;
      return normalize(data);
    },
  });
}

export function useSaveLuConfig() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (values: LuConfig) => {
      if (!tenantId) throw new Error("Tenant não encontrado");
      const payload: any = {
        ...values,
        tenant_id: tenantId,
        loja_id: null,
      };
      delete payload.id;

      // upsert manual: existe linha (tenant, loja_id null)?
      const { data: existente, error: selErr } = await supabase
        .from("lubot_config")
        .select("id")
        .eq("tenant_id", tenantId)
        .is("loja_id", null)
        .maybeSingle();
      if (selErr) throw selErr;

      if (existente?.id) {
        const { error } = await supabase
          .from("lubot_config")
          .update(payload)
          .eq("id", existente.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("lubot_config").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lubot_config", tenantId] });
      toast.success("Configuração salva");
    },
    onError: (err: any) => {
      toast.error(err?.message ?? "Erro ao salvar configuração");
    },
  });
}
