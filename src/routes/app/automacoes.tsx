/**
 * VENDY360-DOC — Automações de Mensagem
 * Arquivo: src/routes/app/automacoes.tsx
 *
 * Editor de templates de mensagens automáticas (WhatsApp).
 * Mostra catálogo completo de templates. Cada card carrega valores
 * do banco se existir, senão usa o template padrão. Salvar faz insert/update.
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { verificarConexaoWhatsapp, gerarQrCodeWhatsapp } from "@/lib/zapi-conexao.functions";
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
  const [editandoGatilho, setEditandoGatilho] = useState<string | null>(null);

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

  // Indicadores dos últimos 30 dias (fila de mensagens + vendas)
  const { data: ind } = useQuery({
    queryKey: ["auto-indicadores", tenantId],
    enabled: !!tenantId && allowed,
    queryFn: async () => {
      const desde30 = new Date(Date.now() - 30 * 86400000).toISOString();
      const desde7 = new Date(Date.now() - 7 * 86400000).toISOString();
      const [env, envios, erros, vendas] = await Promise.all([
        supabase
          .from("fila_mensagens")
          .select("cliente_id,enviado_em")
          .eq("tenant_id", tenantId!)
          .eq("status", "enviado")
          .gte("enviado_em", desde30)
          .limit(5000),
        supabase
          .from("automacao_envios")
          .select("gatilho")
          .eq("tenant_id", tenantId!)
          .gte("created_at", desde30)
          .limit(5000),
        supabase
          .from("fila_mensagens")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId!)
          .eq("status", "erro")
          .gte("created_at", desde7),
        supabase
          .from("vendas")
          .select("cliente_id,created_at,status")
          .eq("tenant_id", tenantId!)
          .not("cliente_id", "is", null)
          .gte("created_at", desde30)
          .limit(5000),
      ]);
      const enviadas = env.data ?? [];
      const primeira = new Map<string, string>();
      enviadas.forEach((m: any) => {
        if (!m.cliente_id || !m.enviado_em) return;
        const atual = primeira.get(m.cliente_id);
        if (!atual || m.enviado_em < atual) primeira.set(m.cliente_id, m.enviado_em);
      });
      const voltaram = new Set<string>();
      (vendas.data ?? []).forEach((v: any) => {
        if (["cancelada", "cancelado"].includes(v.status)) return;
        const t = primeira.get(v.cliente_id);
        if (t && v.created_at > t) voltaram.add(v.cliente_id);
      });
      const porGatilho = new Map<string, number>();
      (envios.data ?? []).forEach((e: any) =>
        porGatilho.set(e.gatilho, (porGatilho.get(e.gatilho) ?? 0) + 1),
      );
      return {
        enviadas: enviadas.length,
        voltaram: voltaram.size,
        erros: erros.count ?? 0,
        porGatilho,
      };
    },
  });

  const editando = editandoGatilho ? CATALOGO.find((t) => t.gatilho === editandoGatilho) : null;
  const ligadas = CATALOGO.filter((t) => byGatilho.get(t.gatilho)?.ativa ?? t.ativa).length;

  if (editando && tenantId) {
    return (
      <EditarAutomacao
        template={editando}
        automacao={byGatilho.get(editando.gatilho) ?? null}
        tenantId={tenantId}
        onVoltar={() => setEditandoGatilho(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1>
          {aba === "conexao"
            ? "WhatsApp da loja"
            : aba === "fila"
              ? "Fila e histórico"
              : "Automações de mensagens"}
        </h1>
        <p className="text-sm text-[#475467]">
          {aba === "conexao"
            ? "Conecte o número da loja para as mensagens saírem sozinhas."
            : aba === "fila"
              ? "Veja o que saiu, o que está esperando e o que deu erro."
              : "Todas as mensagens que saem sozinhas, ligadas ou desligadas em um toque."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["biblioteca", "Automações"],
            ["campanhas", "Campanhas"],
            ["fila", "Fila e histórico"],
            ["conexao", "WhatsApp"],
          ] as const
        ).map(([k, l]) =>
          k === "campanhas" ? (
            <Link
              key={k}
              to="/app/campanhas"
              className="rounded-full border border-[#E4E7EC] bg-white px-4 py-1.5 text-sm font-medium text-[#475467]"
            >
              {l}
            </Link>
          ) : (
            <button
              key={k}
              type="button"
              onClick={() => setAba(k)}
              className={
                "rounded-full border px-4 py-1.5 text-sm font-medium " +
                (aba === k
                  ? "border-[#101828] bg-[#101828] text-white"
                  : "border-[#E4E7EC] bg-white text-[#475467]")
              }
            >
              {l}
            </button>
          ),
        )}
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
              ["Ligadas", `${ligadas} de ${CATALOGO.length}`, "automações"],
              ["Enviadas em 30 dias", String(ind?.enviadas ?? 0), "pelo WhatsApp"],
              [
                "Voltaram a comprar",
                String(ind?.voltaram ?? 0),
                ind && ind.enviadas > 0
                  ? `${Math.round((ind.voltaram / ind.enviadas) * 100)}% das enviadas`
                  : "compraram depois da mensagem",
              ],
              ["Com erro", String(ind?.erros ?? 0), "ver fila"],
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
                      enviadas={ind?.porGatilho.get(tpl.gatilho)}
                      onEditar={() => setEditandoGatilho(tpl.gatilho)}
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
  enviadas,
  onEditar,
}: {
  template: TemplateDef;
  automacao: Automacao | null;
  tenantId: string;
  enviadas?: number;
  onEditar: () => void;
}) {
  const qc = useQueryClient();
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
          {enviadas ? `${enviadas} enviadas` : "—"}
        </div>
      </div>
      <button onClick={onEditar} className="text-sm font-semibold text-[#1A56DB] hover:underline">
        Editar
      </button>
      <Switch checked={ativa} onCheckedChange={(v) => toggle.mutate(v)} />
    </div>
  );
}

const QUANDO: Record<string, string> = {
  aniversario: "3 dias antes do aniversário da cliente",
  aniversario_casamento: "No dia do aniversário de casamento",
  aniversario_namoro: "No dia do aniversário de namoro",
  aniversario_parceiro: "3 dias antes do aniversário do parceiro(a)",
  boas_vindas: "Logo depois de cadastrar a cliente",
  cliente_novo: "Logo depois de cadastrar a cliente",
  vip: "Quando a cliente vira VIP",
  agradecimento_compra: "30 minutos depois da compra",
  pos_venda: "3 dias depois da compra",
  nps: "2 dias depois da compra, com o link da pesquisa",
  csat: "2 horas depois da compra, com o link da avaliação",
  reativacao: "Quando a cliente passa 60 dias sem comprar",
  campanha_agressiva_d90: "Quando a cliente chega a 90 dias sem comprar",
  previsao_recompra: "Até 7 dias antes da data prevista da próxima compra",
  carrinho_abandonado: "1 dia depois de uma venda aberta e não concluída",
  produto_disponivel: "Quando a peça da lista de espera volta ao estoque",
  encomenda_pronta: "Quando a encomenda passa para o status Confirmada",
  cupom_disponivel: "Quando um cupom novo é criado para ela",
  indicacao: "3 dias depois da compra, convidando amigas (uma vez por cliente)",
  fidelidade_pontos: "Depois da compra, avisando o saldo de pontos",
  presente_amiga: "No dia 20/07 (Dia do Amigo), para clientes do último ano",
};
const PARA_QUEM: Record<string, string> = {
  aniversario: "Clientes com data de nascimento cadastrada",
  aniversario_casamento: "Quem tem a data de casamento no cadastro",
  aniversario_namoro: "Quem tem a data de namoro no cadastro",
  aniversario_parceiro: "Quem tem o aniversário do parceiro(a) no cadastro",
  boas_vindas: "Clientes novas que aceitam mensagens",
  cliente_novo: "Clientes novas que aceitam mensagens",
  vip: "Clientes que viraram VIP",
  carrinho_abandonado: "Clientes com venda aberta que não voltaram a comprar",
  cupom_disponivel: "Clientes com cupom pessoal ativo",
  produto_disponivel: "Clientes na lista de espera da peça",
  encomenda_pronta: "Clientes com encomenda confirmada",
};

function EditarAutomacao({
  template,
  automacao,
  tenantId,
  onVoltar,
}: {
  template: TemplateDef;
  automacao: Automacao | null;
  tenantId: string;
  onVoltar: () => void;
}) {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const envio = ((tenant as any)?.settings?.envio ?? {}) as Record<string, number>;
  const inicio = String(envio.inicio ?? 8).padStart(2, "0");
  const fim = String(envio.fim ?? 20).padStart(2, "0");
  const opc = ((automacao as any)?.opcoes ?? {}) as Record<string, boolean>;
  const [ativo, setAtivo] = useState(automacao?.ativa ?? template.ativa);
  const [msg, setMsg] = useState(automacao?.mensagem ?? template.mensagem);
  const [respeitar, setRespeitar] = useState(opc.respeitar_horario ?? true);
  const [pular, setPular] = useState(opc.pular_comprou_hoje ?? false);
  const [quem, setQuem] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const nomeLoja = (tenant as any)?.store_name ?? "Sua loja";
  const chips = ["{nome}", "{vendedora}", "{cupom}", "{loja}"];

  const inserir = (v: string) => {
    const el = areaRef.current;
    if (!el) return setMsg((m) => m + v);
    const i = el.selectionStart ?? msg.length;
    const f = el.selectionEnd ?? i;
    setMsg(msg.slice(0, i) + v + msg.slice(f));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(i + v.length, i + v.length);
    });
  };

  const salvar = useMutation({
    mutationFn: async () => {
      const opcoes = { respeitar_horario: respeitar, pular_comprou_hoje: pular };
      if (automacao) {
        const { error } = await (supabase as any)
          .from("automacoes")
          .update({ ativa: ativo, mensagem: msg, opcoes })
          .eq("id", automacao.id)
          .eq("tenant_id", tenantId);
        if (error) throw error;
      } else {
        const { error } = await (supabase as any).from("automacoes").insert({
          tenant_id: tenantId,
          nome: template.label,
          gatilho: template.gatilho,
          mensagem: msg,
          ativa: ativo,
          delay_dias: template.delay_dias,
          opcoes,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Automação salva");
      qc.invalidateQueries({ queryKey: ["automacoes", tenantId] });
      onVoltar();
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao salvar"),
  });

  const teste = useMutation({
    mutationFn: async () => {
      const { data: z } = await supabase
        .from("configuracoes_zapi")
        .select("numero_whatsapp,is_active")
        .eq("tenant_id", tenantId)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();
      const digitos = String(z?.numero_whatsapp ?? "").replace(/\D/g, "");
      if (digitos.length < 10) throw new Error("Conecte o número da loja em WhatsApp para testar.");
      const tel = digitos.startsWith("55") ? digitos : `55${digitos}`;
      const { error } = await (supabase as any).from("fila_mensagens").insert({
        tenant_id: tenantId,
        telefone: tel,
        mensagem: `[TESTE] ${preview(msg).replaceAll("{loja}", nomeLoja)}`,
        prioridade: 5,
        status: "pendente",
        agendado_para: new Date().toISOString(),
        ignora_horario: true,
      });
      if (error) throw error;
    },
    onSuccess: () => toast.success("Teste na fila. Chega no número da loja em instantes."),
    onError: (e: any) => toast.error(e?.message ?? "Não foi possível enviar o teste"),
  });

  const vista = preview(msg).replaceAll("{loja}", nomeLoja).replaceAll("{cupom}", "CUPOM10");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-sm text-[#667085]">Mensagens › Automações ›</div>
          <h1>Editar automação</h1>
          <p className="text-sm text-[#475467]">
            Escreva uma vez e a mensagem sai sozinha, no dia e na hora certos.
          </p>
        </div>
        <Button variant="outline" onClick={onVoltar} className="rounded-lg">
          Cancelar
        </Button>
        <Button
          onClick={() => salvar.mutate()}
          disabled={salvar.isPending || !msg.trim()}
          className="rounded-lg bg-[#1A56DB] hover:bg-[#1A44B4]"
        >
          {salvar.isPending ? "Salvando..." : "Salvar"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 items-start">
        <div className="space-y-4 lg:col-span-2">
          <V2Card title={template.label}>
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
                  Quando envia
                </div>
                <div className="text-sm text-[#101828]">
                  {QUANDO[template.gatilho] ??
                    (template.delay_dias
                      ? `${template.delay_dias} dias depois`
                      : "No horário permitido")}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
                  Para quem
                </div>
                <div className="text-sm text-[#101828]">
                  {PARA_QUEM[template.gatilho] ?? "Clientes que aceitam receber mensagens"}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
                  Mensagem
                </div>
                <Textarea
                  ref={areaRef}
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  className="mt-1 min-h-[120px] resize-y text-sm"
                />
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#667085]">
                  Inserir:
                  {chips.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => inserir(c)}
                      className="rounded-full border border-[#E4E7EC] bg-white px-3 py-1 text-xs font-medium text-[#344054] hover:bg-[#F6F7F9]"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </V2Card>

          <V2Card title="Regras">
            <div className="divide-y divide-[#EAECF0]">
              {(
                [
                  [
                    "Automação ligada",
                    "Desligue para pausar sem perder a mensagem",
                    ativo,
                    setAtivo,
                  ],
                  [
                    "Respeitar horário permitido",
                    `Nada de mensagem antes das ${inicio}:00 ou depois das ${fim}:00`,
                    respeitar,
                    setRespeitar,
                  ],
                  ["Pular quem comprou hoje", "Evita parecer insistente", pular, setPular],
                ] as const
              ).map(([t, d, v, set]) => (
                <div key={t} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[#101828]">{t}</div>
                    <div className="text-[13px] text-[#667085]">{d}</div>
                  </div>
                  <Switch checked={v} onCheckedChange={set as (v: boolean) => void} />
                </div>
              ))}
            </div>
          </V2Card>
        </div>

        <div className="space-y-3">
          <V2Card title="Como a cliente vai ver">
            <div className="rounded-xl bg-[#ECE5DD] p-3">
              <div className="mb-2 text-xs font-semibold text-[#667085]">{nomeLoja}</div>
              <div className="whitespace-pre-wrap rounded-lg rounded-tl-none bg-white p-3 text-sm text-[#101828] shadow-sm">
                {vista}
                <div className="mt-1 text-right text-[11px] text-[#98A2B3]">{inicio}:00</div>
              </div>
            </div>
          </V2Card>
          <Button
            variant="outline"
            className="w-full rounded-lg"
            onClick={() => teste.mutate()}
            disabled={teste.isPending}
          >
            {teste.isPending ? "Enviando..." : "Enviar teste para mim"}
          </Button>
          <Button variant="outline" className="w-full rounded-lg" onClick={() => setQuem(true)}>
            Ver quem recebe hoje
          </Button>
        </div>
      </div>

      <QuemRecebeHoje
        aberto={quem}
        onFechar={() => setQuem(false)}
        gatilho={template.gatilho}
        tenantId={tenantId}
      />
    </div>
  );
}

function QuemRecebeHoje({
  aberto,
  onFechar,
  gatilho,
  tenantId,
}: {
  aberto: boolean;
  onFechar: () => void;
  gatilho: string;
  tenantId: string;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ["auto-quem-hoje", tenantId, gatilho],
    enabled: aberto,
    queryFn: async () => {
      const hoje = new Date();
      if (gatilho === "aniversario") {
        const { data } = await supabase
          .from("clientes")
          .select("id,nome,data_nascimento,aceita_marketing,whatsapp")
          .eq("tenant_id", tenantId)
          .not("data_nascimento", "is", null)
          .limit(5000);
        return {
          suportado: true,
          lista: (data ?? []).filter((c: any) => {
            const d = new Date(`${c.data_nascimento}T12:00:00`);
            return d.getDate() === hoje.getDate() && d.getMonth() === hoje.getMonth();
          }),
        };
      }
      if (gatilho === "agradecimento_compra") {
        const ini = new Date();
        ini.setHours(0, 0, 0, 0);
        const { data } = await supabase
          .from("vendas")
          .select("cliente_id,status,clientes(id,nome,aceita_marketing,whatsapp)")
          .eq("tenant_id", tenantId)
          .not("cliente_id", "is", null)
          .gte("created_at", ini.toISOString())
          .limit(500);
        const vistos = new Set<string>();
        return {
          suportado: true,
          lista: (data ?? [])
            .filter((v: any) => !["cancelada", "cancelado"].includes(v.status) && v.clientes)
            .map((v: any) => v.clientes)
            .filter((c: any) => (vistos.has(c.id) ? false : (vistos.add(c.id), true))),
        };
      }
      return { suportado: false, lista: [] as any[] };
    },
  });
  const lista = (data?.lista ?? []) as any[];
  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Quem recebe hoje</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="text-sm text-[#667085]">Carregando...</div>
        ) : !data?.suportado ? (
          <p className="text-sm text-[#475467]">
            Esta mensagem é calculada na hora do envio, então ainda não dá para listar as clientes
            antes.
          </p>
        ) : lista.length === 0 ? (
          <p className="text-sm text-[#475467]">Ninguém recebe esta mensagem hoje.</p>
        ) : (
          <ul className="max-h-72 divide-y divide-[#EAECF0] overflow-auto text-sm">
            {lista.map((c: any) => (
              <li key={c.id} className="flex items-center justify-between py-2">
                <span className="font-medium text-[#101828]">{c.nome}</span>
                <span className="text-xs text-[#667085]">
                  {c.aceita_marketing && c.whatsapp
                    ? "Recebe"
                    : "Não recebe (sem aceite ou WhatsApp)"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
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
  cancelado: { label: "Cancelada", tone: "gray" },
  processando: { label: "Enviando", tone: "blue" },
};

function useEnvioConfig() {
  const { tenant } = useTenant();
  const e = ((tenant as any)?.settings?.envio ?? {}) as Record<string, any>;
  return {
    pausado: e.pausado === true,
    inicio: Number(e.inicio ?? 8),
    fim: Number(e.fim ?? 20),
    limite: Number(e.limite_dia ?? 200),
    imin: Number(e.intervalo_min ?? 30),
    imax: Number(e.intervalo_max ?? 60),
  };
}

function salvarEnvio(
  tenantId: string,
  c: { pausado: boolean; inicio: number; fim: number; limite: number; imin: number; imax: number },
) {
  return (supabase as any).rpc("set_envio_config", {
    _tenant: tenantId,
    _pausado: c.pausado,
    _inicio: c.inicio,
    _fim: c.fim,
    _limite: c.limite,
    _int_min: c.imin,
    _int_max: c.imax,
  });
}

function FilaHistorico({ tenantId }: { tenantId: string }) {
  const qc = useQueryClient();
  const cfg = useEnvioConfig();
  const { data = [], isLoading } = useQuery({
    queryKey: ["fila-mensagens", tenantId],
    refetchInterval: 20000,
    queryFn: async () => {
      const { data } = await supabase
        .from("fila_mensagens")
        .select(
          "id,telefone,mensagem,status,agendado_para,enviado_em,tentativas,created_at,erro,entrega,clientes(nome)",
        )
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(100);
      return (data ?? []) as any[];
    },
  });
  const { data: zapi } = useQuery({
    queryKey: ["zapi-numero", tenantId],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("configuracoes_zapi")
        .select("numero_whatsapp,is_active,conectado")
        .eq("tenant_id", tenantId)
        .order("is_active", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });
  const inicioDia = new Date();
  inicioDia.setHours(0, 0, 0, 0);
  const seteDias = Date.now() - 7 * 86400000;
  const naFila = data.filter((m) => m.status === "pendente" || m.status === "processando").length;
  const enviadasHoje = data.filter(
    (m) => m.status === "enviado" && m.enviado_em && new Date(m.enviado_em) >= inicioDia,
  ).length;
  const errosSemana = data.filter(
    (m) => m.status === "erro" && new Date(m.created_at).getTime() >= seteDias,
  ).length;

  const refaz = () => {
    qc.invalidateQueries({ queryKey: ["fila-mensagens", tenantId] });
    qc.invalidateQueries({ queryKey: ["auto-indicadores", tenantId] });
  };
  const acao = useMutation({
    mutationFn: async ({ id, tipo }: { id: string; tipo: "retry" | "cancel" }) => {
      const patch =
        tipo === "retry"
          ? { status: "pendente", tentativas: 0, agendado_para: new Date().toISOString() }
          : { status: "cancelado" };
      const { error } = await supabase
        .from("fila_mensagens")
        .update(patch as any)
        .eq("id", id)
        .eq("tenant_id", tenantId);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      toast.success(v.tipo === "retry" ? "Vai tentar de novo" : "Envio cancelado");
      refaz();
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro"),
  });
  const pausar = useMutation({
    mutationFn: async () => {
      const { error } = await salvarEnvio(tenantId, { ...cfg, pausado: !cfg.pausado });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(cfg.pausado ? "Envios retomados" : "Envios pausados");
      qc.invalidateQueries({ queryKey: ["tenant"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro"),
  });

  const fmt = (d: string | null) => {
    if (!d) return "—";
    const dt = new Date(d);
    const hoje = new Date();
    const ontem = new Date(Date.now() - 86400000);
    const hora = dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    if (dt.toDateString() === hoje.toDateString()) return `Hoje ${hora}`;
    if (dt.toDateString() === ontem.toDateString()) return `Ontem ${hora}`;
    return dt.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  };
  const primeiro = (n?: string) => {
    if (!n) return "—";
    const p = n.trim().split(/\s+/);
    return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0];
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          variant={cfg.pausado ? "default" : "outline"}
          className="rounded-lg"
          onClick={() => pausar.mutate()}
          disabled={pausar.isPending}
        >
          {cfg.pausado ? "Retomar envios" : "Pausar envios"}
        </Button>
      </div>
      {cfg.pausado && (
        <div className="rounded-xl border border-[#FEDF89] bg-[#FFFAEB] px-4 py-3 text-sm text-[#93370D]">
          Os envios estão pausados. Nada sai até você retomar.
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 items-start">
        <div className="lg:col-span-2">
          <V2Card
            title="Envios recentes"
            right={<span className="text-xs text-[#667085]">Últimos 100</span>}
          >
            <GridTable
              cols={[
                ["Quando", "110px"],
                ["Cliente", "1fr"],
                ["Mensagem", "1.6fr"],
                ["Estado", "170px"],
              ]}
              empty={isLoading ? "Carregando..." : "Nenhuma mensagem na fila ainda."}
              rows={data.map((m) => {
                const st = STATUS_FILA[m.status] ?? { label: m.status, tone: "gray" as const };
                return {
                  key: m.id,
                  cells: [
                    fmt(m.enviado_em ?? m.agendado_para),
                    primeiro(m.clientes?.nome) !== "—" ? primeiro(m.clientes?.nome) : m.telefone,
                    <span key="m" className="line-clamp-1 text-[#475467]">
                      {m.mensagem}
                    </span>,
                    <span
                      key="s"
                      className="flex flex-wrap items-center gap-x-2 gap-y-1"
                      title={m.erro ?? undefined}
                    >
                      <Pill
                        tone={m.status === "enviado" && m.entrega === "lida" ? "green" : st.tone}
                      >
                        {m.status === "enviado" && m.entrega === "lida"
                          ? "Lida"
                          : m.status === "enviado" && m.entrega === "recebida"
                            ? "Entregue"
                            : st.label}
                      </Pill>
                      {m.erro && (m.status === "erro" || m.status === "pendente") && (
                        <span className="line-clamp-1 max-w-[220px] text-[11px] text-[#B42318]">
                          {m.erro}
                        </span>
                      )}
                      {m.status === "erro" && (
                        <button
                          className="text-xs font-semibold text-[#1A56DB] hover:underline"
                          onClick={() => acao.mutate({ id: m.id, tipo: "retry" })}
                        >
                          Tentar de novo
                        </button>
                      )}
                      {m.status === "pendente" && (
                        <button
                          className="text-xs font-semibold text-[#1A56DB] hover:underline"
                          onClick={() => acao.mutate({ id: m.id, tipo: "cancel" })}
                        >
                          Cancelar
                        </button>
                      )}
                    </span>,
                  ],
                };
              })}
            />
          </V2Card>
        </div>
        <V2Card title="Saúde do envio">
          <dl className="space-y-3 text-sm">
            {(
              [
                [
                  "Número conectado",
                  zapi?.is_active && zapi?.conectado !== false
                    ? zapi?.numero_whatsapp || "Conectado"
                    : zapi?.is_active
                      ? "Desconectado: reconecte"
                      : "Não configurado",
                ],
                ["Na fila agora", `${naFila} mensagens`],
                ["Enviadas hoje", `${enviadasHoje} de ${cfg.limite}`],
                ["Erros em 7 dias", String(errosSemana)],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-[#667085]">{k}</dt>
                <dd className="font-semibold text-[#101828]">{v}</dd>
              </div>
            ))}
          </dl>
          {errosSemana > 0 && (
            <p className="mt-4 rounded-lg bg-[#F6F7F9] p-3 text-[13px] text-[#475467]">
              Erro mais comum: número sem WhatsApp ou conexão fora do ar. Use “Tentar de novo”
              depois de corrigir.
            </p>
          )}
        </V2Card>
      </div>
    </div>
  );
}

function ConexaoWhatsapp({ tenantId }: { tenantId: string }) {
  const qc = useQueryClient();
  const cfg = useEnvioConfig();
  const [f, setF] = useState(cfg);
  useEffect(() => setF(cfg), [cfg.inicio, cfg.fim, cfg.limite, cfg.imin, cfg.imax, cfg.pausado]);
  const { data = [] } = useQuery({
    queryKey: ["zapi-conexoes", tenantId],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("configuracoes_zapi")
        .select(
          "id,numero_whatsapp,is_active,modo,ia_ativa,conectado,status_detalhe,status_checado_em",
        )
        .eq("tenant_id", tenantId);
      return data ?? [];
    },
  });
  const conta = data.find((c: any) => c.is_active) ?? data[0];
  const conectado = !!conta?.is_active && conta?.conectado === true;
  const verificar = useServerFn(verificarConexaoWhatsapp);
  const gerarQr = useServerFn(gerarQrCodeWhatsapp);
  const [qr, setQr] = useState<string | null>(null);
  const checar = useMutation({
    mutationFn: () => verificar(),
    onSuccess: (r: any) => {
      qc.invalidateQueries({ queryKey: ["zapi-conexoes", tenantId] });
      qc.invalidateQueries({ queryKey: ["zapi-numero", tenantId] });
      if (!r.configurado) toast.error("Cadastre a instância Z-API em Lu › Números.");
      else if (r.conectado) {
        setQr(null);
        toast.success("WhatsApp conectado");
      } else toast.error(r.detalhe);
    },
    onError: (e: any) => toast.error(e?.message ?? "Não foi possível verificar"),
  });
  const pedirQr = useMutation({
    mutationFn: () => gerarQr(),
    onSuccess: (r: any) => {
      if (!r.ok) return toast.error(r.motivo);
      if (r.conectado) {
        toast.success("Este número já está conectado");
        return checar.mutate();
      }
      setQr(r.imagem);
    },
    onError: (e: any) => toast.error(e?.message ?? "Não foi possível gerar o QR code"),
  });
  // Com o QR na tela, confere a conexão a cada 6 s e renova o código a cada 40 s
  useEffect(() => {
    if (!qr) return;
    const a = setInterval(() => checar.mutate(), 6000);
    const b = setInterval(() => pedirQr.mutate(), 40000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qr]);
  const salvar = useMutation({
    mutationFn: async () => {
      const { error } = await salvarEnvio(tenantId, f);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Regras de envio salvas");
      qc.invalidateQueries({ queryKey: ["tenant"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao salvar"),
  });
  const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0));
  const campo =
    "h-10 w-20 rounded-lg border border-[#E4E7EC] bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-[#1A56DB]";
  const passos = [
    {
      t: "Número da loja informado",
      d: conta?.numero_whatsapp || "Nenhum número cadastrado",
      ok: !!conta?.numero_whatsapp,
    },
    {
      t: "Ler o QR code",
      d: "No celular da loja: WhatsApp › Aparelhos conectados › Conectar",
      ok: conectado,
    },
    {
      t: "Enviar mensagem de teste",
      d: "Em Automações › Editar, use “Enviar teste para mim”",
      ok: false,
    },
  ];
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 items-start">
      <V2Card
        title="Conexão"
        right={
          <Pill tone={conectado ? "green" : conta?.conectado === false ? "red" : "gray"}>
            {conectado
              ? "Conectado"
              : conta?.conectado === false
                ? "Desconectado"
                : "Não verificado"}
          </Pill>
        }
      >
        <ol className="space-y-3">
          {passos.map((p, i) => (
            <li key={p.t} className="flex gap-3">
              <span
                className={
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold " +
                  (p.ok ? "bg-[#ECFDF3] text-[#027A48]" : "bg-[#F2F4F7] text-[#475467]")
                }
              >
                {p.ok ? "✓" : i + 1}
              </span>
              <div>
                <div className="font-semibold text-[#101828]">{p.t}</div>
                <div className="text-[13px] text-[#667085]">{p.d}</div>
              </div>
            </li>
          ))}
        </ol>
        {conta?.status_detalhe && !conectado && (
          <p className="mt-3 text-[13px] text-[#B42318]">{conta.status_detalhe}</p>
        )}
        {qr && (
          <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-[#E4E7EC] p-4">
            <img src={qr} alt="QR code para conectar o WhatsApp" className="h-56 w-56" />
            <span className="text-xs text-[#667085]">
              No celular da loja: WhatsApp › Aparelhos conectados › Conectar um aparelho
            </span>
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {conta ? (
            <>
              <Button
                variant="outline"
                onClick={() => checar.mutate()}
                disabled={checar.isPending}
                className="rounded-lg"
              >
                {checar.isPending ? "Verificando..." : "Verificar agora"}
              </Button>
              {!conectado && (
                <Button
                  onClick={() => pedirQr.mutate()}
                  disabled={pedirQr.isPending}
                  className="rounded-lg"
                >
                  {pedirQr.isPending ? "Gerando..." : qr ? "Gerar outro QR code" : "Gerar QR code"}
                </Button>
              )}
            </>
          ) : (
            <Link
              to="/app/lubot/numeros"
              className="whitespace-nowrap rounded-lg border border-[#D0D5DD] bg-white px-4 py-2 text-sm font-medium text-[#344054]"
            >
              Cadastrar instância Z-API
            </Link>
          )}
        </div>
      </V2Card>

      <V2Card title="Regras de envio">
        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-[#101828]">Horário permitido</span>
            <span className="flex items-center gap-2">
              <input
                aria-label="Início (hora)"
                className={campo}
                type="number"
                min={0}
                max={23}
                value={f.inicio}
                onChange={(e) => setF({ ...f, inicio: num(e.target.value) })}
              />
              às
              <input
                aria-label="Fim (hora)"
                className={campo}
                type="number"
                min={1}
                max={24}
                value={f.fim}
                onChange={(e) => setF({ ...f, fim: num(e.target.value) })}
              />
              h
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-[#101828]">Limite por dia</span>
            <span className="flex items-center gap-2">
              <input
                aria-label="Limite por dia"
                className={campo}
                type="number"
                min={1}
                max={1000}
                value={f.limite}
                onChange={(e) => setF({ ...f, limite: num(e.target.value) })}
              />
              mensagens
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-[#101828]">Intervalo entre mensagens</span>
            <span className="flex items-center gap-2">
              <input
                aria-label="Intervalo mínimo (s)"
                className={campo}
                type="number"
                min={0}
                value={f.imin}
                onChange={(e) => setF({ ...f, imin: num(e.target.value) })}
              />
              a
              <input
                aria-label="Intervalo máximo (s)"
                className={campo}
                type="number"
                min={0}
                max={600}
                value={f.imax}
                onChange={(e) => setF({ ...f, imax: num(e.target.value) })}
              />
              segundos
            </span>
          </div>
          <p className="rounded-lg bg-[#F6F7F9] p-3 text-[13px] text-[#475467]">
            Intervalos e limites protegem o número da loja contra bloqueio.
          </p>
          <div className="flex justify-end">
            <Button
              onClick={() => salvar.mutate()}
              disabled={salvar.isPending}
              className="rounded-lg bg-[#1A56DB] hover:bg-[#1A44B4]"
            >
              {salvar.isPending ? "Salvando..." : "Salvar regras"}
            </Button>
          </div>
        </div>
      </V2Card>
    </div>
  );
}
