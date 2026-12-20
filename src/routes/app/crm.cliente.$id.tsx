/**
 * VENDY360-DOC — CRM — Perfil completo do cliente
 * Arquivo: src/routes/app/crm.cliente.$id.tsx
 *
 * Página completa do cliente: header, KPIs, dados cadastrais, timeline e NPS/CSAT.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  IconArrowLeft,
  IconBrandWhatsapp,
  IconEdit,
  IconShoppingBag,
  IconArrowsExchange,
  IconCash,
  IconMessage,
  IconX,
  IconStarFilled,
  IconCake,
  IconCrown,
  IconHeartHandshake,
  IconMapPin,
  IconCalendar,
  IconId,
  IconTag,
  IconCoins,
  IconReceipt,
  IconWallet,
  IconCircleCheck,
} from "@tabler/icons-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/app/crm/cliente/$id")({
  component: ClienteProfilePage,
});

const PRIMARY = "#1A56DB";

const brl = (cents: number | null | undefined) =>
  `R$ ${((cents ?? 0) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
const brlNum = (n: number | null | undefined) =>
  `R$ ${(n ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

const initials = (nome: string) =>
  nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

const maskCpf = (cpf?: string | null) => {
  if (!cpf) return "—";
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11) return cpf;
  return `${d.slice(0, 3)}.***.${d.slice(6, 9)}-**`;
};

const fmtDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("pt-BR")} às ${d.getHours().toString().padStart(2, "0")}h${d.getMinutes().toString().padStart(2, "0")}`;
};

const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "—");

const calcAge = (birth?: string | null) => {
  if (!birth) return null;
  const b = new Date(birth);
  const t = new Date();
  let age = t.getFullYear() - b.getFullYear();
  const m = t.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < b.getDate())) age--;
  return age;
};

const daysToBirthday = (birth?: string | null) => {
  if (!birth) return null;
  const b = new Date(birth);
  const t = new Date();
  const next = new Date(t.getFullYear(), b.getMonth(), b.getDate());
  if (next < t) next.setFullYear(t.getFullYear() + 1);
  return Math.ceil((next.getTime() - t.getTime()) / 86_400_000);
};

type TimelineEvent = {
  id: string;
  type: "compra" | "troca" | "pagamento" | "mensagem" | "cancelamento";
  title: string;
  detail?: string;
  date: string;
  value?: string;
};

const TYPE_STYLE: Record<
  TimelineEvent["type"],
  { bg: string; color: string; Icon: any; label: string }
> = {
  compra: { bg: "#EEF3FF", color: "#534AB7", Icon: IconShoppingBag, label: "Compras" },
  troca: { bg: "#FAEEDA", color: "#854F0B", Icon: IconArrowsExchange, label: "Trocas" },
  pagamento: { bg: "#EAF3DE", color: "#3B6D11", Icon: IconCash, label: "Pagamentos" },
  mensagem: { bg: "#E6F1FB", color: "#185FA5", Icon: IconMessage, label: "Mensagens" },
  cancelamento: { bg: "#FCEBEB", color: "#A32D2D", Icon: IconX, label: "Cancelamentos" },
};

function ClienteProfilePage() {
  const { id } = Route.useParams();
  const { tenantId } = useTenant();
  const [filter, setFilter] = useState<"tudo" | TimelineEvent["type"]>("tudo");
  const [limit, setLimit] = useState(10);

  // Cliente
  const { data: cliente, isLoading } = useQuery({
    queryKey: ["cliente-profile", id, tenantId],
    enabled: !!tenantId && !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("*")
        .eq("tenant_id", tenantId!)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Vendas
  const { data: vendas = [] } = useQuery({
    queryKey: ["cliente-vendas", id, tenantId],
    enabled: !!tenantId && !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vendas")
        .select("id, total, status, created_at, vendedor_id")
        .eq("tenant_id", tenantId!)
        .eq("cliente_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  // Trocas
  const { data: trocas = [] } = useQuery({
    queryKey: ["cliente-trocas", id, tenantId],
    enabled: !!tenantId && !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trocas")
        .select("id, tipo, motivo, status, venda_id, created_at")
        .eq("tenant_id", tenantId!)
        .eq("cliente_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  // Parcelas pagas
  const { data: parcelas = [] } = useQuery({
    queryKey: ["cliente-parcelas", id, tenantId],
    enabled: !!tenantId && !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("crediario_parcelas")
        .select("id, valor, numero_parcela, status, data_pagamento, venda_id")
        .eq("tenant_id", tenantId!)
        .eq("cliente_id", id)
        .not("data_pagamento", "is", null)
        .order("data_pagamento", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  // Segmentos
  const { data: segmentos = [] } = useQuery({
    queryKey: ["cliente-segmentos", id, tenantId],
    enabled: !!tenantId && !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cliente_segmento")
        .select("segmentos(nome)")
        .eq("cliente_id", id);
      if (error) return [];
      return (data ?? []).map((r: any) => r.segmentos?.nome).filter(Boolean) as string[];
    },
  });

  // NPS
  const { data: nps = [] } = useQuery({
    queryKey: ["cliente-nps", id, tenantId],
    enabled: !!tenantId && !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nps_respostas")
        .select("nota, comentario, created_at")
        .eq("tenant_id", tenantId!)
        .eq("cliente_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  // CSAT
  const { data: csat = [] } = useQuery({
    queryKey: ["cliente-csat", id, tenantId],
    enabled: !!tenantId && !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("csat_respostas")
        .select("nota, comentario, created_at")
        .eq("tenant_id", tenantId!)
        .eq("cliente_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  // KPIs
  const totalGasto = useMemo(
    () =>
      vendas
        .filter((v: any) => v.status !== "cancelada")
        .reduce((s: number, v: any) => s + (v.total || 0), 0),
    [vendas],
  );
  const numCompras = useMemo(
    () => vendas.filter((v: any) => v.status !== "cancelada").length,
    [vendas],
  );
  const ticketMedio = numCompras ? totalGasto / numCompras : 0;

  // Timeline
  const events: TimelineEvent[] = useMemo(() => {
    const list: TimelineEvent[] = [];
    for (const v of vendas) {
      const cancelada = v.status === "cancelada";
      list.push({
        id: `v-${v.id}`,
        type: cancelada ? "cancelamento" : "compra",
        title: cancelada ? "Venda cancelada" : `Venda #${v.id.slice(0, 6)}`,
        detail: cancelada ? `Venda #${v.id.slice(0, 6)}` : "Venda finalizada",
        date: v.created_at,
        value: brl(v.total),
      });
    }
    for (const t of trocas) {
      list.push({
        id: `t-${t.id}`,
        type: "troca",
        title: `${t.tipo === "devolucao" ? "Devolução" : "Troca"}${t.venda_id ? ` — Venda #${t.venda_id.slice(0, 6)}` : ""}`,
        detail: t.motivo,
        date: t.created_at,
      });
    }
    for (const p of parcelas) {
      list.push({
        id: `p-${p.id}`,
        type: "pagamento",
        title: `Parcela ${p.numero_parcela} paga`,
        detail: p.venda_id ? `Venda #${p.venda_id.slice(0, 6)}` : undefined,
        date: p.data_pagamento as string,
        value: brlNum(Number(p.valor)),
      });
    }
    return list.sort((a, b) => +new Date(b.date) - +new Date(a.date));
  }, [vendas, trocas, parcelas]);

  const filtered = filter === "tudo" ? events : events.filter((e) => e.type === filter);
  const visible = filtered.slice(0, limit);

  // Badges dinâmicos
  const badges: { label: string; tone: "vip" | "loyal" | "bday" }[] = [];
  if (
    (cliente as any)?.segmento === "vip" ||
    (cliente as any)?.segmento === "premium" ||
    totalGasto >= 1_500_000
  ) {
    badges.push({ label: "VIP", tone: "vip" });
  }
  if (numCompras >= 5) badges.push({ label: "Cliente fiel", tone: "loyal" });
  const bdayIn = daysToBirthday(cliente?.data_nascimento as any);
  if (bdayIn !== null && bdayIn <= 15) {
    badges.push({
      label:
        bdayIn === 0
          ? "Aniversário hoje"
          : `Aniversário em ${bdayIn} ${bdayIn === 1 ? "dia" : "dias"}`,
      tone: "bday",
    });
  }

  const lastNps = nps[0];
  const npsClass = lastNps
    ? lastNps.nota >= 9
      ? "Promotor"
      : lastNps.nota >= 7
        ? "Neutro"
        : "Detrator"
    : null;
  const avgCsat = csat.length ? csat.reduce((s: number, r: any) => s + r.nota, 0) / csat.length : 0;
  const lastComment = (
    csat.find((r: any) => r.comentario)?.comentario ||
    nps.find((r: any) => r.comentario)?.comentario ||
    ""
  ).trim();

  if (isLoading) {
    return <div className="p-8 text-sm text-muted-foreground">Carregando perfil...</div>;
  }

  if (!cliente) {
    return (
      <div className="p-8">
        <Link
          to="/app/crm"
          search={{ tipo: undefined, cliente_id: undefined }}
          className="text-xs font-semibold inline-flex items-center gap-1"
          style={{ color: PRIMARY }}
        >
          <IconArrowLeft size={14} /> Voltar para CRM
        </Link>
        <div className="mt-6 text-sm text-muted-foreground">Cliente não encontrado.</div>
      </div>
    );
  }

  const endereco = (cliente.endereco || {}) as any;
  const enderecoStr = [
    endereco.rua,
    endereco.numero,
    endereco.bairro,
    endereco.cidade,
    endereco.uf,
    endereco.cep,
  ]
    .filter(Boolean)
    .join(", ");

  const phoneDigits = (cliente.whatsapp || "").replace(/\D/g, "");
  const waHref = phoneDigits ? `https://wa.me/55${phoneDigits}` : null;

  return (
    <div className="space-y-5">
      <Link
        to="/app/crm"
        search={{ tipo: undefined, cliente_id: undefined }}
        className="text-xs font-semibold inline-flex items-center gap-1"
        style={{ color: PRIMARY }}
      >
        <IconArrowLeft size={14} /> Voltar para CRM
      </Link>

      {/* HEADER */}
      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div
            className="w-16 h-16 rounded-xl flex items-center justify-center text-lg font-semibold"
            style={{ background: "#EEF3FF", color: "#534AB7" }}
          >
            {initials(cliente.nome)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-foreground">{cliente.nome}</h1>
              {badges.map((b) => (
                <Badge
                  key={b.label}
                  className="font-semibold text-[12px] border-none"
                  style={
                    b.tone === "vip"
                      ? { background: "#EEF3FF", color: "#534AB7" }
                      : b.tone === "loyal"
                        ? { background: "#EAF3DE", color: "#3B6D11" }
                        : { background: "#FAEEDA", color: "#854F0B" }
                  }
                >
                  {b.tone === "vip" && <IconCrown size={12} className="mr-1" />}
                  {b.tone === "loyal" && <IconHeartHandshake size={12} className="mr-1" />}
                  {b.tone === "bday" && <IconCake size={12} className="mr-1" />}
                  {b.label}
                </Badge>
              ))}
            </div>
            <p className="text-[13px] text-muted-foreground mt-1">
              {cliente.whatsapp || "Sem telefone"} {cliente.email ? `• ${cliente.email}` : ""}
            </p>
          </div>
          <div className="flex gap-2">
            {waHref && (
              <a href={waHref} target="_blank" rel="noreferrer">
                <Button
                  variant="outline"
                  className="font-semibold gap-2"
                  style={{ borderColor: "#22C55E", color: "#15803D" }}
                >
                  <IconBrandWhatsapp size={16} /> WhatsApp
                </Button>
              </a>
            )}
            <Link to="/app/crm" search={{ tipo: undefined, cliente_id: undefined }}>
              <Button className="font-semibold gap-2" style={{ background: PRIMARY }}>
                <IconEdit size={16} /> Editar
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <IndicadaPor cliente={cliente} tenantId={tenantId as string} />

      {/* KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={<IconWallet size={18} />}
          label="Total gasto"
          value={brl(totalGasto)}
          sub={`desde ${fmtDate(cliente.created_at)}`}
        />
        <KpiCard
          icon={<IconShoppingBag size={18} />}
          label="Número de compras"
          value={String(numCompras)}
          sub={
            cliente.ultima_compra
              ? `última há ${Math.max(0, Math.floor((Date.now() - +new Date(cliente.ultima_compra)) / 86_400_000))} dias`
              : "sem compras"
          }
        />
        <KpiCard
          icon={<IconReceipt size={18} />}
          label="Ticket médio"
          value={brl(ticketMedio)}
          sub="por compra"
        />
        <KpiCard
          icon={<IconCoins size={18} />}
          label="Pontos de fidelidade"
          value={Number(cliente.saldo_fidelidade ?? 0).toLocaleString("pt-BR")}
          sub="saldo atual"
        />
      </section>

      {/* DADOS CADASTRAIS */}
      <section className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">Dados cadastrais</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field icon={<IconId size={14} />} label="CPF" value={maskCpf(cliente.documento)} />
          <Field
            icon={<IconCake size={14} />}
            label="Nascimento"
            value={
              cliente.data_nascimento
                ? `${fmtDate(cliente.data_nascimento)} (${calcAge(cliente.data_nascimento)} anos)`
                : "—"
            }
          />
          <Field icon={<IconMapPin size={14} />} label="Endereço" value={enderecoStr || "—"} />
          <Field
            icon={<IconCalendar size={14} />}
            label="Cadastrado em"
            value={fmtDate(cliente.created_at)}
          />
          <Field
            icon={<IconTag size={14} />}
            label="Segmento principal"
            value={cliente.segmento || "—"}
          />
          <Field
            icon={<IconCircleCheck size={14} />}
            label="Status"
            value={cliente.inadimplente ? "Inadimplente" : "Em dia"}
          />
        </div>

        {segmentos.length > 0 && (
          <div className="mt-4">
            <p className="text-[12px] font-semibold text-muted-foreground mb-2">Segmentos</p>
            <div className="flex flex-wrap gap-2">
              {segmentos.map((s) => (
                <Badge
                  key={s}
                  className="font-semibold text-[12px] border-none"
                  style={{ background: "#EEF3FF", color: "#534AB7" }}
                >
                  {s}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {(cliente.metadata as any)?.preferencias && (
          <div className="mt-4">
            <p className="text-[12px] font-semibold text-muted-foreground mb-2">
              Preferências e anotações
            </p>
            <p className="text-[13px] text-foreground whitespace-pre-wrap">
              {(cliente.metadata as any).preferencias}
            </p>
          </div>
        )}
      </section>

      {/* HISTÓRICO */}
      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h2 className="text-base font-semibold text-foreground">Histórico completo</h2>
          <div className="flex flex-wrap gap-2">
            {(["tudo", "compra", "troca", "pagamento", "mensagem", "cancelamento"] as const).map(
              (f) => (
                <button
                  key={f}
                  onClick={() => {
                    setFilter(f);
                    setLimit(10);
                  }}
                  className="px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors"
                  style={
                    filter === f
                      ? { background: PRIMARY, color: "#fff", borderColor: PRIMARY }
                      : { background: "transparent", color: "#475569", borderColor: "#e2e8f0" }
                  }
                >
                  {f === "tudo" ? "Tudo" : TYPE_STYLE[f].label}
                </button>
              ),
            )}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="text-[13px] text-muted-foreground py-8 text-center">
            Nenhum evento registrado ainda.
          </div>
        ) : (
          <ol className="space-y-3">
            {visible.map((e) => {
              const st = TYPE_STYLE[e.type];
              const Icon = st.Icon;
              return (
                <li
                  key={e.id}
                  className="flex items-start gap-3 p-3 rounded-xl border border-border"
                >
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: st.bg, color: st.color }}
                  >
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <p className="text-[13px] font-semibold text-foreground">{e.title}</p>
                      {e.value && (
                        <p
                          className="text-[13px] font-semibold"
                          style={
                            e.type === "cancelamento"
                              ? { color: "#aaa", textDecoration: "line-through" }
                              : undefined
                          }
                        >
                          {e.value}
                        </p>
                      )}
                    </div>
                    {e.detail && (
                      <p className="text-[12px] text-muted-foreground mt-0.5">{e.detail}</p>
                    )}
                    <p className="text-[12px] text-muted-foreground mt-0.5">
                      {fmtDateTime(e.date)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {filtered.length > visible.length && (
          <div className="mt-4 flex justify-center">
            <Button
              variant="outline"
              className="font-semibold"
              onClick={() => setLimit((l) => l + 10)}
            >
              Carregar mais
            </Button>
          </div>
        )}
      </section>

      {/* NPS & CSAT */}
      <section className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">NPS & CSAT</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-border p-4">
            <p className="text-[12px] font-semibold text-muted-foreground">Média CSAT</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xl font-semibold text-foreground">
                {avgCsat ? avgCsat.toFixed(1) : "—"}
              </span>
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <IconStarFilled
                    key={i}
                    size={14}
                    style={{ color: i <= Math.round(avgCsat) ? "#F59E0B" : "#E2E8F0" }}
                  />
                ))}
              </div>
            </div>
            <p className="text-[12px] text-muted-foreground mt-1">{csat.length} respostas</p>
          </div>

          <div className="rounded-xl border border-border p-4">
            <p className="text-[12px] font-semibold text-muted-foreground">Última nota NPS</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xl font-semibold text-foreground">
                {lastNps ? `${lastNps.nota}/10` : "—"}
              </span>
              {npsClass && (
                <Badge
                  className="font-semibold text-[12px] border-none"
                  style={
                    npsClass === "Promotor"
                      ? { background: "#EAF3DE", color: "#3B6D11" }
                      : npsClass === "Neutro"
                        ? { background: "#FAEEDA", color: "#854F0B" }
                        : { background: "#FCEBEB", color: "#A32D2D" }
                  }
                >
                  {npsClass}
                </Badge>
              )}
            </div>
            <p className="text-[12px] text-muted-foreground mt-1">{nps.length} respostas</p>
          </div>

          <div className="rounded-xl border border-border p-4">
            <p className="text-[12px] font-semibold text-muted-foreground">Último comentário</p>
            <p className="text-[13px] text-foreground mt-2 line-clamp-4">
              {lastComment || "Nenhum comentário deixado."}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-[12px] font-semibold">{label}</span>
      </div>
      <p className="text-xl font-semibold text-foreground mt-2">{value}</p>
      {sub && <p className="text-[12px] text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

function Field({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-[12px] font-semibold">{label}</span>
      </div>
      <p className="text-[13px] text-foreground mt-1">{value}</p>
    </div>
  );
}

/** Quem indicou esta cliente. Quando ela fizer a primeira compra, as duas ganham crédito. */
function IndicadaPor({ cliente, tenantId }: { cliente: any; tenantId: string }) {
  const qc = useQueryClient();
  const { data: outras = [] } = useQuery({
    queryKey: ["clientes-indicadoras", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("clientes")
        .select("id, nome")
        .eq("tenant_id", tenantId)
        .order("nome")
        .limit(500);
      return (data as any[]) ?? [];
    },
  });
  const jaPago = !!cliente.indicacao_credito_em;
  const trocar = async (valor: string) => {
    const { error } = await supabase
      .from("clientes")
      .update({ indicado_por: valor || null } as any)
      .eq("id", cliente.id);
    if (error) return toast.error(error.message);
    toast.success("Indicação salva.");
    qc.invalidateQueries({ queryKey: ["cliente-profile"] });
  };
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E4E7EC] bg-white px-4 py-3 text-sm">
      <span className="font-medium text-[#101828]">Indicada por</span>
      <select
        disabled={jaPago}
        defaultValue={cliente.indicado_por ?? ""}
        onChange={(e) => trocar(e.target.value)}
        className="h-9 min-w-[220px] rounded-lg border border-[#D0D5DD] bg-white px-2"
      >
        <option value="">Ninguém</option>
        {(outras as any[])
          .filter((o) => o.id !== cliente.id)
          .map((o) => (
            <option key={o.id} value={o.id}>
              {o.nome}
            </option>
          ))}
      </select>
      <span className="text-[#667085]">
        {jaPago
          ? "Crédito de R$ 20,00 já concedido às duas."
          : "Na primeira compra desta cliente, as duas ganham R$ 20,00 de crédito."}
      </span>
    </section>
  );
}
