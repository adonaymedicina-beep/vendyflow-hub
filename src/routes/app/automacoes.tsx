/**
 * VENDY360-DOC — Automações de Mensagem
 * Arquivo: src/routes/app/automacoes.tsx
 *
 * Editor de templates de mensagens automáticas (WhatsApp).
 * Mostra catálogo completo de templates. Cada card carrega valores
 * do banco se existir, senão usa o template padrão. Salvar faz insert/update.
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/hooks/use-tenant";
import { StatStrip, V2Card, GridTable, Pill } from "@/components/layout/v2";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  IconRobot,
  IconInfoCircle,
  IconCake,
  IconHeart,
  IconShoppingBag,
  IconClock,
  IconRefresh,
  IconCrown,
  IconStar,
  IconMoodHappy,
  IconMessage,
  IconDeviceFloppy,
  IconGift,
  IconUsers,
  IconAlertTriangle,
  IconTruck,
  IconDiscount,
  IconCalendarHeart,
  IconHeartHandshake,
  IconConfetti,
  IconSparkles,
  IconTag,
} from "@tabler/icons-react";

export const Route = createFileRoute("/app/automacoes")({ component: AutomacoesPage });

type Automacao = {
  id: string;
  tenant_id: string;
  nome: string;
  gatilho: string;
  mensagem: string;
  ativa: boolean;
  delay_dias: number | null;
};

type TemplateDef = {
  gatilho: string;
  label: string;
  icon: any;
  vars: string[];
  mensagem: string;
  ativa: boolean;
  delay_dias: number;
};

// Catálogo completo de templates padrão
const CATALOGO: TemplateDef[] = [
  {
    gatilho: "agradecimento_compra",
    label: "Agradecimento pós-compra (30 min)",
    icon: IconShoppingBag,
    vars: ["{nome}", "{vendedora}"],
    mensagem:
      "Oi {nome}! 💕 Muito obrigada pela sua compra! Esperamos que ame seus produtos. Qualquer dúvida estamos aqui!",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "aniversario",
    label: "Aniversário",
    icon: IconCake,
    vars: ["{nome}"],
    mensagem:
      "Olá {nome}! 🎉 Desejamos que seu novo ciclo seja repleto de felicidade, amor e muitas conquistas! Como presente, você ganha 10% de desconto durante toda a sua semana de aniversário. 🎁",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "aniversario_casamento",
    label: "Aniversário de casamento",
    icon: IconHeartHandshake,
    vars: ["{nome}", "{parceiro}"],
    mensagem:
      "Olá {nome}! Parabéns pelo seu aniversário de casamento com {parceiro}! 💍 Temos sugestões especiais te esperando.",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "aniversario_namoro",
    label: "Aniversário de namoro",
    icon: IconCalendarHeart,
    vars: ["{nome}", "{parceiro}"],
    mensagem:
      "Olá {nome}! Hoje é uma data especial — seu aniversário de namoro com {parceiro}! Que tal um presente especial? 💕",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "aniversario_parceiro",
    label: "Aniversário do parceiro(a)",
    icon: IconHeart,
    vars: ["{nome}", "{parceiro}"],
    mensagem:
      "Olá {nome}! O aniversário do(a) {parceiro} está chegando! Que tal preparar uma surpresa? Temos ideias incríveis. 🎁",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "boas_vindas",
    label: "Boas-vindas (1ª compra)",
    icon: IconConfetti,
    vars: ["{nome}"],
    mensagem: "Bem-vindo(a), {nome}! Obrigado por se cadastrar. Aproveite nossas ofertas! 🎊",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "campanha_agressiva_d90",
    label: "Campanha agressiva (D+90)",
    icon: IconAlertTriangle,
    vars: ["{nome}"],
    mensagem:
      "Oi {nome}! Queremos você de volta! 🎁 Cupom EXCLUSIVO de 20% OFF + frete grátis válido só por 48h. Código: VOLTA20",
    ativa: true,
    delay_dias: 90,
  },
  {
    gatilho: "vip",
    label: "Cliente VIP",
    icon: IconCrown,
    vars: ["{nome}"],
    mensagem: "{nome}, como cliente VIP você tem acesso exclusivo às nossas ofertas premium! 👑",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "pos_venda_3",
    label: "Pós-venda — 3 dias",
    icon: IconClock,
    vars: ["{nome}"],
    mensagem:
      "Oi {nome}! Já faz 3 dias da sua compra. Está tudo certo com seu produto? Conta pra gente!",
    ativa: true,
    delay_dias: 3,
  },
  {
    gatilho: "pos_venda_15",
    label: "Pós-venda — 15 dias",
    icon: IconClock,
    vars: ["{nome}"],
    mensagem:
      "Olá {nome}! Como está sendo a experiência com sua compra? Adoraríamos ouvir você. 💛",
    ativa: true,
    delay_dias: 15,
  },
  {
    gatilho: "pos_venda_30",
    label: "Pós-venda — 30 dias",
    icon: IconClock,
    vars: ["{nome}"],
    mensagem:
      "Oi {nome}! Já tem 30 dias que você nos visitou. Temos novidades incríveis esperando por você! ✨",
    ativa: true,
    delay_dias: 30,
  },
  {
    gatilho: "pos_venda_45",
    label: "Pós-venda — 45 dias",
    icon: IconClock,
    vars: ["{nome}"],
    mensagem: "Olá {nome}! Sentimos sua falta. Que tal dar uma olhadinha nas novidades?",
    ativa: true,
    delay_dias: 45,
  },
  {
    gatilho: "pos_venda_60",
    label: "Pós-venda — 60 dias",
    icon: IconClock,
    vars: ["{nome}"],
    mensagem:
      "Oi {nome}! Faz 60 dias que você não nos visita. Preparamos ofertas especiais pra você! 🎁",
    ativa: true,
    delay_dias: 60,
  },
  {
    gatilho: "pos_venda_90",
    label: "Pós-venda — 90 dias",
    icon: IconClock,
    vars: ["{nome}"],
    mensagem: "Oi {nome}! Já faz 3 meses... volte com 15% OFF: código VOLTA15. Te esperamos! 💕",
    ativa: true,
    delay_dias: 90,
  },
  {
    gatilho: "reativacao",
    label: "Reativação de cliente inativo",
    icon: IconRefresh,
    vars: ["{nome}"],
    mensagem:
      "Oi {nome}! Faz tempo que não nos vemos. Voltamos com novidades e um mimo especial pra você. 🌟",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "carrinho_abandonado",
    label: "Carrinho abandonado",
    icon: IconShoppingBag,
    vars: ["{nome}"],
    mensagem:
      "Oi {nome}! Você esqueceu alguns itens no carrinho. Quer finalizar agora? Garantimos pra você! 🛍️",
    ativa: false,
    delay_dias: 1,
  },
  {
    gatilho: "cupom_disponivel",
    label: "Cupom disponível",
    icon: IconDiscount,
    vars: ["{nome}", "{cupom}"],
    mensagem: "{nome}, liberamos um cupom especial pra você: {cupom} 🎟️ Aproveite!",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "produto_disponivel",
    label: "Produto de volta no estoque",
    icon: IconTag,
    vars: ["{nome}", "{produto}"],
    mensagem:
      "Oi {nome}! O {produto} que você queria voltou pro estoque! Corre que é por tempo limitado. ⚡",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "encomenda_pronta",
    label: "Encomenda pronta",
    icon: IconTruck,
    vars: ["{nome}"],
    mensagem: "Oi {nome}! Sua encomenda chegou e está te esperando aqui na loja. 📦",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "indicacao",
    label: "Programa de indicação",
    icon: IconUsers,
    vars: ["{nome}"],
    mensagem:
      "Oi {nome}! Indique uma amiga e ganhe 10% OFF na próxima compra. Compartilha esse mimo! 💝",
    ativa: false,
    delay_dias: 0,
  },
  {
    gatilho: "fidelidade_pontos",
    label: "Pontos de fidelidade",
    icon: IconSparkles,
    vars: ["{nome}", "{pontos}"],
    mensagem:
      "{nome}, você já tem {pontos} pontos no nosso programa de fidelidade! Troque por descontos. ✨",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "nps",
    label: "Convite NPS (2 dias após compra)",
    icon: IconStar,
    vars: ["{nome}", "{link_nps}"],
    mensagem: "Oi {nome}! Como foi sua experiência conosco? Responde rapidinho: {link_nps} ⭐",
    ativa: true,
    delay_dias: 2,
  },
  {
    gatilho: "csat",
    label: "CSAT pós-atendimento",
    icon: IconMoodHappy,
    vars: ["{nome}", "{vendedora}", "{link}"],
    mensagem: "Oi {nome}! Como foi seu atendimento com {vendedora}? Avalie aqui: {link}",
    ativa: true,
    delay_dias: 0,
  },
  {
    gatilho: "presente_amiga",
    label: "Dia da amiga / mimo",
    icon: IconGift,
    vars: ["{nome}"],
    mensagem: "Oi {nome}! Hoje é dia de presentear quem você ama. Temos opções lindas pra você. 🎁",
    ativa: false,
    delay_dias: 0,
  },
];

function preview(text: string) {
  return text
    .replaceAll("{nome}", "Maria")
    .replaceAll("{vendedora}", "Juliana")
    .replaceAll("{parceiro}", "João")
    .replaceAll("{produto}", "Vestido Floral")
    .replaceAll("{cupom}", "VOLTA10")
    .replaceAll("{pontos}", "250")
    .replaceAll("{link}", "vendy360.com.br/csat/abc123")
    .replaceAll("{link_nps}", "vendy360.com.br/nps/abc123");
}

function AutomacoesPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { tenantId } = useTenant();
  const [aba, setAba] = useState<"biblioteca" | "fila" | "conexao">("biblioteca");

  const { data: role, isLoading: roleLoading } = useQuery({
    queryKey: ["tenant-role", user?.id, tenantId],
    enabled: !!user && !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("tenant_members")
        .select("role")
        .eq("user_id", user!.id)
        .eq("tenant_id", tenantId!)
        .maybeSingle();
      return data?.role ?? null;
    },
  });

  const allowed = role === "admin" || role === "gerente";

  useEffect(() => {
    if (!authLoading && !roleLoading && role !== undefined && !allowed) {
      navigate({ to: "/app" });
    }
  }, [authLoading, roleLoading, role, allowed, navigate]);

  const { data: lista, isLoading } = useQuery({
    queryKey: ["automacoes", tenantId],
    enabled: !!tenantId && allowed,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("automacoes")
        .select("*")
        .eq("tenant_id", tenantId!);
      if (error) throw error;
      return (data ?? []) as Automacao[];
    },
  });

  const byGatilho = useMemo(() => {
    const m = new Map<string, Automacao>();
    (lista ?? []).forEach((a) => m.set(a.gatilho, a));
    return m;
  }, [lista]);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <h1>Automações de mensagens</h1>
          <p className="text-sm text-[#475467]">
            Todas as mensagens que saem sozinhas, ligadas ou desligadas em um toque.
          </p>
        </div>
        <Link
          to="/app/campanhas"
          className="rounded-lg border border-[#D0D5DD] bg-white px-4 py-2 text-sm font-medium text-[#344054]"
        >
          Campanhas
        </Link>
      </div>

      <div className="flex gap-1 border-b border-[#E4E7EC]">
        {(
          [
            ["biblioteca", "Biblioteca"],
            ["fila", "Fila e histórico"],
            ["conexao", "Conexão do WhatsApp"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setAba(k)}
            className={
              "-mb-px border-b-2 px-4 py-2 text-sm font-medium " +
              (aba === k ? "border-[#1A56DB] text-[#101828]" : "border-transparent text-[#475467]")
            }
          >
            {l}
          </button>
        ))}
      </div>

      {aba === "fila" && tenantId && <FilaHistorico tenantId={tenantId} />}
      {aba === "conexao" && tenantId && <ConexaoWhatsapp tenantId={tenantId} />}

      {aba !== "biblioteca" ? null : isLoading || !allowed ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <StatStrip
            items={[
              [
                "Ligadas",
                `${CATALOGO.filter((t) => byGatilho.get(t.gatilho)?.ativa ?? t.ativa).length} de ${CATALOGO.length}`,
                "automações",
              ],
              ["Modelos", String(CATALOGO.length), "prontos para personalizar"],
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {GRUPOS.map((g) => (
              <V2Card key={g.titulo} title={g.titulo}>
                <div>
                  {CATALOGO.filter((t) => g.gatilhos(t.gatilho)).map((tpl) => (
                    <AutomacaoLinha
                      key={tpl.gatilho}
                      template={tpl}
                      automacao={byGatilho.get(tpl.gatilho) ?? null}
                      tenantId={tenantId!}
                    />
                  ))}
                </div>
              </V2Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const GRUPOS: { titulo: string; gatilhos: (g: string) => boolean }[] = [
  {
    titulo: "Relacionamento",
    gatilhos: (g) =>
      g.startsWith("aniversario") || ["boas_vindas", "vip", "presente_amiga"].includes(g),
  },
  {
    titulo: "Depois da compra",
    gatilhos: (g) =>
      g === "agradecimento_compra" || g.startsWith("pos_venda") || g === "nps" || g === "csat",
  },
  {
    titulo: "Trazer de volta",
    gatilhos: (g) => ["reativacao", "campanha_agressiva_d90", "carrinho_abandonado"].includes(g),
  },
  {
    titulo: "Peças, cupons e pontos",
    gatilhos: (g) =>
      [
        "produto_disponivel",
        "encomenda_pronta",
        "cupom_disponivel",
        "indicacao",
        "fidelidade_pontos",
      ].includes(g),
  },
];

function AutomacaoLinha({
  template,
  automacao,
  tenantId,
}: {
  template: TemplateDef;
  automacao: Automacao | null;
  tenantId: string;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const ativa = automacao?.ativa ?? template.ativa;
  const toggle = useMutation({
    mutationFn: async (v: boolean) => {
      if (automacao) {
        const { error } = await supabase
          .from("automacoes")
          .update({ ativa: v })
          .eq("id", automacao.id)
          .eq("tenant_id", tenantId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("automacoes").insert({
          tenant_id: tenantId,
          nome: template.label,
          gatilho: template.gatilho,
          mensagem: template.mensagem,
          ativa: v,
          delay_dias: template.delay_dias,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["automacoes", tenantId] }),
    onError: (e: any) => toast.error(e?.message ?? "Erro ao salvar"),
  });
  return (
    <div className="flex items-center gap-3 py-3 border-t border-[#EAECF0] first:border-t-0">
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-[#101828] truncate">{template.label}</div>
        <div className="text-[13px] text-[#667085] truncate">
          {(automacao?.mensagem ?? template.mensagem).slice(0, 60)}…
        </div>
      </div>
      <button
        onClick={() => setOpen(true)}
        className="text-sm font-semibold text-[#1A56DB] hover:underline"
      >
        Editar
      </button>
      <Switch checked={ativa} onCheckedChange={(v) => toggle.mutate(v)} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{template.label}</DialogTitle>
          </DialogHeader>
          <AutomacaoCard template={template} automacao={automacao} tenantId={tenantId} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AutomacaoCard({
  template,
  automacao,
  tenantId,
}: {
  template: TemplateDef;
  automacao: Automacao | null;
  tenantId: string;
}) {
  const qc = useQueryClient();
  const Icon = template.icon;
  const initialAtivo = automacao?.ativa ?? template.ativa;
  const initialMsg = automacao?.mensagem ?? template.mensagem;
  const [ativo, setAtivo] = useState(initialAtivo);
  const [msg, setMsg] = useState(initialMsg);

  useEffect(() => {
    setAtivo(automacao?.ativa ?? template.ativa);
    setMsg(automacao?.mensagem ?? template.mensagem);
  }, [automacao?.id]);

  const dirty = ativo !== initialAtivo || msg !== initialMsg;

  const mutation = useMutation({
    mutationFn: async () => {
      if (automacao) {
        const { error } = await supabase
          .from("automacoes")
          .update({ ativa: ativo, mensagem: msg })
          .eq("id", automacao.id)
          .eq("tenant_id", tenantId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("automacoes").insert({
          tenant_id: tenantId,
          nome: template.label,
          gatilho: template.gatilho,
          mensagem: msg,
          ativa: ativo,
          delay_dias: template.delay_dias,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Salvo");
      qc.invalidateQueries({ queryKey: ["automacoes", tenantId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao salvar"),
  });

  const previewText = useMemo(() => preview(msg), [msg]);

  return (
    <div
      className="rounded-xl p-4 flex flex-col gap-3"
      style={{ border: "0.5px solid var(--border)" }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: "#EEF3FF" }}
          >
            <Icon size={18} style={{ color: "#1A56DB" }} />
          </div>
          <div className="font-semibold truncate" style={{ fontSize: 13 }}>
            {template.label}
          </div>
        </div>
        <Switch checked={ativo} onCheckedChange={setAtivo} />
      </div>

      <div>
        <label className="block mb-1" style={{ fontSize: 11, color: "#888" }}>
          Mensagem
        </label>
        <Textarea
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder="Digite a mensagem automática..."
          className="resize-y"
          style={{ minHeight: 90, fontSize: 13 }}
        />
      </div>

      <p style={{ fontSize: 11, color: "#888" }}>Variáveis: {template.vars.join(", ")}</p>

      {(template.gatilho === "csat" || template.gatilho === "nps") && (
        <div
          className="rounded-lg p-2.5 whitespace-pre-wrap"
          style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", fontSize: 12 }}
        >
          {previewText}
        </div>
      )}

      <div className="flex justify-end">
        <Button
          onClick={() => mutation.mutate()}
          disabled={!dirty || mutation.isPending}
          className="gap-1.5"
          style={{
            background: "#1A56DB",
            color: "#fff",
            borderRadius: 8,
            padding: "6px 16px",
            fontSize: 13,
          }}
        >
          <IconDeviceFloppy size={16} />
          {mutation.isPending ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </div>
  );
}

const STATUS_FILA: Record<
  string,
  { label: string; tone: "gray" | "blue" | "amber" | "green" | "red" }
> = {
  pendente: { label: "Na fila", tone: "blue" },
  agendada: { label: "Agendada", tone: "amber" },
  enviada: { label: "Enviada", tone: "green" },
  enviado: { label: "Enviada", tone: "green" },
  erro: { label: "Com erro", tone: "red" },
  falha: { label: "Com erro", tone: "red" },
  cancelada: { label: "Cancelada", tone: "gray" },
};

function FilaHistorico({ tenantId }: { tenantId: string }) {
  const { data = [], isLoading } = useQuery({
    queryKey: ["fila-mensagens", tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from("fila_mensagens")
        .select("id,telefone,mensagem,status,agendado_para,enviado_em,tentativas,created_at")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(100);
      return data ?? [];
    },
  });
  const conta = (ks: string[]) => data.filter((m) => ks.includes(m.status)).length;
  const fmt = (d: string | null) =>
    d ? new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
  return (
    <div className="space-y-4">
      <StatStrip
        items={[
          ["Na fila", String(conta(["pendente", "agendada"])), "esperando a hora de sair"],
          ["Enviadas", String(conta(["enviada", "enviado"])), "nas últimas 100"],
          ["Com erro", String(conta(["erro", "falha"])), "para revisar"],
          ["Total listado", String(data.length)],
        ]}
      />
      <V2Card title="Últimas mensagens">
        <GridTable
          cols={[
            ["Para", "130px"],
            ["Mensagem", "2fr"],
            ["Quando", "130px"],
            ["Situação", "110px"],
          ]}
          empty={isLoading ? "Carregando..." : "Nenhuma mensagem na fila ainda."}
          rows={data.map((m) => {
            const st = STATUS_FILA[m.status] ?? { label: m.status, tone: "gray" as const };
            return {
              key: m.id,
              cells: [
                m.telefone,
                <span key="m" className="line-clamp-1 text-[#475467]">
                  {m.mensagem}
                </span>,
                fmt(m.enviado_em ?? m.agendado_para),
                <Pill key="s" tone={st.tone}>
                  {st.label}
                </Pill>,
              ],
            };
          })}
        />
      </V2Card>
    </div>
  );
}

function ConexaoWhatsapp({ tenantId }: { tenantId: string }) {
  const { data = [], isLoading } = useQuery({
    queryKey: ["zapi-conexoes", tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from("configuracoes_zapi")
        .select("id,numero_whatsapp,is_active,modo,ia_ativa")
        .eq("tenant_id", tenantId);
      return data ?? [];
    },
  });
  const ativos = data.filter((c) => c.is_active).length;
  return (
    <div className="space-y-4">
      <StatStrip
        items={[
          ["Números conectados", String(ativos)],
          ["Números cadastrados", String(data.length)],
          ["Lu respondendo", String(data.filter((c) => c.ia_ativa).length)],
        ]}
      />
      <V2Card
        title="Números de WhatsApp"
        right={
          <Link
            to="/app/lubot"
            className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-sm font-medium text-[#344054]"
          >
            Gerenciar números
          </Link>
        }
      >
        <GridTable
          cols={[
            ["Número", "1.4fr"],
            ["Modo", "1fr"],
            ["Lu", "90px"],
            ["Situação", "120px"],
          ]}
          empty={
            isLoading
              ? "Carregando..."
              : "Nenhum número conectado. Conecte um número para as mensagens saírem."
          }
          rows={data.map((c) => ({
            key: c.id,
            cells: [
              c.numero_whatsapp || "Sem número",
              c.modo,
              c.ia_ativa ? "Ativa" : "Desligada",
              <Pill key="s" tone={c.is_active ? "green" : "gray"}>
                {c.is_active ? "Conectado" : "Desconectado"}
              </Pill>,
            ],
          }))}
        />
      </V2Card>
    </div>
  );
}
