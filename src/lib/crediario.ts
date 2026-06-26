/**
 * VENDY360-DOC — Crediário
 * Arquivo: src/lib/crediario.ts
 *
 * Cálculos de parcelas e juros do crediário interno.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { supabase } from "@/integrations/supabase/client";

export const generateBoleto = async (parcelaId: string) => {
  // Simulação de chamada para API do Asaas/Gateway
  const { data, error } = await supabase
    .from('crediario_parcelas')
    .update({ 
      status: 'enviado',
      link_boleto: `https://cobranca.exemplo.com/boleto/${parcelaId}`,
      link_pix: `https://cobranca.exemplo.com/pix/${parcelaId}`
    })
    .eq('id', parcelaId)
    .select();
  
  if (error) throw error;
  return data;
};

export const sendWhatsAppBoleto = async (parcelaId: string) => {
  // Simulação de integração com Lu-Bot / WhatsApp
  console.log(`Enviando WhatsApp para parcela ${parcelaId}`);
  return { success: true };
};
