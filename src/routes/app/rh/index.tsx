/**
 * Equipe — visão geral (escala da semana, ponto de hoje, metas e pendências do RH).
 */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { notificarFeriasVencendo } from "@/lib/rh.functions";
import { toDateISO } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { PageHeader, V2Card, Pill, GridTable } from "@/components/layout/v2";

export const Route = createFileRoute("/app/rh/")({ component: EquipeVisao });

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const brl = (c: number) =>
  ((c ?? 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const hhmm = (t?: string | null) => (t ? String(t).slice(0, 5) : "—");

function EquipeVisao() {
  const navigate = useNavigate();
  const { tenantId } = useTenant();
  const hoje = new Date();
  const hojeISO = toDateISO(hoje);

  // segunda a domingo da semana corrente
  const ini = new Date(hoje);
  ini.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7));
  const dias = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ini);
    d.setDate(ini.getDate() + i);
    return d;
  });
  const fimISO = toDateISO(dias[6]);
  const iniISO = toDateISO(dias[0]);

  const funcs = useQuery({
    queryKey: ["equipe-funcs", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("funcionarios")
        .select("id, nome, cargo, status, escala_tipo, escala_folgas")
        .eq("tenant_id", tenantId!)
        .eq("status", "ativo")
        .order("nome");
      return (data ?? []) as any[];
    },
  });

  const escala = useQuery({
    queryKey: ["equipe-escala", tenantId, iniISO],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("escala_dias")
        .select("funcionario_id, data, tipo")
        .eq("tenant_id", tenantId!)
        .gte("data", iniISO)
        .lte("data", fimISO);
      return (data ?? []) as any[];
    },
  });

  const ponto = useQuery({
    queryKey: ["equipe-ponto", tenantId, hojeISO],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("registros_ponto")
        .select("funcionario_id, entrada1, saida1, saida2, tipo, minutos_deficit")
        .eq("tenant_id", tenantId!)
        .eq("data", hojeISO);
      return (data ?? []) as any[];
    },
  });

  const rank = useQuery({
    queryKey: ["equipe-ranking", tenantId, hojeISO.slice(0, 7)],
    enabled: !!tenantId,
    queryFn: async () => {
      const de = toDateISO(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
      const { data } = await supabase.rpc("ranking_vendedoras", {
        _tenant: tenantId!,
        _de: de,
        _ate: hojeISO,
      });
      return ((data ?? []) as any[]).slice(0, 5);
    },
  });

  const pend = useQuery({
    queryKey: ["equipe-pendencias", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const em30 = toDateISO(new Date(Date.now() + 30 * 86400000));
      const [ferias, folha, acessos] = await Promise.all([
        supabase
          .from("funcionario_ferias")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId!)
          .neq("status", "concluido")
          .lte("periodo_aquisitivo_fim", em30),
        supabase
          .from("folhas_pagamento")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId!)
          .eq("mes", hoje.getMonth() + 1)
          .eq("ano", hoje.getFullYear()),
        supabase
          .from("tenant_members")
          .select("user_id", { count: "exact", head: true })
          .eq("tenant_id", tenantId!),
      ]);
      return {
        ferias: ferias.count ?? 0,
        folhaFeita: (folha.count ?? 0) > 0,
        acessos: acessos.count ?? 0,
      };
    },
  });

  const notificarFn = useServerFn(notificarFeriasVencendo);
  const notificar = useMutation({
    mutationFn: () => notificarFn(),
    onSuccess: (r) => {
      if (r.total_afetados === 0) toast.success("Nenhum colaborador com férias vencendo.");
      else if (r.total_enfileiradas === 0)
        toast.warning(`${r.total_afetados} com férias vencendo, mas sem telefone cadastrado.`);
      else toast.success(`${r.total_enfileiradas} mensagem(ns) enfileirada(s) via WhatsApp.`);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao notificar"),
  });

  const lista = funcs.data ?? [];
  const cel = (fid: string, d: Date) => {
    const c = (escala.data ?? []).find((x) => x.funcionario_id === fid && x.data === toDateISO(d));
    if (c?.tipo === "ferias") return { t: "Férias", on: false };
    if (c?.tipo === "folga") return { t: "Folga", on: false };
    if (c?.tipo === "trabalho") return { t: "Trabalha", on: true };
    return { t: "—", on: false };
  };

  const statusPonto = (fid: string) => {
    const r = (ponto.data ?? []).find((x) => x.funcionario_id === fid);
    if (!r) return { e: "—", s: "—", pill: <Pill tone="gray">Sem registro</Pill> };
    const saiu = r.saida2 || r.saida1;
    return {
      e: hhmm(r.entrada1),
      s: hhmm(saiu),
      pill: saiu ? (
        <Pill tone="gray">Saiu</Pill>
      ) : (r.minutos_deficit ?? 0) > 0 ? (
        <Pill tone="amber">Atraso {r.minutos_deficit} min</Pill>
      ) : (
        <Pill tone="green">Trabalhando</Pill>
      ),
    };
  };

  const p = pend.data;
  return (
    <div className="space-y-5">
      <PageHeader
        title="Equipe"
        sub="Escala, ponto e desempenho de quem trabalha na loja."
        actions={
          <Button
            onClick={() => navigate({ to: "/app/rh/funcionarios" })}
            className="bg-[#1A56DB] hover:bg-[#1A44B4]"
          >
            Novo funcionário
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <V2Card
            title="Escala da semana"
            right={
              <span className="text-xs text-[#667085]">
                {dias[0].toLocaleDateString("pt-BR", { day: "numeric", month: "short" })} a{" "}
                {dias[6].toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}
              </span>
            }
          >
            {lista.length === 0 ? (
              <p className="py-3 text-sm text-[#667085]">
                Nenhum funcionário ativo ainda.{" "}
                <Link to="/app/rh/funcionarios" className="font-medium text-[#1A56DB]">
                  Cadastrar
                </Link>
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-xs">
                  <thead>
                    <tr className="text-[#667085]">
                      <th className="w-20" />
                      {dias.map((d) => (
                        <th key={d.toISOString()} className="pb-2 text-center font-medium">
                          {DIAS[d.getDay()]} {d.getDate()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {lista.map((f) => (
                      <tr key={f.id}>
                        <td className="py-1 pr-2 text-sm font-semibold text-[#101828]">
                          {String(f.nome).split(" ")[0]}
                        </td>
                        {dias.map((d) => {
                          const c = cel(f.id, d);
                          return (
                            <td key={d.toISOString()} className="p-0.5 text-center">
                              <div
                                className={`rounded-md py-1.5 ${c.on ? "bg-[#EEF3FF] font-medium text-[#1A44B4]" : "bg-[#F2F4F7] text-[#667085]"}`}
                              >
                                {c.t}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-3 flex items-center justify-between text-xs text-[#667085]">
              <span>Gerada automaticamente em 5×2.</span>
              <span className="flex gap-4">
                <Link to="/app/rh/funcionarios" className="text-sm font-medium text-[#1A56DB]">
                  Ver funcionários
                </Link>
                <Link to="/app/rh/escala" className="text-sm font-medium text-[#1A56DB]">
                  Abrir escala
                </Link>
              </span>
            </div>
          </V2Card>

          <V2Card
            title="Ponto de hoje"
            right={<span className="text-xs text-[#667085]">Terminal por CPF</span>}
          >
            <GridTable
              cols={[
                ["Funcionário", "1fr"],
                ["Entrada", "90px"],
                ["Saída", "90px"],
                ["Situação", "140px"],
              ]}
              empty="Nenhum funcionário ativo."
              rows={lista.map((f) => {
                const s = statusPonto(f.id);
                return {
                  key: f.id,
                  cells: [String(f.nome).split(" ")[0], s.e, s.s, s.pill],
                };
              })}
            />
          </V2Card>
        </div>

        <div className="space-y-4">
          <V2Card
            title="Metas e ranking do mês"
            right={
              <Link to="/app/metas" className="text-sm font-medium text-[#1A56DB]">
                Ver metas
              </Link>
            }
          >
            {(rank.data ?? []).length === 0 ? (
              <p className="py-2 text-sm text-[#667085]">Ainda sem vendas no mês.</p>
            ) : (
              (rank.data ?? []).map((r: any) => {
                const pct = Math.min(100, Math.round(Number(r.pct_meta ?? 0)));
                return (
                  <div key={r.vendedor_id} className="mb-3 last:mb-0">
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold text-[#101828]">
                        {String(r.nome).split(" ")[0]}
                      </span>
                      <span className="text-[#475467]">
                        {brl(Number(r.faturamento))}
                        {r.meta_centavos ? ` de ${brl(Number(r.meta_centavos))}` : ""}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#EAECF0]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, background: pct >= 100 ? "#12B76A" : "#1A56DB" }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </V2Card>

          <V2Card title="Pendências do RH">
            <div className="text-sm">
              <div className="flex justify-between border-b border-[#EAECF0] py-2.5">
                <span className="text-[#475467]">Férias a vencer</span>
                <span className="font-semibold text-[#101828]">{p?.ferias ?? "—"}</span>
              </div>
              <div className="flex justify-between border-b border-[#EAECF0] py-2.5">
                <span className="text-[#475467]">
                  Folha de {hoje.toLocaleDateString("pt-BR", { month: "long" })}
                </span>
                <span className="font-semibold text-[#101828]">
                  {p ? (p.folhaFeita ? "gerada" : "a fechar") : "—"}
                </span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-[#475467]">Acessos ao sistema</span>
                <span className="font-semibold text-[#101828]">{p?.acessos ?? "—"} ativos</span>
              </div>
            </div>
            {(p?.ferias ?? 0) > 0 && (
              <Button
                variant="outline"
                className="mt-2 w-full"
                disabled={notificar.isPending}
                onClick={() => notificar.mutate()}
              >
                Avisar férias vencendo no WhatsApp
              </Button>
            )}
          </V2Card>
        </div>
      </div>
    </div>
  );
}
