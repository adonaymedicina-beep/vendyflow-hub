/**
 * VENDY360-DOC — Edge Function — index
 * Arquivo: supabase/functions/check-tax-alerts/index.ts
 *
 * Edge Function Deno executada no Supabase para tarefas que exigem service_role ou ambiente isolado.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.43.2";
import { requireInternalSecret } from "../_shared/authz.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-internal-secret",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseKey);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const gate = requireInternalSecret(req, corsHeaders);
  if (gate) return gate;

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data: vencimentos, error: vError } = await supabase
      .from("impostos_vencimentos")
      .select(
        `
        *,
        tenants (
          id,
          store_name,
          whatsapp_phone
        ),
        impostos_config (
          alerta_dias
        )
      `,
      )
      .eq("status", "pendente");

    if (vError) throw vError;

    const notifications = [];

    for (const v of vencimentos) {
      if (!v.data_vencimento) continue;

      const dueDate = new Date(v.data_vencimento);
      dueDate.setHours(0, 0, 0, 0);

      const diffTime = dueDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      const alertDays = v.impostos_config?.alerta_dias || [7, 3];

      if (alertDays.includes(diffDays)) {
        const { data: members } = await supabase
          .from("tenant_members")
          .select("user_id, role, nome")
          .eq("tenant_id", v.tenant_id)
          .in("role", ["admin", "contador"]);

        if (members) {
          for (const recipient of members) {
            notifications.push({
              tenant_id: v.tenant_id,
              vencimento_id: v.id,
              nome_imposto: v.nome_imposto,
              data_vencimento: v.data_vencimento,
              valor: v.valor,
              dias_restantes: diffDays,
              user_id: recipient.user_id,
              role: recipient.role,
              whatsapp_phone: v.tenants?.whatsapp_phone,
            });
          }
        }
      }
    }

    if (notifications.length > 0) {
      const historyEntries = notifications.map((n) => ({
        tenant_id: n.tenant_id,
        vencimento_id: n.vencimento_id,
        tipo_alerta: "system_check",
        destinatario: `${n.role}:${n.user_id}`,
        dias_antes: n.dias_restantes,
      }));

      await supabase.from("alertas_impostos_historico").insert(historyEntries);
    }

    return new Response(JSON.stringify({ triggered: notifications.length }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
