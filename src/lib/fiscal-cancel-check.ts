import { supabase } from "@/integrations/supabase/client";

/**
 * Verifica se há nota fiscal autorizada vinculada à venda antes do cancelamento.
 *
 * - Sem nota / módulo fiscal desativado: prossegue normalmente.
 * - Nota autorizada com < 24h: cancela a NFC-e via Edge Function `cancelar-nfce`.
 * - Nota autorizada com >= 24h: bloqueia (exigência legal) e orienta usar Trocas/Devolução.
 *
 * Lança erro com mensagem clara em caso de bloqueio ou falha de cancelamento fiscal.
 */
export async function ensureFiscalCancelacaoPermitida(vendaId: string): Promise<void> {
  const { data: nota, error } = await supabase
    .from("notas_fiscais")
    .select("id, status, data_emissao, chave_acesso")
    .eq("venda_id", vendaId)
    .eq("status", "autorizada")
    .maybeSingle();

  if (error) throw new Error(`Falha ao verificar nota fiscal: ${error.message}`);
  if (!nota) return; // sem nota autorizada → segue fluxo normal

  const emissao = nota.data_emissao ? new Date(nota.data_emissao).getTime() : 0;
  const horas = emissao ? (Date.now() - emissao) / 36e5 : Infinity;

  if (horas >= 24) {
    throw new Error(
      "Esta venda possui NFC-e autorizada há mais de 24h e não pode ser cancelada diretamente. " +
        "Use o fluxo de Trocas/Devolução em /app/trocas para emitir uma nota de devolução (exigência legal da SEFAZ).",
    );
  }

  // < 24h → cancelar via SEFAZ antes de prosseguir
  const { data, error: fnError } = await supabase.functions.invoke("cancelar-nfce", {
    body: { nota_fiscal_id: nota.id, justificativa: "Cancelamento da venda no PDV" },
  });

  if (fnError) {
    throw new Error(`Não foi possível cancelar a NFC-e na SEFAZ: ${fnError.message}`);
  }
  if (data && typeof data === "object" && "error" in data && data.error) {
    throw new Error(`SEFAZ rejeitou o cancelamento da NFC-e: ${String((data as any).error)}`);
  }
}
