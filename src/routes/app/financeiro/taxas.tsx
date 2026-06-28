import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { IconCreditCard, IconPlus, IconChartPie, IconTrendingUp, IconCurrencyDollar, IconInbox } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/app/financeiro/taxas")({
  component: TaxasMaquininhas,
});

const BRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function corTaxa(t: number) {
  if (t <= 2) return "text-slate-700";
  if (t <= 4) return "text-amber-600";
  return "text-red-600";
}

function TaxasMaquininhas() {
  const { tenantId } = useTenant();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nome_maquininha: "",
    taxa_pix: "0",
    taxa_debito: "",
    taxa_credito_vista: "",
    taxa_credito_2_3: "",
    taxa_credito_4_6: "",
    taxa_credito_7_12: "",
  });

  const { data: taxasRaw, refetch } = useQuery({
    queryKey: ["financeiro_taxas_maquininhas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("financeiro_taxas_maquininhas")
        .select("*")
        .eq("tenant_id", tenantId!)
        .order("nome_maquininha")
        .order("parcelas");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: pagamentos } = useQuery({
    queryKey: ["pagamentos_venda_mes", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const hoje = new Date();
      const start = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString();
      const { data, error } = await supabase
        .from("pagamentos_venda")
        .select("forma_pagamento, valor")
        .eq("tenant_id", tenantId!)
        .gte("created_at", start);
      if (error) throw error;
      return data ?? [];
    },
  });

  const maquininhas = useMemo(() => {
    const map: Record<string, any> = {};
    for (const t of taxasRaw ?? []) {
      if (!map[t.nome_maquininha])
        map[t.nome_maquininha] = {
          nome: t.nome_maquininha,
          ativo: t.ativo,
          pix: null,
          debito: null,
          credito: [] as { label: string; taxa: number }[],
        };
      const m = map[t.nome_maquininha];
      if (t.metodo === "pix") m.pix = Number(t.taxa_porcentagem);
      else if (t.metodo === "debito") m.debito = Number(t.taxa_porcentagem);
      else if (t.metodo === "credito_vista")
        m.credito.unshift({ label: "À vista", taxa: Number(t.taxa_porcentagem) });
      else if (t.metodo === "credito_parcelado")
        m.credito.push({ label: `${t.parcelas}x`, taxa: Number(t.taxa_porcentagem) });
    }
    return Object.values(map) as Array<{
      nome: string;
      ativo: boolean;
      pix: number | null;
      debito: number | null;
      credito: { label: string; taxa: number }[];
    }>;
  }, [taxasRaw]);

  const mix = useMemo(() => {
    const total = (pagamentos ?? []).reduce((s, p) => s + p.valor, 0);
    const grupos: Record<string, number> = {};
    for (const p of pagamentos ?? []) {
      const k = p.forma_pagamento?.startsWith("credito")
        ? "Crédito"
        : p.forma_pagamento === "debito"
          ? "Débito"
          : p.forma_pagamento === "pix"
            ? "PIX"
            : "Dinheiro";
      grupos[k] = (grupos[k] ?? 0) + p.valor;
    }
    return Object.entries(grupos)
      .map(([label, valor]) => ({
        label,
        valor,
        pct: total > 0 ? Math.round((valor / total) * 100) : 0,
      }))
      .sort((a, b) => b.pct - a.pct);
  }, [pagamentos]);

  const ativas = maquininhas.filter((m) => m.ativo).length;

  const { taxaEfetiva, custoMes } = useMemo(() => {
    const totalVolCent = (pagamentos ?? []).reduce((s, p) => s + p.valor, 0);
    if (!totalVolCent) return { taxaEfetiva: 0, custoMes: 0 };
    const nomeRef = maquininhas[0]?.nome;
    let custoCent = 0;
    for (const p of pagamentos ?? []) {
      const taxa = taxasRaw?.find(
        (t) =>
          t.nome_maquininha === nomeRef &&
          ((p.forma_pagamento === "pix" && t.metodo === "pix") ||
            (p.forma_pagamento === "debito" && t.metodo === "debito") ||
            (p.forma_pagamento?.startsWith("credito") && t.metodo === "credito_vista")),
      );
      custoCent += (p.valor * Number(taxa?.taxa_porcentagem ?? 0)) / 100;
    }
    const efetiva = (custoCent / totalVolCent) * 100;
    return { taxaEfetiva: efetiva, custoMes: custoCent / 100 };
  }, [pagamentos, taxasRaw, maquininhas]);

  async function salvar() {
    if (!tenantId) return;
    if (!form.nome_maquininha.trim()) return toast.error("Informe o nome da maquininha");
    setSaving(true);
    const base = { tenant_id: tenantId, nome_maquininha: form.nome_maquininha.trim() };
    const inserts: any[] = [
      { ...base, metodo: "pix", parcelas: 1, taxa_porcentagem: parseFloat(form.taxa_pix || "0") },
    ];
    if (form.taxa_debito) inserts.push({ ...base, metodo: "debito", parcelas: 1, taxa_porcentagem: parseFloat(form.taxa_debito) });
    if (form.taxa_credito_vista) inserts.push({ ...base, metodo: "credito_vista", parcelas: 1, taxa_porcentagem: parseFloat(form.taxa_credito_vista) });
    if (form.taxa_credito_2_3) inserts.push({ ...base, metodo: "credito_parcelado", parcelas: 3, taxa_porcentagem: parseFloat(form.taxa_credito_2_3) });
    if (form.taxa_credito_4_6) inserts.push({ ...base, metodo: "credito_parcelado", parcelas: 6, taxa_porcentagem: parseFloat(form.taxa_credito_4_6) });
    if (form.taxa_credito_7_12) inserts.push({ ...base, metodo: "credito_parcelado", parcelas: 12, taxa_porcentagem: parseFloat(form.taxa_credito_7_12) });

    const { error } = await supabase.from("financeiro_taxas_maquininhas").insert(inserts);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Maquininha cadastrada!");
    setOpen(false);
    setForm({
      nome_maquininha: "",
      taxa_pix: "0",
      taxa_debito: "",
      taxa_credito_vista: "",
      taxa_credito_2_3: "",
      taxa_credito_4_6: "",
      taxa_credito_7_12: "",
    });
    refetch();
  }

  const mixCor: Record<string, string> = {
    PIX: "#1D9E75",
    Crédito: "#4F3EF5",
    Débito: "#378ADD",
    Dinheiro: "#888780",
  };
  const pixItem = mix.find((m) => m.label === "PIX");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#EEEDFE] flex items-center justify-center">
            <IconCreditCard className="text-[#4F3EF5]" size={20} />
          </div>
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">
              Taxas & maquininhas
            </h1>
            <p className="text-[13px] text-slate-500">
              Configure as taxas por adquirente para cálculo automático de margem
            </p>
          </div>
        </div>
        <Button
          onClick={() => setOpen(true)}
          className="bg-[#4F3EF5] hover:bg-[#3F32C4] text-white rounded-xl h-10 font-semibold text-[13px]"
        >
          <IconPlus className="mr-1.5" size={16} /> Nova maquininha
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <KpiCard
          icon={<IconCreditCard size={16} />}
          iconBg="#EEEDFE"
          iconColor="#4F3EF5"
          label="Maquininhas ativas"
          value={String(ativas)}
        />
        <KpiCard
          icon={<IconTrendingUp size={16} />}
          iconBg="#FEF3C7"
          iconColor="#B45309"
          label="Taxa efetiva média"
          value={`${taxaEfetiva.toFixed(1)}%`}
          valueColor="#B45309"
        />
        <KpiCard
          icon={<IconCurrencyDollar size={16} />}
          iconBg="#FEE2E2"
          iconColor="#DC2626"
          label="Custo de taxas no mês"
          value={BRL(custoMes)}
          valueColor="#DC2626"
        />
      </div>

      {/* 2 colunas */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1 space-y-3">
          {maquininhas.length === 0 ? (
            <div className="rounded-xl border border-slate-100 bg-white p-12 flex flex-col items-center text-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-[#EEEDFE] flex items-center justify-center">
                <IconInbox className="text-[#4F3EF5]" size={24} />
              </div>
              <p className="text-[13px] text-slate-600 max-w-sm">
                Nenhuma maquininha cadastrada. Adicione a sua primeira para calcular margens automaticamente.
              </p>
              <Button
                onClick={() => setOpen(true)}
                className="bg-[#4F3EF5] hover:bg-[#3F32C4] text-white rounded-xl h-9 text-[13px] font-semibold"
              >
                <IconPlus className="mr-1.5" size={16} /> Nova maquininha
              </Button>
            </div>
          ) : (
            maquininhas.map((m) => (
              <div key={m.nome} className="rounded-xl border border-slate-100 bg-white p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-[#EEEDFE] flex items-center justify-center">
                      <IconCreditCard className="text-[#4F3EF5]" size={16} />
                    </div>
                    <div>
                      <div className="text-[14px] font-semibold text-slate-900">{m.nome}</div>
                      <Badge
                        className={`mt-0.5 text-xs font-semibold border-0 ${
                          m.ativo ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {m.ativo ? "Ativa" : "Inativa"}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    className="h-8 text-[12px] text-slate-500 hover:bg-slate-50 font-semibold"
                  >
                    Editar
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Bloco titulo="PIX">
                    <LinhaTaxa
                      label="À vista"
                      taxa={m.pix ?? 0}
                      gratis={m.pix === 0}
                    />
                  </Bloco>
                  <Bloco titulo="Débito">
                    {m.debito != null ? (
                      <LinhaTaxa label="À vista" taxa={m.debito} />
                    ) : (
                      <Vazio />
                    )}
                  </Bloco>
                  <Bloco titulo="Crédito">
                    {m.credito.length === 0 ? (
                      <Vazio />
                    ) : (
                      m.credito.map((c) => (
                        <LinhaTaxa key={c.label} label={c.label} taxa={c.taxa} alerta={c.taxa > 4} />
                      ))
                    )}
                  </Bloco>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Mix de pagamentos */}
        <div className="w-full lg:w-72">
          <div className="rounded-xl border border-slate-100 bg-white p-4">
            <div className="flex items-center gap-2 mb-4">
              <IconChartPie className="text-[#4F3EF5]" size={16} />
              <h3 className="text-[13px] font-semibold text-slate-900">Mix de pagamentos</h3>
            </div>

            {mix.length === 0 ? (
              <p className="text-[12px] text-slate-400 py-4 text-center">
                Nenhuma venda este mês ainda.
              </p>
            ) : (
              <div className="space-y-3">
                {mix.map((m) => (
                  <div key={m.label}>
                    <div className="flex items-center justify-between text-[12px] mb-1">
                      <span className="font-semibold text-slate-700">{m.label}</span>
                      <span className="text-slate-500">{m.pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${m.pct}%`,
                          background: mixCor[m.label] ?? "#888780",
                        }}
                      />
                    </div>
                  </div>
                ))}

                {pixItem && pixItem.pct > 40 && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-emerald-700 bg-emerald-50 rounded-lg p-2">
                    {pixItem.pct}% PIX = R$ 0 de taxa nesse volume.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dialog Nova maquininha */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[16px]">Nova maquininha</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <Campo label="Nome da maquininha">
              <Input
                value={form.nome_maquininha}
                onChange={(e) => setForm({ ...form, nome_maquininha: e.target.value })}
                placeholder="Stone, Rede, PagSeguro…"
              />
            </Campo>

            <Secao titulo="PIX">
              <Campo label="Taxa %">
                <Input
                  type="number"
                  step="0.1"
                  value={form.taxa_pix}
                  onChange={(e) => setForm({ ...form, taxa_pix: e.target.value })}
                />
              </Campo>
            </Secao>

            <Secao titulo="Débito">
              <Campo label="Taxa %">
                <Input
                  type="number"
                  step="0.1"
                  value={form.taxa_debito}
                  onChange={(e) => setForm({ ...form, taxa_debito: e.target.value })}
                  placeholder="1.5"
                />
              </Campo>
            </Secao>

            <Secao titulo="Crédito">
              <div className="grid grid-cols-2 gap-3">
                <Campo label="À vista">
                  <Input
                    type="number"
                    step="0.1"
                    value={form.taxa_credito_vista}
                    onChange={(e) => setForm({ ...form, taxa_credito_vista: e.target.value })}
                    placeholder="2.5"
                  />
                </Campo>
                <Campo label="2x – 3x">
                  <Input
                    type="number"
                    step="0.1"
                    value={form.taxa_credito_2_3}
                    onChange={(e) => setForm({ ...form, taxa_credito_2_3: e.target.value })}
                  />
                </Campo>
                <Campo label="4x – 6x">
                  <Input
                    type="number"
                    step="0.1"
                    value={form.taxa_credito_4_6}
                    onChange={(e) => setForm({ ...form, taxa_credito_4_6: e.target.value })}
                  />
                </Campo>
                <Campo label="7x – 12x">
                  <Input
                    type="number"
                    step="0.1"
                    value={form.taxa_credito_7_12}
                    onChange={(e) => setForm({ ...form, taxa_credito_7_12: e.target.value })}
                  />
                </Campo>
              </div>
            </Secao>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setOpen(false)}
              className="font-semibold text-[13px]"
            >
              Cancelar
            </Button>
            <Button
              onClick={salvar}
              disabled={saving}
              className="bg-[#4F3EF5] hover:bg-[#3F32C4] text-white rounded-xl font-semibold text-[13px]"
            >
              {saving ? "Salvando…" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KpiCard({
  icon,
  iconBg,
  iconColor,
  label,
  value,
  valueColor,
}: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-4">
      <div className="flex items-center gap-2 mb-3">
        <div
          className="h-7 w-7 rounded-lg flex items-center justify-center"
          style={{ background: iconBg, color: iconColor }}
        >
          {icon}
        </div>
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
      </div>
      <div
        className="text-[24px] font-semibold tracking-tight leading-none"
        style={{ color: valueColor ?? "#0D1117" }}
      >
        {value}
      </div>
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
        {titulo}
      </div>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function LinhaTaxa({
  label,
  taxa,
  gratis,
  alerta,
}: {
  label: string;
  taxa: number;
  gratis?: boolean;
  alerta?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-[12px]">
      <span className="text-slate-600">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className={`font-semibold ${corTaxa(taxa)}`}>{taxa.toFixed(2)}%</span>
        {gratis && (
          <Badge className="bg-emerald-50 text-emerald-700 border-0 text-xs font-semibold">
            grátis
          </Badge>
        )}
        {alerta && (
          <Badge className="bg-red-50 text-red-600 border-0 text-xs font-semibold">
            alto
          </Badge>
        )}
      </div>
    </div>
  );
}

function Vazio() {
  return <div className="text-xs text-slate-400">—</div>;
}

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[12px] font-semibold text-slate-600">{label}</Label>
      {children}
    </div>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-100 p-3 space-y-2">
      <div className="text-xs font-semibold uppercase tracking-wider text-[#4F3EF5]">
        {titulo}
      </div>
      {children}
    </div>
  );
}
