/**
 * VENDY360-DOC — WhatsApp (envio de comprovante de venda)
 * Arquivo: src/lib/whatsapp.functions.ts
 *
 * Server function que envia a mensagem de comprovante via Z-API do tenant
 * quando configurada e ativa; caso contrário devolve um link `wa.me` para o
 * operador abrir a conversa manualmente no navegador.
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Normaliza telefone: apenas dígitos, prefixo 55 se BR sem DDI.
function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, "");
  if (digits.length < 10) return null;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

const inputSchema = z.object({
  venda_id: z.string().uuid(),
});

export const sendVendaWhatsapp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase } = context;

    // 1) Venda + cliente + tenant
    const { data: venda, error: vErr } = await supabase
      .from("vendas")
      .select("id, tenant_id, total, created_at, cliente_id")
      .eq("id", data.venda_id)
      .maybeSingle();

    if (vErr) throw new Error(vErr.message);
    if (!venda) throw new Error("Venda não encontrada");

    const { data: cliente } = await supabase
      .from("clientes")
      .select("nome, whatsapp")
      .eq("id", venda.cliente_id ?? "")
      .maybeSingle();

    const phone = normalizePhone(cliente?.whatsapp);
    if (!phone) {
      return { ok: false as const, reason: "no_phone" as const };
    }

    const { data: tenant } = await supabase
      .from("tenants")
      .select("store_name")
      .eq("id", venda.tenant_id)
      .maybeSingle();

    const nomeLoja = (tenant as any)?.store_name ?? "Nossa Loja";
    const totalStr = `R$ ${(Number(venda.total) / 100).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
    })}`;
    const dataStr = new Date(venda.created_at).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const shortId = String(venda.id).slice(0, 8).toUpperCase();

    const message =
      `Olá${cliente?.nome ? `, ${cliente.nome.split(" ")[0]}` : ""}! 👋\n` +
      `Obrigado pela sua compra na *${nomeLoja}*.\n\n` +
      `🧾 Venda: #${shortId}\n` +
      `📅 Data: ${dataStr}\n` +
      `💰 Total: *${totalStr}*\n\n` +
      `Agradecemos a preferência! 💙`;

    // 2) Tenta envio automatizado via Z-API do tenant
    const { data: zapi } = await supabase
      .from("configuracoes_zapi")
      .select("instance_id, token, client_token, is_active")
      .eq("tenant_id", venda.tenant_id)
      .eq("is_active", true)
      .maybeSingle();

    if (zapi?.instance_id && zapi?.token && zapi?.client_token) {
      try {
        const { sendTenantText } = await import("@/lib/zapi.server");
        await sendTenantText(
          {
            instanceId: zapi.instance_id,
            token: zapi.token,
            clientToken: zapi.client_token,
          },
          phone,
          message,
        );
        return { ok: true as const, mode: "sent" as const, phone };
      } catch (e: any) {
        console.error("[whatsapp] falha Z-API, caindo para link wa.me:", e?.message);
        // fallback para link
      }
    }

    // 3) Fallback: retorna link wa.me para o navegador abrir
    const waLink = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    return { ok: true as const, mode: "link" as const, phone, waLink };
  });
