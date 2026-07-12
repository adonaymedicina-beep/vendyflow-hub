/**
 * VENDY360-DOC — WhatsApp (cobrança de parcela do crediário)
 * Arquivo: src/lib/crediario-whatsapp.functions.ts
 *
 * Envia a mensagem de cobrança de uma parcela via Z-API do tenant.
 * Só marca `crediario_parcelas.status = 'enviado'` APÓS confirmação
 * de envio pela Z-API. Falhas propagam para o cliente com o motivo real.
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, "");
  if (digits.length < 10) return null;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

const inputSchema = z.object({
  parcela_id: z.string().uuid(),
});

export const sendCrediarioCobrancaWhatsapp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase } = context;

    // 1) Parcela + cliente + tenant
    const { data: parcela, error: pErr } = await supabase
      .from("crediario_parcelas")
      .select(
        "id, tenant_id, cliente_id, numero_parcela, valor, data_vencimento, link_boleto, status",
      )
      .eq("id", data.parcela_id)
      .maybeSingle();

    if (pErr) throw new Error(pErr.message);
    if (!parcela) throw new Error("Parcela não encontrada");
    if (parcela.status === "pago" || parcela.status === "cancelado") {
      throw new Error("Parcela já foi " + parcela.status + " — não é possível cobrar");
    }

    const { data: cliente } = await supabase
      .from("clientes")
      .select("nome, whatsapp")
      .eq("id", parcela.cliente_id ?? "")
      .maybeSingle();

    const phone = normalizePhone((cliente as any)?.whatsapp);
    if (!phone) {
      throw new Error("Cliente sem WhatsApp cadastrado");
    }

    const { data: tenant } = await supabase
      .from("tenants")
      .select("store_name")
      .eq("id", parcela.tenant_id ?? "")
      .maybeSingle();

    const nomeLoja = (tenant as any)?.store_name ?? "Nossa Loja";
    const valorStr = `R$ ${(Number(parcela.valor) / 100).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
    })}`;
    const vencStr = parcela.data_vencimento
      ? new Date(parcela.data_vencimento).toLocaleDateString("pt-BR")
      : "—";
    const primeiroNome = (cliente as any)?.nome ? String((cliente as any).nome).split(" ")[0] : "";

    const message =
      `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! 👋\n` +
      `Passando um lembrete da *${nomeLoja}*.\n\n` +
      `🧾 Parcela ${parcela.numero_parcela}\n` +
      `📅 Vencimento: ${vencStr}\n` +
      `💰 Valor: *${valorStr}*\n` +
      ((parcela as any).link_boleto ? `\n🔗 Boleto: ${(parcela as any).link_boleto}\n` : "") +
      `\nQualquer dúvida é só responder por aqui. Obrigado! 💙`;

    // 2) Z-API do tenant — obrigatória para envio automático
    const { data: zapi } = await supabase
      .from("configuracoes_zapi")
      .select("instance_id, token, client_token, is_active")
      .eq("tenant_id", parcela.tenant_id ?? "")
      .eq("is_active", true)
      .maybeSingle();

    if (!zapi?.instance_id || !zapi?.token || !zapi?.client_token) {
      throw new Error("WhatsApp (Z-API) não configurado ou inativo para este tenant");
    }

    // 3) Envia — se falhar, NÃO atualiza status
    const { sendTenantText } = await import("@/lib/zapi.server");
    try {
      await sendTenantText(
        {
          instanceId: zapi.instance_id,
          token: zapi.token,
          clientToken: zapi.client_token,
        },
        phone,
        message,
      );
    } catch (e: any) {
      throw new Error("Falha ao enviar via WhatsApp: " + (e?.message ?? "erro desconhecido"));
    }

    // 4) Só agora marca como enviado
    const { error: updErr } = await supabase
      .from("crediario_parcelas")
      .update({ status: "enviado" })
      .eq("id", parcela.id);

    if (updErr) {
      // Envio ocorreu, mas persistência falhou — reporta para o usuário decidir
      throw new Error("Mensagem enviada, mas falhou ao atualizar status: " + updErr.message);
    }

    return { ok: true as const, phone };
  });
