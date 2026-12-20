/**
 * Dinheiro — Painel (igual à prancha "Dinheiro").
 * Receita/despesas/resultado/margem do mês, fluxo dos próximos 14 dias,
 * próximos pagamentos, crediário em atraso, fiscal e margem por forma de pagamento.
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { PageHeader, StatStrip, V2Card } from "@/components/layout/v2";
import { startOfMonth, endOfMonth, subMonths, addDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toDateISO } from "@/lib/format";

export const Route = createFileRoute("/app/financeiro/")({
  component: FinanceiroDashboard,
});

const brl = (c: number) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const soma = (l: any[] | null | undefined, k = "valor") =>
  (l ?? []).reduce((a, x) => a + (x[k] || 0), 0);

const FORMAS: [string, string][] = [
  ["pix", "PIX"],
  ["debito", "Débito"],
  ["credito", "Crédito à vista"],
  ["credito_parcelado", "Crédito parcelado"],
];

function FinanceiroDashboard() {
  const { tenantId } = useTenant();
  const navigate = useNavigate();
  const now = new Date();
  const mes = format(now, "yyyy-MM");
  const mesNome = format(now, "MMMM", { locale: ptBR });
  const ini = startOfMonth(now).toISOString();
  const fim = endOfMonth(now).toISOString();
  const iniAnt = startOfMonth(subMonths(now, 1)).toISOString();
  const fimAnt = endOfMonth(subMonths(now, 1)).toISOString();
  const iniD = toDateISO(startOfMonth(now));
  const fimD = toDateISO(endOfMonth(now));
  const hojeD = toDateISO(now);
  const em14 = toDateISO(addDays(now, 14));

  const { data: m } = useQuery({
    queryKey: ["din-mes", tenantId, mes],
    enabled: !!tenantId,
    queryFn: async () => {
      const vend = (a: string, b: string) =>
        supabase
          .from("vendas")
          .select("total")
          .eq("tenant_id", tenantId!)
          .eq("status", "finalizada")
          .gte("created_at", a)
          .lte("created_at", b);
      const [v, vAnt, d, taxas] = await Promise.all([
        vend(ini, fim),
        vend(iniAnt, fimAnt),
        supabase
          .from("lancamentos_financeiros")
          .select("valor")
          .eq("tenant_id", tenantId!)
          .eq("tipo", "despesa")
          .gte("data_vencimento", iniD)
          .lte("data_vencimento", fimD),
        supabase
          .from("pagamentos_venda")
          .select("forma_pagamento, valor, parcelas, taxa_valor")
          .eq("tenant_id", tenantId!)
          .gte("created_at", ini),
      ]);
      return {
        receita: soma(v.data, "total"),
        anterior: soma(vAnt.data, "total"),
        despesas: soma(d.data),
        pagamentos: taxas.data ?? [],
      };
    },
  });

  const { data: fluxo } = useQuery({
    queryKey: ["din-fluxo14", tenantId, hojeD],
    enabled: !!tenantId,
    queryFn: async () => {
      const [par, lan, cus] = await Promise.all([
        supabase
          .from("crediario_parcelas")
          .select("valor, data_vencimento")
          .eq("tenant_id", tenantId!)
          .eq("status", "pendente")
          .gte("data_vencimento", hojeD)
          .lte("data_vencimento", em14),
        supabase
          .from("lancamentos_financeiros")
          .select("descricao, valor, data_vencimento")
          .eq("tenant_id", tenantId!)
          .eq("tipo", "despesa")
          .neq("status", "pago")
          .gte("data_vencimento", hojeD)
          .lte("data_vencimento", em14),
        (supabase as any)
          .from("custos")
          .select("nome, valor, dia_vencimento, pago_em, tipo, ativo")
          .eq("tenant_id", tenantId!)
          .eq("tipo", "fixo")
          .eq("ativo", true)
          .not("dia_vencimento", "is", null)
          .is("pago_em", null),
      ]);
      const dias = Array.from({ length: 14 }, (_, i) => ({
        d: toDateISO(addDays(now, i)),
        entra: 0,
        sai: 0,
      }));
      const idx = (d: string) => dias.findIndex((x) => x.d === d);
      (par.data ?? []).forEach((p: any) => {
        const i = idx(p.data_vencimento);
        if (i >= 0) dias[i].entra += p.valor || 0;
      });
      const proximos: { nome: string; dia: string; valor: number }[] = [];
      (lan.data ?? []).forEach((l: any) => {
        const i = idx(l.data_vencimento);
        if (i >= 0) dias[i].sai += l.valor || 0;
        proximos.push({ nome: l.descricao ?? "Despesa", dia: l.data_vencimento, valor: l.valor });
      });
      (cus.data ?? []).forEach((c: any) => {
        const dia = Math.min(Number(c.dia_vencimento), 28);
        let dt = new Date(now.getFullYear(), now.getMonth(), dia);
        if (toDateISO(dt) < hojeD) dt = new Date(now.getFullYear(), now.getMonth() + 1, dia);
        const d = toDateISO(dt);
        const i = idx(d);
        if (i >= 0) {
          dias[i].sai += c.valor || 0;
          proximos.push({ nome: c.nome, dia: d, valor: c.valor });
        }
      });
      proximos.sort((a, b) => a.dia.localeCompare(b.dia));
      return { dias, proximos };
    },
  });

  const { data: atraso } = useQuery({
    queryKey: ["din-atraso", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("crediario_parcelas")
        .select("valor, cliente_id, data_vencimento")
        .eq("tenant_id", tenantId!)
        .eq("status", "vencido");
      const l = data ?? [];
      const menor = l.map((p: any) => p.data_vencimento).sort()[0];
      return {
        total: soma(l),
        clientes: new Set(l.map((p: any) => p.cliente_id)).size,
        dias: menor
          ? Math.floor((Date.now() - new Date(menor + "T12:00:00").getTime()) / 86400000)
          : 0,
      };
    },
  });

  const { data: fiscal } = useQuery({
    queryKey: ["din-fiscal", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const [v, n, imp] = await Promise.all([
        supabase
          .from("vendas")
          .select("id")
          .eq("tenant_id", tenantId!)
          .eq("status", "finalizada")
          .limit(500),
        supabase
          .from("notas_fiscais")
          .select("venda_id")
          .eq("tenant_id", tenantId!)
          .in("status", ["autorizada", "processando"]),
        supabase
          .from("impostos_vencimentos")
          .select("data_vencimento")
          .eq("tenant_id", tenantId!)
          .is("pago_em", null)
          .order("data_vencimento")
          .limit(1),
      ]);
      const com = new Set((n.data ?? []).map((x: any) => x.venda_id).filter(Boolean));
      return {
        pendentes: (v.data ?? []).filter((x: any) => !com.has(x.id)).length,
        venc: imp.data?.[0]?.data_vencimento as string | undefined,
      };
    },
  });

  const receita = m?.receita ?? 0;
  const despesas = m?.despesas ?? 0;
  const resultado = receita - despesas;
  const margem = receita > 0 ? ((resultado / receita) * 100).toFixed(1).replace(".", ",") : "0";
  const varia =
    m && m.anterior > 0
      ? `${m.receita >= m.anterior ? "+" : ""}${Math.round(((m.receita - m.anterior) / m.anterior) * 100)}% vs mês passado`
      : "sem mês anterior para comparar";

  const dias = fluxo?.dias ?? [];
  const entra = dias.reduce((a, x) => a + x.entra, 0);
  const sai = dias.reduce((a, x) => a + x.sai, 0);
  const max = Math.max(1, ...dias.flatMap((x) => [x.entra, x.sai]));

  const margemForma = (chave: string) => {
    const l = (m?.pagamentos ?? []).filter((p: any) => {
      const f = String(p.forma_pagamento ?? "").toLowerCase();
      const par = (p.parcelas ?? 1) > 1;
      if (chave === "credito_parcelado") return f.includes("credito") && par;
      if (chave === "credito") return f.includes("credito") && !par;
      return f.includes(chave);
    });
    const v = soma(l);
    if (!v) return null;
    return (((v - soma(l, "taxa_valor")) / v) * 100).toFixed(1).replace(".", ",") + "%";
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dinheiro"
        sub={`Quanto entra, quanto sai e o que sobra em ${mesNome}.`}
        actions={
          <>
            <Button
              variant="outline"
              className="h-10 rounded-lg"
              onClick={() => navigate({ to: "/app/financeiro/custos" })}
            >
              Lançar despesa
            </Button>
            <Button
              className="h-10 rounded-lg"
              onClick={() => navigate({ to: "/app/financeiro/recebimentos" })}
            >
              Receber pagamento
            </Button>
          </>
        }
      />

      <StatStrip
        items={[
          ["Receita do mês", brl(receita), varia],
          ["Despesas", brl(despesas), "inclui custos fixos"],
          ["Resultado", brl(resultado), "caixa do mês"],
          ["Margem", `${margem}%`, "depois das taxas"],
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <V2Card
            title="Fluxo de caixa dos próximos 14 dias"
            right={
              <span className="text-[13px] text-[#667085]">
                {brl(entra)} entram · {brl(sai)} saem
              </span>
            }
          >
            <div className="flex h-40 items-end gap-1.5">
              {dias.map((x) => (
                <div key={x.d} className="flex flex-1 items-end justify-center gap-0.5">
                  <div
                    className="w-1/2 rounded-t bg-[#1A56DB]"
                    style={{ height: `${Math.max(2, (x.entra / max) * 100)}%` }}
                  />
                  <div
                    className="w-1/2 rounded-t bg-[#FDA29B]"
                    style={{ height: `${Math.max(2, (x.sai / max) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[12px] text-[#667085]">
              <span>Hoje</span>
              <span>Dia 7</span>
              <span>Dia 14</span>
            </div>
            <div className="mt-3 flex gap-4 text-[12px] text-[#475467]">
              <span className="flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-sm bg-[#1A56DB]" /> Entradas
              </span>
              <span className="flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-sm bg-[#FDA29B]" /> Saídas
              </span>
            </div>
          </V2Card>

          <V2Card
            title="Próximos pagamentos"
            right={
              <Link to="/app/financeiro/custos" className="text-[13px] text-[#1A56DB]">
                ver todos
              </Link>
            }
          >
            {(fluxo?.proximos ?? []).length === 0 ? (
              <p className="py-3 text-sm text-[#667085]">
                Nenhum pagamento nos próximos 14 dias. Cadastre o dia de vencimento nos custos
                fixos.
              </p>
            ) : (
              (fluxo?.proximos ?? []).slice(0, 6).map((p, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between border-b border-[#EAECF0] py-2.5 text-sm last:border-0"
                >
                  <span className="font-medium text-[#101828]">{p.nome}</span>
                  <span className="text-[#667085]">dia {Number(p.dia.slice(8, 10))}</span>
                  <span className="font-semibold text-[#101828]">{brl(p.valor)}</span>
                </div>
              ))
            )}
          </V2Card>
        </div>

        <div className="space-y-4">
          <V2Card title="Crediário em atraso">
            <div className="text-2xl font-semibold text-[#B42318]">{brl(atraso?.total ?? 0)}</div>
            <p className="mb-3 text-[13px] text-[#667085]">
              {atraso?.clientes
                ? `${atraso.clientes} clientes · a mais antiga com ${atraso.dias} dias`
                : "Nenhuma parcela em atraso."}
            </p>
            <Button
              variant="outline"
              className="h-9 rounded-lg"
              onClick={() => navigate({ to: "/app/financeiro/crediario" })}
            >
              Cobrar pelo WhatsApp
            </Button>
          </V2Card>

          <V2Card title="Fiscal">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#475467]">Notas pendentes de emissão</span>
              <b>{fiscal?.pendentes ?? 0}</b>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-[#475467]">Próximo vencimento de imposto</span>
              <b>{fiscal?.venc ? `dia ${Number(fiscal.venc.slice(8, 10))}` : "—"}</b>
            </div>
            <Button
              variant="outline"
              className="mt-3 h-9 rounded-lg"
              onClick={() => navigate({ to: "/app/fiscal/notas" })}
            >
              Abrir notas fiscais
            </Button>
          </V2Card>

          <V2Card title="Margem por forma de pagamento">
            {FORMAS.map(([k, nome]) => (
              <div key={k} className="flex items-center justify-between py-1.5 text-sm">
                <span className="text-[#475467]">{nome}</span>
                <b>{margemForma(k) ?? "—"}</b>
              </div>
            ))}
            <p className="mt-2 text-[12px] text-[#667085]">Depois das taxas da maquininha.</p>
          </V2Card>
        </div>
      </div>
    </div>
  );
}
