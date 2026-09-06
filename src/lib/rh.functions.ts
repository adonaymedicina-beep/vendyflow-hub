import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { toDateISO } from "@/lib/format";

/**
 * Identifica funcionários com período aquisitivo de férias vencendo em <=60 dias
 * (e ainda sem gozo concluído) e enfileira uma mensagem de WhatsApp para cada
 * um que tenha telefone cadastrado. Retorna a lista dos afetados e a contagem
 * de mensagens enfileiradas.
 */
export const notificarFeriasVencendo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    // tenant do usuário
    const { data: membership, error: memberErr } = await supabase
      .from("tenant_members")
      .select("tenant_id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();
    if (memberErr) throw new Error("Falha ao carregar tenant");
    const tenantId = membership?.tenant_id;
    if (!tenantId) throw new Error("Tenant não encontrado");

    const hoje = new Date();
    const limite = new Date(hoje.getTime() + 60 * 86400000).toISOString().slice(0, 10);

    const { data: ferias, error: fErr } = await supabase
      .from("funcionario_ferias")
      .select(
        "id, funcionario_id, periodo_aquisitivo_fim, status, funcionarios:funcionario_id(id,nome,telefone,status)",
      )
      .eq("tenant_id", tenantId)
      .lte("periodo_aquisitivo_fim", limite)
      .neq("status", "concluido");
    if (fErr) throw new Error("Falha ao consultar férias");

    type Row = {
      id: string;
      funcionario_id: string;
      periodo_aquisitivo_fim: string;
      funcionarios: { id: string; nome: string; telefone: string | null; status: string } | null;
    };
    const rows = ((ferias ?? []) as unknown as Row[]).filter(
      (r) => r.funcionarios && r.funcionarios.status === "ativo",
    );

    const paraEnfileirar = rows
      .filter((r) => (r.funcionarios?.telefone ?? "").replace(/\D/g, "").length >= 10)
      .map((r) => {
        const digits = String(r.funcionarios!.telefone).replace(/\D/g, "");
        const telefone = digits.length <= 11 ? `55${digits}` : digits;
        const nome = r.funcionarios!.nome.split(" ")[0];
        return {
          tenant_id: tenantId,
          telefone,
          mensagem: `Olá ${nome}! Lembrete: seu período aquisitivo de férias vence em ${new Date(
            r.periodo_aquisitivo_fim,
          ).toLocaleDateString("pt-BR")}. Procure o RH para agendar.`,
          status: "pendente",
          prioridade: 2,
          agendado_para: new Date().toISOString(),
        };
      });

    let enfileiradas = 0;
    if (paraEnfileirar.length > 0) {
      const { error: qErr, count } = await supabase
        .from("fila_mensagens")
        .insert(paraEnfileirar, { count: "exact" });
      if (qErr) throw new Error("Falha ao enfileirar mensagens");
      enfileiradas = count ?? paraEnfileirar.length;
    }

    return {
      total_afetados: rows.length,
      total_enfileiradas: enfileiradas,
      sem_telefone: rows.length - paraEnfileirar.length,
      nomes: rows.map((r) => r.funcionarios!.nome),
    };
  });
