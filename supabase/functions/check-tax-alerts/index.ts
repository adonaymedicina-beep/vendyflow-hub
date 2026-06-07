import { createClient } from "@supabase/supabase-js";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseKey);

Deno.serve(async (req) => {
  try {
    const today = new Date();
    
    // 1. Get all pending tax due dates
    const { data: vencimentos, error: vError } = await supabase
      .from("impostos_vencimentos")
      .select(`
        *,
        tenants (
          id,
          store_name,
          whatsapp_phone,
          tenant_members (
            user_id,
            role,
            nome
          )
        ),
        impostos_config (
          alerta_dias
        )
      `)
      .eq("status", "pendente");

    if (vError) throw vError;

    const notifications = [];

    for (const v of vencimentos) {
      const dueDate = new Date(v.data_vencimento);
      const diffTime = dueDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      const alertDays = v.impostos_config?.alerta_dias || [7, 3];

      if (alertDays.includes(diffDays)) {
        // Prepare notification for Admin and Accountant
        const members = v.tenants.tenant_members || [];
        const recipients = members.filter((m: any) => m.role === 'admin' || m.role === 'contador');

        for (const recipient of recipients) {
          notifications.push({
            tenant_id: v.tenant_id,
            vencimento_id: v.id,
            nome_imposto: v.nome_imposto,
            data_vencimento: v.data_vencimento,
            valor: v.valor,
            dias_restantes: diffDays,
            user_id: recipient.user_id,
            role: recipient.role,
            whatsapp_phone: v.tenants.whatsapp_phone
          });
        }
      }
    }

    // In a real scenario, here we would call Z-API or Email service
    // For now, we log the alerts in the history table
    if (notifications.length > 0) {
      const historyEntries = notifications.map(n => ({
        tenant_id: n.tenant_id,
        vencimento_id: n.vencimento_id,
        tipo_alerta: 'system_check',
        destinatario: `${n.role}:${n.user_id}`,
        dias_antes: n.dias_restantes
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
