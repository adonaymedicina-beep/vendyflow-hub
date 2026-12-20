/**
 * Configurações — Descontos
 * Limite de desconto por função + pedidos de desconto (aprovar/recusar em um toque).
 */

import { PageHeader, V2Card } from "@/components/layout/v2";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ROLES } from "@/lib/roles";

export const Route = createFileRoute("/app/configuracoes/descontos")({ component: DescontosPage });

const FUNCAO: Record<string, string> = {
  admin: "Dona",
  gerente: "Gerente",
  vendedor: "Vendedora",
  caixa: "Caixa",
};
const ORDEM = ["vendedor", "caixa", "gerente", "admin"] as const;
const ACIMA: Record<string, string> = {
  vendedor: "Pede à gerente",
  caixa: "Pede à gerente",
  gerente: "Pede à dona",
  admin: "—",
};

function DescontosPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [limites, setLimites] = useState<Record<string, number>>({});

  const { data: salvos } = useQuery({
    queryKey: ["role-discount-limits", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("role_discount_limits")
        .select("role, desconto_max_percentual")
        .eq("tenant_id", tenantId!);
      const m: Record<string, number> = {};
      ROLES.forEach((r) => (m[r] = r === "admin" ? 100 : 0));
      (data ?? []).forEach((d: any) => (m[d.role] = Number(d.desconto_max_percentual)));
      return m;
    },
  });
  useEffect(() => {
    if (salvos) setLimites(salvos);
  }, [salvos]);

  const salvar = useMutation({
    mutationFn: async () => {
      const rows = ROLES.map((role) => ({
        tenant_id: tenantId!,
        role,
        desconto_max_percentual: Math.min(100, Math.max(0, Number(limites[role] ?? 0))),
        exige_aprovacao: role !== "admin",
      }));
      const { error } = await supabase
        .from("role_discount_limits")
        .upsert(rows, { onConflict: "tenant_id,role" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Limites salvos.");
      qc.invalidateQueries({ queryKey: ["role-discount-limits"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const { data: pedidos = [] } = useQuery({
    queryKey: ["pedidos-desconto", tenantId],
    enabled: !!tenantId,
    refetchInterval: 15000,
    queryFn: async () => {
      const { data } = await supabase
        .from("pedidos_desconto" as any)
        .select("id, solicitante_nome, percentual, descricao, valor_venda, created_at, expira_em")
        .eq("tenant_id", tenantId!)
        .eq("status", "pendente")
        .gt("expira_em", new Date().toISOString())
        .order("created_at", { ascending: false });
      return (data ?? []) as any[];
    },
  });

  const decidir = useMutation({
    mutationFn: async ({ id, aprovar }: { id: string; aprovar: boolean }) => {
      const { error } = await supabase.rpc("decidir_desconto" as any, {
        _id: id,
        _aprovar: aprovar,
      });
      if (error) throw error;
      return aprovar;
    },
    onSuccess: (aprovar) => {
      toast.success(aprovar ? "Desconto aprovado." : "Pedido recusado.");
      qc.invalidateQueries({ queryKey: ["pedidos-desconto"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Descontos"
        sub="Cada pessoa dá até um limite. Acima disso, pede aprovação em um toque."
        actions={
          <Button
            onClick={() => salvar.mutate()}
            disabled={salvar.isPending}
            className="h-10 rounded-lg bg-[#1A56DB] font-semibold hover:bg-[#1A44B4]"
          >
            Salvar
          </Button>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
        <V2Card title="Quanto cada função pode dar" right="Por venda">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[#667085]">
                <th className="pb-2 font-normal">Função</th>
                <th className="pb-2 font-normal">Limite</th>
                <th className="pb-2 font-normal">Acima disso</th>
              </tr>
            </thead>
            <tbody>
              {ORDEM.map((role) => (
                <tr key={role} className="border-t border-[#EAECF0]">
                  <td className="py-2.5 font-medium text-[#101828]">{FUNCAO[role]}</td>
                  <td className="py-2.5">
                    {role === "admin" ? (
                      <span className="text-[#475467]">Sem limite</span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`Limite de ${FUNCAO[role]}`}
                          value={limites[role] ?? 0}
                          onChange={(e) =>
                            setLimites((l) => ({ ...l, [role]: Number(e.target.value) }))
                          }
                          className="h-9 w-16 rounded-lg border border-[#D0D5DD] px-2 text-sm"
                        />
                        <span className="text-[#475467]">%</span>
                      </span>
                    )}
                  </td>
                  <td className="py-2.5">
                    {ACIMA[role] !== "—" ? (
                      <span className="rounded-full bg-[#FFF4ED] px-2.5 py-0.5 text-xs font-semibold text-[#B93815]">
                        {ACIMA[role]}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </V2Card>

        <V2Card title="Pedido de desconto">
          {pedidos.length === 0 ? (
            <p className="py-4 text-sm text-[#667085]">
              Nenhum pedido esperando. Quando alguém passar do limite no caixa, ele aparece aqui.
            </p>
          ) : (
            <div className="space-y-3">
              {pedidos.map((p: any) => (
                <div key={p.id} className="rounded-lg border border-[#E4E7EC] p-3">
                  <div className="text-sm font-semibold text-[#101828]">
                    {p.solicitante_nome ?? "Alguém"} pede{" "}
                    {Number(p.percentual).toLocaleString("pt-BR")}% na venda
                  </div>
                  <div className="mt-0.5 text-xs text-[#667085]">
                    {p.descricao ? `${p.descricao} · ` : ""}
                    {(p.valor_venda / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      disabled={decidir.isPending}
                      onClick={() => decidir.mutate({ id: p.id, aprovar: true })}
                      className="h-9 rounded-lg bg-[#1A56DB] font-semibold hover:bg-[#1A44B4]"
                    >
                      Aprovar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={decidir.isPending}
                      onClick={() => decidir.mutate({ id: p.id, aprovar: false })}
                      className="h-9 rounded-lg font-semibold"
                    >
                      Recusar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </V2Card>
      </div>
    </div>
  );
}
