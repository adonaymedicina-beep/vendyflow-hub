/**
 * Lu no WhatsApp — quem a Lu atendeu hoje (prancha "LuWhats").
 * A personalização (identidade, voz, FAQ, horários) fica em /app/lubot/configurar.
 */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useLuConfig, useSaveLuConfig, LU_CONFIG_DEFAULTS } from "@/hooks/useLuConfig";
import { Button } from "@/components/ui/button";
import { PageHeader, V2Card, GridTable, Pill } from "@/components/layout/v2";

export const Route = createFileRoute("/app/lubot/")({ component: LuWhatsPage });

const hora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "—";

function LuWhatsPage() {
  const { tenantId } = useTenant();
  const { data: cfg } = useLuConfig();
  const salvar = useSaveLuConfig();
  const [sel, setSel] = useState<string | null>(null);
  const inicio = new Date();
  inicio.setHours(0, 0, 0, 0);

  const conversas = useQuery({
    queryKey: ["lu-conversas-hoje", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lubot_conversas")
        .select(
          "id, nome_contato, telefone, resumo, status, ia_pausada, ultima_mensagem_em, clientes(nome)",
        )
        .eq("tenant_id", tenantId!)
        .gte("ultima_mensagem_em", inicio.toISOString())
        .order("ultima_mensagem_em", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const atual = sel ?? conversas.data?.[0]?.id ?? null;
  const msgs = useQuery({
    queryKey: ["lu-conversa-msgs", atual],
    enabled: !!atual,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lubot_mensagens")
        .select("id, role, content, created_at")
        .eq("conversa_id", atual!)
        .in("role", ["user", "assistant"])
        .order("created_at", { ascending: true })
        .limit(60);
      if (error) throw error;
      return data ?? [];
    },
  });

  const lista = conversas.data ?? [];
  const resolvidas = lista.filter((c) => c.status !== "escalado").length;
  const ativa = cfg?.ativa ?? false;

  const alternar = () => {
    const base = cfg ?? LU_CONFIG_DEFAULTS;
    salvar.mutate(
      { ...base, ativa: !ativa },
      { onSuccess: () => toast.success(ativa ? "Lu pausada" : "Lu ativada") },
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lu no WhatsApp"
        sub="Atende as clientes quando a equipe está ocupada ou a loja está fechada."
        actions={
          <>
            <Button
              variant="outline"
              className="h-10 rounded-lg"
              onClick={alternar}
              disabled={salvar.isPending}
            >
              {ativa ? "Pausar a Lu" : "Ativar a Lu"}
            </Button>
            <Link
              to="/app/lubot/configurar"
              className="inline-flex h-10 items-center rounded-lg bg-[#1A56DB] px-4 text-sm font-semibold text-white hover:bg-[#1A44B4]"
            >
              Configurar
            </Link>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <V2Card
          title="Quem a Lu atendeu hoje"
          right={
            <span className="text-[13px] text-[#667085]">
              {lista.length} conversas · {resolvidas} resolvidas
            </span>
          }
        >
          <GridTable
            cols={[
              ["Cliente", "1.1fr"],
              ["Assunto", "1.4fr"],
              ["Resolveu?", "1fr"],
              ["Hora", "0.6fr"],
            ]}
            empty="Nenhuma conversa hoje. Quando uma cliente falar com a Lu no WhatsApp, aparece aqui."
            onRow={(k) => setSel(k)}
            rows={lista.map((c) => ({
              key: c.id,
              cells: [
                c.clientes?.nome ?? c.nome_contato ?? "Sem cadastro",
                <span key="a" className="text-[#475467]">
                  {c.resumo ?? "—"}
                </span>,
                c.status === "escalado" || c.ia_pausada ? (
                  <Pill key="s" tone="amber">
                    Passou p/ equipe
                  </Pill>
                ) : (
                  <Pill key="s" tone="green">
                    Sim
                  </Pill>
                ),
                hora(c.ultima_mensagem_em),
              ],
            }))}
          />
        </V2Card>

        <V2Card title="Conversa">
          {!atual ? (
            <p className="py-4 text-sm text-[#667085]">Selecione uma conversa para ler.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {(msgs.data ?? []).map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                    m.role === "user"
                      ? "self-start bg-[#F2F4F7] text-[#101828]"
                      : "self-end bg-[#EEF3FF] text-[#1A44B4]"
                  }`}
                >
                  {m.content}
                </div>
              ))}
              {msgs.data?.length === 0 && (
                <p className="py-4 text-sm text-[#667085]">Sem mensagens nesta conversa.</p>
              )}
            </div>
          )}
        </V2Card>
      </div>
    </div>
  );
}
