/**
 * VENDY360-DOC — Cupons de Desconto
 * Arquivo: src/routes/app/cupons.tsx
 *
 * CRUD de cupons (manuais e automáticos por gatilho: aniversário, primeira compra, VIP).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  IconTicket,
  IconPlus,
  IconPercentage,
  IconCurrencyDollar,
  IconCalendar,
  IconBrandWhatsapp,
  IconMail,
  IconDevices,
  IconUsers,
  IconCake,
  IconUserPlus,
  IconClockOff,
  IconStar,
  IconCalendarEvent,
  IconHandStop,
  IconRefresh,
  IconCheck,
} from "@tabler/icons-react";

export const Route = createFileRoute("/app/cupons")({
  validateSearch: (s: Record<string, unknown>) => ({
    segmento_id: typeof s.segmento_id === "string" ? s.segmento_id : undefined,
  }),
  component: CuponsPage,
});

type Cupom = {
  id: string;
  tenant_id: string;
  loja_id: string | null;
  nome: string;
  codigo: string;
  trigger_type: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_purchase: number | null;
  validity_days: number | null;
  validity_date: string | null;
  usage_limit: number | null;
  usage_count: number;
  channel: "whatsapp" | "email" | "both";
  message: string | null;
  status: "active" | "paused" | "expired";
  created_at: string;
};

const TRIGGERS = [
  { value: "birthday", label: "Aniversário", desc: "No mês do cliente", icon: IconCake },
  { value: "first_purchase", label: "Primeira compra", desc: "Após cadastro", icon: IconUserPlus },
  { value: "reactivation", label: "Reativação", desc: "Cliente inativo", icon: IconClockOff },
  { value: "vip", label: "Cliente VIP", desc: "Por meta de compras", icon: IconStar },
  { value: "fixed_date", label: "Data fixa", desc: "Black Friday, etc", icon: IconCalendarEvent },
  { value: "manual", label: "Manual", desc: "Gerar na hora", icon: IconHandStop },
] as const;

const STATUS_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  active: { label: "Ativo", bg: "#E1F5EE", text: "#085041" },
  paused: { label: "Pausado", bg: "#FAEEDA", text: "#633806" },
  expired: { label: "Expirado", bg: "#FCEBEB", text: "#791F1F" },
};

function genCode(prefix?: string) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const rand = (n: number) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `${(prefix || rand(4)).toUpperCase()}-${rand(4)}`;
}

const brl = (n: number) =>
  `R$ ${Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

type FormState = {
  nome: string;
  trigger_type: string;
  discount_type: "percentage" | "fixed";
  discount_value: string;
  min_purchase: string;
  validity_days: string;
  usage_limit: string;
  channel: "whatsapp" | "email" | "both";
  message: string;
  codigo: string;
};

const emptyForm = (): FormState => ({
  nome: "",
  trigger_type: "manual",
  discount_type: "percentage",
  discount_value: "",
  min_purchase: "",
  validity_days: "30",
  usage_limit: "1",
  channel: "whatsapp",
  message: "",
  codigo: genCode(),
});

const SEM_CUPONS: Cupom[] = [];

function CuponsPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | "active" | "auto" | "expired">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => ({ ...emptyForm(), codigo: "" }));

  const { data: cupons = SEM_CUPONS } = useQuery({
    queryKey: ["cupons", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cupons" as any)
        .select("*")
        .eq("tenant_id", tenantId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return ((data as unknown) || []) as Cupom[];
    },
  });

  const { data: stats } = useQuery({
    queryKey: ["cupons-stats", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      const { data: usos } = await supabase
        .from("cupom_usos" as any)
        .select("discount_amount, used_at")
        .eq("tenant_id", tenantId!)
        .gte("used_at", start.toISOString());
      const usedMonth = usos?.length || 0;
      const discount = (usos || []).reduce(
        (a: number, u: any) => a + Number(u.discount_amount || 0),
        0,
      );
      return { usedMonth, discount };
    },
  });

  const filtered = useMemo(() => {
    return cupons.filter((c) => {
      if (filter === "active") return c.status === "active";
      if (filter === "expired") return c.status === "expired";
      if (filter === "auto") return c.trigger_type !== "manual";
      return true;
    });
  }, [cupons, filter]);

  const totalCount = cupons.length;
  const activeCount = cupons.filter((c) => c.status === "active").length;

  useEffect(() => {
    if (!selectedId) {
      setForm(emptyForm());
      return;
    }
    const c = cupons.find((x) => x.id === selectedId);
    if (!c) return;
    setForm({
      nome: c.nome,
      trigger_type: c.trigger_type,
      discount_type: c.discount_type,
      discount_value: String(c.discount_value),
      min_purchase: c.min_purchase ? String(c.min_purchase) : "",
      validity_days: c.validity_days ? String(c.validity_days) : "30",
      usage_limit: c.usage_limit === null ? "0" : String(c.usage_limit),
      channel: c.channel,
      message: c.message || "",
      codigo: c.codigo,
    });
  }, [selectedId, cupons]);

  const isEditing = !!selectedId;

  const handleNew = () => {
    setSelectedId(null);
    setForm(emptyForm());
  };

  const handleRegenCode = async () => {
    let code = genCode(form.trigger_type === "birthday" ? "ANIV" : undefined);
    // ensure uniqueness
    const { data } = await supabase
      .from("cupons" as any)
      .select("id")
      .eq("tenant_id", tenantId!)
      .eq("codigo", code)
      .maybeSingle();
    if (data) code = genCode();
    setForm({ ...form, codigo: code });
  };

  const handleSave = async () => {
    if (!tenantId) return;
    if (!form.nome.trim()) return toast.error("Informe o nome do cupom");
    if (!form.trigger_type) return toast.error("Selecione um gatilho");
    if (!form.discount_value || Number(form.discount_value) <= 0)
      return toast.error("Informe o valor do desconto");

    const payload: any = {
      tenant_id: tenantId,
      nome: form.nome.trim(),
      codigo: form.codigo.toUpperCase(),
      trigger_type: form.trigger_type,
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      min_purchase: form.min_purchase ? Number(form.min_purchase) : 0,
      validity_days: form.validity_days ? Number(form.validity_days) : null,
      usage_limit: form.usage_limit === "0" ? null : Number(form.usage_limit),
      channel: form.channel,
      message: form.message || null,
    };

    const { error } = isEditing
      ? await supabase
          .from("cupons" as any)
          .update(payload)
          .eq("id", selectedId!)
      : await supabase.from("cupons" as any).insert(payload);

    if (error) return toast.error(error.message);
    toast.success("Cupom salvo com sucesso");
    qc.invalidateQueries({ queryKey: ["cupons", tenantId] });
    if (!isEditing) handleNew();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <h1>Cupons</h1>
          <p className="text-sm text-[#475467]">
            Gerencie cupons de desconto e disparos automáticos.
          </p>
        </div>
        <button
          onClick={handleNew}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1A56DB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1A44B4]"
        >
          <IconPlus size={16} /> Novo cupom
        </button>
      </div>
      <div className="flex flex-col bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
        {/* Stats */}
        <div className="grid grid-cols-4 border-b" style={{ borderColor: "rgba(0,0,0,0.06)" }}>
          {[
            { label: "Total de cupons", value: totalCount, color: "#1A56DB" },
            { label: "Ativos", value: activeCount, color: "#0F6E56" },
            { label: "Usados este mês", value: stats?.usedMonth ?? 0, color: "#0F172A" },
            {
              label: "Desconto concedido",
              value: brl((stats?.discount ?? 0) / 100),
              color: "#0F172A",
            },
          ].map((s, i) => (
            <div
              key={i}
              className={cn("px-5 py-3.5", i > 0 && "border-l")}
              style={{ borderColor: "rgba(0,0,0,0.06)" }}
            >
              <div className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
                {s.label}
              </div>
              <div className="text-[20px] font-semibold mt-1" style={{ color: s.color }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* Main */}
        <div className="grid grid-cols-[1fr_440px] flex-1 min-h-0">
          {/* LEFT */}
          <div
            className="flex flex-col min-h-0 border-r"
            style={{ borderColor: "rgba(0,0,0,0.06)" }}
          >
            <div
              className="px-5 py-3.5 flex items-center justify-between border-b"
              style={{ borderColor: "rgba(0,0,0,0.06)" }}
            >
              <h2 className="text-[14px] font-medium text-slate-900">Cupons cadastrados</h2>
              <div className="flex gap-1.5">
                {(
                  [
                    ["all", "Todos"],
                    ["active", "Ativos"],
                    ["auto", "Automáticos"],
                    ["expired", "Expirados"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => setFilter(k)}
                    className={cn(
                      "px-2.5 py-1 rounded-full text-[11px] font-medium border transition",
                      filter === k ? "" : "border-slate-200 text-slate-500 hover:bg-slate-50",
                    )}
                    style={
                      filter === k
                        ? { background: "#EEF3FF", color: "#1A44B4", borderColor: "#AFA9EC" }
                        : {}
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5">
              {filtered.length === 0 && (
                <div className="text-center text-slate-400 text-sm py-12">
                  Nenhum cupom encontrado. Clique em "Novo cupom" para começar.
                </div>
              )}
              {filtered.map((c) => {
                const selected = selectedId === c.id;
                const badge = STATUS_BADGES[c.status];
                const isAuto = c.trigger_type !== "manual";
                const pct = c.usage_limit
                  ? Math.min(100, Math.round((c.usage_count / c.usage_limit) * 100))
                  : 0;
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className="rounded-lg p-3.5 cursor-pointer transition bg-white"
                    style={{
                      border: selected ? "1.5px solid #1A56DB" : "0.5px solid rgba(0,0,0,0.1)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-slate-900 truncate">
                          {c.nome}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {c.codigo}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                          style={{ background: badge.bg, color: badge.text }}
                        >
                          {badge.label}
                        </span>
                        {isAuto && (
                          <span
                            className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                            style={{ background: "#EEF3FF", color: "#1A44B4" }}
                          >
                            Automático
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-2.5 text-[11px] text-slate-500 flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <IconPercentage size={13} />
                        {c.discount_type === "percentage"
                          ? `${c.discount_value}%`
                          : brl(c.discount_value)}
                      </span>
                      {!!c.min_purchase && Number(c.min_purchase) > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <IconCurrencyDollar size={13} /> mín. {brl(Number(c.min_purchase))}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <IconCalendar size={13} />
                        {c.validity_date
                          ? new Date(c.validity_date).toLocaleDateString("pt-BR")
                          : c.validity_days
                            ? `${c.validity_days} dias`
                            : "sem prazo"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {c.channel === "email" ? (
                          <IconMail size={13} />
                        ) : c.channel === "both" ? (
                          <IconDevices size={13} />
                        ) : (
                          <IconBrandWhatsapp size={13} />
                        )}
                        {c.channel === "both"
                          ? "WhatsApp + E-mail"
                          : c.channel === "email"
                            ? "E-mail"
                            : "WhatsApp"}
                      </span>
                      {c.status === "expired" && (
                        <span className="inline-flex items-center gap-1">
                          <IconUsers size={13} /> {c.usage_count} usos
                        </span>
                      )}
                    </div>

                    {c.status === "active" && c.usage_limit ? (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                          <span>
                            Usados: {c.usage_count} de {c.usage_limit} emitidos
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, background: "#1A56DB" }}
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT (form) */}
          <div className="flex flex-col min-h-0" style={{ background: "#FAFAFB" }}>
            <div
              className="px-5 py-3.5 bg-white border-b"
              style={{ borderColor: "rgba(0,0,0,0.06)" }}
            >
              <div className="text-[13px] font-medium text-slate-900">
                {isEditing ? "Editar cupom" : "Novo cupom"}
              </div>
              <div className="text-[11px] text-slate-500">
                Configure as regras e o disparo automático
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Nome */}
              <Field label="Nome interno do cupom">
                <input
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ex: Aniversário junho 2026"
                  className="w-full text-[13px] px-3 py-2 rounded-md border bg-white focus:outline-none focus:ring-1 focus:ring-[#1A56DB]/40"
                  style={{ borderColor: "rgba(0,0,0,0.1)" }}
                />
              </Field>

              {/* Gatilho */}
              <Field label="Gatilho de disparo" hint="Quando este cupom será gerado e enviado?">
                <div className="grid grid-cols-2 gap-2">
                  {TRIGGERS.map((t) => {
                    const active = form.trigger_type === t.value;
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setForm({ ...form, trigger_type: t.value })}
                        className="text-left rounded-md px-2.5 py-2 transition"
                        style={{
                          background: active ? "#EEF3FF" : "white",
                          border: active ? "0.5px solid #1A56DB" : "0.5px solid rgba(0,0,0,0.1)",
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <Icon size={14} style={{ color: active ? "#1A56DB" : "#64748b" }} />
                          <div
                            className="text-[12px] font-medium"
                            style={{ color: active ? "#1A44B4" : "#0F172A" }}
                          >
                            {t.label}
                          </div>
                        </div>
                        <div className="text-[10px] text-slate-500 ml-6">{t.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </Field>

              {/* Tipo de desconto */}
              <Field label="Tipo de desconto">
                <div className="flex gap-2">
                  {(
                    [
                      ["percentage", "Percentual (%)"],
                      ["fixed", "Valor fixo (R$)"],
                    ] as const
                  ).map(([k, label]) => {
                    const active = form.discount_type === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setForm({ ...form, discount_type: k })}
                        className="flex-1 text-[12px] font-medium rounded-md py-1.5 transition"
                        style={{
                          background: active ? "#EEF3FF" : "white",
                          color: active ? "#1A44B4" : "#475569",
                          border: active ? "0.5px solid #AFA9EC" : "0.5px solid rgba(0,0,0,0.1)",
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </Field>

              {/* Desconto + Compra mínima */}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Desconto">
                  <input
                    value={form.discount_value}
                    onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                    placeholder={form.discount_type === "percentage" ? "15%" : "R$ 50,00"}
                    className="w-full text-[13px] px-3 py-2 rounded-md border bg-white focus:outline-none focus:ring-1 focus:ring-[#1A56DB]/40"
                    style={{ borderColor: "rgba(0,0,0,0.1)" }}
                  />
                </Field>
                <Field label="Compra mínima">
                  <input
                    value={form.min_purchase}
                    onChange={(e) => setForm({ ...form, min_purchase: e.target.value })}
                    placeholder="R$ 0,00"
                    className="w-full text-[13px] px-3 py-2 rounded-md border bg-white focus:outline-none focus:ring-1 focus:ring-[#1A56DB]/40"
                    style={{ borderColor: "rgba(0,0,0,0.1)" }}
                  />
                </Field>
              </div>

              {/* Validade + Limite */}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Validade">
                  <select
                    value={form.validity_days}
                    onChange={(e) => setForm({ ...form, validity_days: e.target.value })}
                    className="w-full text-[13px] px-3 py-2 rounded-md border bg-white"
                    style={{ borderColor: "rgba(0,0,0,0.1)" }}
                  >
                    <option value="30">30 dias após emissão</option>
                    <option value="15">15 dias</option>
                    <option value="7">7 dias</option>
                  </select>
                </Field>
                <Field label="Limite por cliente">
                  <select
                    value={form.usage_limit}
                    onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
                    className="w-full text-[13px] px-3 py-2 rounded-md border bg-white"
                    style={{ borderColor: "rgba(0,0,0,0.1)" }}
                  >
                    <option value="1">1 uso</option>
                    <option value="2">2 usos</option>
                    <option value="0">Ilimitado</option>
                  </select>
                </Field>
              </div>

              {/* Canal */}
              <Field label="Canal de envio">
                <div className="flex gap-2">
                  {(
                    [
                      ["whatsapp", "WhatsApp", IconBrandWhatsapp],
                      ["email", "E-mail", IconMail],
                      ["both", "Ambos", IconDevices],
                    ] as const
                  ).map(([k, label, Icon]) => {
                    const active = form.channel === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setForm({ ...form, channel: k })}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md text-[12px] font-medium transition"
                        style={{
                          padding: "7px 12px",
                          background: active ? "#EEF3FF" : "white",
                          color: active ? "#1A44B4" : "#475569",
                          border: active ? "0.5px solid #AFA9EC" : "0.5px solid rgba(0,0,0,0.1)",
                        }}
                      >
                        <Icon size={14} /> {label}
                      </button>
                    );
                  })}
                </div>
              </Field>

              {/* Mensagem */}
              <Field label="Mensagem personalizada">
                <textarea
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  rows={3}
                  placeholder="Olá {nome}! Parabéns pelo seu aniversário! Use o cupom abaixo e ganhe {desconto} na sua próxima compra."
                  className="w-full text-[12px] px-3 py-2 rounded-md border bg-white resize-none focus:outline-none focus:ring-1 focus:ring-[#1A56DB]/40"
                  style={{ borderColor: "rgba(0,0,0,0.1)" }}
                />
              </Field>

              {/* Código */}
              <Field label="Código do cupom">
                <div
                  className="flex items-center justify-between rounded-md px-3.5 py-2.5 bg-white"
                  style={{ border: "0.5px solid rgba(0,0,0,0.1)" }}
                >
                  <div
                    className="font-mono text-[15px] font-medium tracking-wider"
                    style={{ color: "#1A56DB" }}
                  >
                    {form.codigo}
                  </div>
                  <button
                    type="button"
                    onClick={handleRegenCode}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 hover:text-slate-900"
                  >
                    <IconRefresh size={13} /> Gerar novo
                  </button>
                </div>
              </Field>
            </div>

            <div
              className="flex items-center justify-end gap-2 px-5 py-3 bg-white border-t"
              style={{ borderColor: "rgba(0,0,0,0.06)" }}
            >
              <button
                onClick={handleNew}
                className="text-[12px] font-medium px-3.5 py-2 rounded-md text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white px-4 py-2 rounded-md hover:opacity-90"
                style={{ background: "#1A56DB" }}
              >
                <IconCheck size={14} /> Salvar cupom
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-[12px] font-medium text-slate-700">{label}</div>
      {hint && <div className="text-[10.5px] text-slate-500 mb-1.5">{hint}</div>}
      {!hint && <div className="mb-1.5" />}
      {children}
    </div>
  );
}
