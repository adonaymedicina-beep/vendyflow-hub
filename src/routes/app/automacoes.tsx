/**
 * VENDY360-DOC — Automações de Mensagem
 * Arquivo: src/routes/app/automacoes.tsx
 *
 * Editor de templates de mensagens automáticas (WhatsApp).
 * Mostra catálogo completo de templates. Cada card carrega valores
 * do banco se existir, senão usa o template padrão. Salvar faz insert/update.
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/hooks/use-tenant";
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
    <div className="space-y-4" style={{ fontFamily: "Inter, sans-serif" }}>
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "#EEEDFE" }}
        >
          <IconRobot size={22} style={{ color: "#4F3EF5" }} />
        </div>
        <div className="flex-1">
          <h1 className="font-semibold" style={{ fontSize: 18 }}>
            Automações
          </h1>
          <p className="text-muted-foreground" style={{ fontSize: 13 }}>
            Mensagens automáticas para seus clientes. Use{" "}
            <code className="px-1 rounded" style={{ background: "#EEEDFE" }}>
              {"{nome}"}
            </code>{" "}
            para personalizar.
          </p>
        </div>
      </div>

      <div
        className="flex items-start gap-2 rounded-xl px-3 py-2.5"
        style={{ background: "#EEF6FF", border: "1px solid #BFDBFE", color: "#1D4ED8" }}
      >
        <IconInfoCircle size={18} className="shrink-0 mt-0.5" />
        <p style={{ fontSize: 12 }}>
          Pronto para enviar via WhatsApp — as mensagens são geradas e ficam no histórico do
          cliente. Para envio automático real, conecte a API do WhatsApp em uma próxima etapa.
        </p>
      </div>

      {isLoading || !allowed ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {CATALOGO.map((tpl) => (
            <AutomacaoCard
              key={tpl.gatilho}
              template={tpl}
              automacao={byGatilho.get(tpl.gatilho) ?? null}
              tenantId={tenantId!}
            />
          ))}
        </div>
      )}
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
            style={{ background: "#EEEDFE" }}
          >
            <Icon size={18} style={{ color: "#4F3EF5" }} />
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
            background: "#4F3EF5",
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
