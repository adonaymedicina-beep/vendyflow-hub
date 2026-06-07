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
