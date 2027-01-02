/**
 * VENDY360-DOC — CRM — Histórico do cliente (listagem)
 * Arquivo: src/routes/app/crm.historico.tsx
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  IconHistory,
  IconSearch,
  IconChevronRight,
  IconCrown,
  IconHeartHandshake,
} from "@tabler/icons-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Input } from "@/components/ui/input";
import { FiltroValorCampos } from "@/components/ui/filtro-valor";
import { dentroDaFaixa, faixaAtiva, faixaDeValor } from "@/lib/filtro-valor";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/app/crm/historico")({
  component: HistoricoClientesPage,
});

const PRIMARY = "#1A56DB";

const brl = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

const initials = (nome: string) =>
  nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

function HistoricoClientesPage() {
  const { tenantId } = useTenant();
  const [q, setQ] = useState("");
  const [valorMin, setValorMin] = useState("");
  const [valorMax, setValorMax] = useState("");
  const navigate = useNavigate();

  const { data: clientes = [], isLoading } = useQuery({
    queryKey: ["crm-historico-clientes", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data: cs, error } = await supabase
        .from("clientes")
        .select("id, nome, whatsapp, documento, segmento")
        .eq("tenant_id", tenantId!)

        .order("nome", { ascending: true });
      if (error) throw error;

      const ids = (cs ?? []).map((c) => c.id);
      if (ids.length === 0) return [];

      const { data: vendas, error: ve } = await supabase
        .from("vendas")
        .select("cliente_id, total, created_at, status")
        .eq("tenant_id", tenantId!)
        .neq("status", "cancelada")
        .in("cliente_id", ids);
      if (ve) throw ve;

      const agg = new Map<string, { total: number; count: number; last: string | null }>();
      for (const v of vendas ?? []) {
        if (!v.cliente_id || v.status === "cancelada") continue;
        const cur = agg.get(v.cliente_id) ?? { total: 0, count: 0, last: null };
        cur.total += v.total || 0;
        cur.count += 1;
        if (!cur.last || +new Date(v.created_at) > +new Date(cur.last)) cur.last = v.created_at;
        agg.set(v.cliente_id, cur);
      }

      return (cs ?? []).map((c) => {
        const a = agg.get(c.id) ?? { total: 0, count: 0, last: null };
        return { ...c, total_gasto: a.total, num_compras: a.count, ultima: a.last };
      });
    },
  });

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const faixa = faixaDeValor(valorMin, valorMax);
    if (!term && !faixaAtiva(faixa)) return clientes;
    const onlyDigits = term.replace(/\D/g, "");
    return clientes.filter((c: any) => {
      if (!dentroDaFaixa(c.total_gasto, faixa)) return false;
      if (!term) return true;
      const nome = (c.nome || "").toLowerCase();
      const tel = (c.whatsapp || "").replace(/\D/g, "");
      const doc = (c.documento || "").replace(/\D/g, "");
      return (
        nome.includes(term) ||
        (onlyDigits && (tel.includes(onlyDigits) || doc.includes(onlyDigits)))
      );
    });
  }, [clientes, q, valorMin, valorMax]);

  const daysSince = (iso: string | null) => {
    if (!iso) return null;
    return Math.max(0, Math.floor((Date.now() - +new Date(iso)) / 86_400_000));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <p className="text-[12px] text-muted-foreground font-semibold">
          Clientes e relacionamento → Histórico do cliente
        </p>
        <div className="flex items-center gap-2 mt-2">
          <IconHistory size={22} style={{ color: PRIMARY }} />
          <h1 className="text-xl font-semibold text-foreground">Histórico do cliente</h1>
        </div>
      </div>

      {/* Busca */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <IconSearch
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nome, telefone ou CPF..."
            className="pl-9 text-[13px]"
          />
        </div>
        <span className="text-[12px] text-muted-foreground font-semibold">Total gasto</span>
        <FiltroValorCampos
          min={valorMin}
          max={valorMax}
          onMin={setValorMin}
          onMax={setValorMax}
          className="h-10 text-[13px]"
        />
      </div>

      {/* Tabela */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-[1fr_180px_180px_40px] gap-4 px-4 py-3 border-b border-border bg-muted/40">
          <span className="text-[12px] font-semibold text-muted-foreground">Cliente</span>
          <span className="text-[12px] font-semibold text-muted-foreground">Total gasto</span>
          <span className="text-[12px] font-semibold text-muted-foreground">Compras</span>
          <span />
        </div>

        {isLoading ? (
          <ul>
            {Array.from({ length: 6 }).map((_, i) => (
              <li
                key={i}
                className="grid grid-cols-[1fr_180px_180px_40px] gap-4 px-4 py-3 border-b border-border last:border-b-0 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-muted" />
                  <div className="space-y-1.5">
                    <div className="h-3 w-40 bg-muted rounded" />
                    <div className="h-2.5 w-24 bg-muted rounded" />
                  </div>
                </div>
                <div className="h-3 w-20 bg-muted rounded self-center" />
                <div className="h-3 w-24 bg-muted rounded self-center" />
                <div />
              </li>
            ))}
          </ul>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-[13px] text-muted-foreground">
            Nenhum cliente encontrado
          </div>
        ) : (
          <ul>
            {filtered.map((c: any) => {
              const isVip =
                c.segmento === "vip" ||
                c.segmento === "premium" ||
                (c.total_gasto ?? 0) >= 1_500_000;
              const isFiel = (c.num_compras ?? 0) >= 5;
              const last = daysSince(c.ultima);
              return (
                <li key={c.id}>
                  <button
                    onClick={() =>
                      navigate({
                        to: "/app/crm/cliente/$id",
                        params: { id: c.id },
                        search: { tipo: undefined, cliente_id: undefined },
                      })
                    }
                    className="w-full grid grid-cols-[1fr_180px_180px_40px] gap-4 px-4 py-3 border-b border-border last:border-b-0 text-left hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-semibold shrink-0"
                        style={{ background: "#EEF3FF", color: "#534AB7" }}
                      >
                        {initials(c.nome)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[13px] font-semibold text-foreground break-words sm:truncate">
                            {c.nome}
                          </span>
                          {isVip && (
                            <Badge
                              className="font-semibold text-[12px] border-none"
                              style={{ background: "#EEF3FF", color: "#534AB7" }}
                            >
                              <IconCrown size={12} className="mr-1" /> VIP
                            </Badge>
                          )}
                          {isFiel && !isVip && (
                            <Badge
                              className="font-semibold text-[12px] border-none"
                              style={{ background: "#EAF3DE", color: "#3B6D11" }}
                            >
                              <IconHeartHandshake size={12} className="mr-1" /> Fiel
                            </Badge>
                          )}
                        </div>
                        <p className="text-[12px] text-muted-foreground break-words sm:truncate">
                          {c.whatsapp || "Sem telefone"}
                        </p>
                      </div>
                    </div>
                    <div className="self-center text-[13px] font-semibold text-foreground">
                      {brl(c.total_gasto ?? 0)}
                    </div>
                    <div className="self-center">
                      <p className="text-[13px] font-semibold text-foreground">
                        {c.num_compras ?? 0}
                      </p>
                      {last !== null && (
                        <p className="text-[12px] text-muted-foreground">última há {last}d</p>
                      )}
                    </div>
                    <div className="self-center justify-self-end text-muted-foreground">
                      <IconChevronRight size={16} />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Link helper invisível p/ pré-cache de tipos */}
      <Link to="/app/crm" search={{ tipo: undefined, cliente_id: undefined }} className="hidden" />
    </div>
  );
}
