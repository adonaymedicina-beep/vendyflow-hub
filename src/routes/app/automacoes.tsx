/**
 * VENDY360-DOC — Automações de Mensagem
 * Arquivo: src/routes/app/automacoes.tsx
 *
 * Editor de templates de mensagens automáticas (WhatsApp).
 * Acesso restrito a admin/gerente/owner via tenant_members.role.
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

const TIPO_META: Record<
  string,
  { label: string; icon: typeof IconMessage; vars: string[] }
> = {
  aniversario: { label: "Aniversário", icon: IconCake, vars: ["{nome}"] },
  boas_vindas: { label: "Boas-vindas (1ª compra)", icon: IconHeart, vars: ["{nome}"] },
  agradecimento_compra: {
    label: "Agradecimento pós-compra",
    icon: IconShoppingBag,
    vars: ["{nome}", "{vendedora}"],
  },
  pos_venda_3: { label: "Pós-venda — 3 dias", icon: IconClock, vars: ["{nome}"] },
  pos_venda_15: { label: "Pós-venda — 15 dias", icon: IconClock, vars: ["{nome}"] },
  pos_venda_30: { label: "Pós-venda — 30 dias", icon: IconClock, vars: ["{nome}"] },
  pos_venda_45: { label: "Pós-venda — 45 dias", icon: IconClock, vars: ["{nome}"] },
  pos_venda_60: { label: "Pós-venda — 60 dias", icon: IconClock, vars: ["{nome}"] },
  pos_venda_90: { label: "Pós-venda — 90 dias", icon: IconClock, vars: ["{nome}"] },
  reativacao: { label: "Reativação de cliente inativo", icon: IconRefresh, vars: ["{nome}"] },
  vip: { label: "Cliente atingiu status VIP", icon: IconCrown, vars: ["{nome}"] },
  nps: { label: "Convite NPS (2 dias após compra)", icon: IconStar, vars: ["{nome}", "{link_nps}"] },
  csat: { label: "CSAT pós-atendimento", icon: IconMoodHappy, vars: ["{nome}", "{vendedora}", "{link}"] },
};

function metaFor(tipo: string) {
  return TIPO_META[tipo] ?? { label: tipo, icon: IconMessage, vars: ["{nome}"] };
}

function preview(text: string) {
  return text
    .replaceAll("{nome}", "Maria")
    .replaceAll("{vendedora}", "Juliana")
    .replaceAll("{link}", "vendy360.com.br/csat/abc123")
    .replaceAll("{link_nps}", "vendy360.com.br/nps/abc123");
}

function AutomacoesPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { tenantId } = useTenant();

  // Guard: apenas admin/owner/gerente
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

  const allowed = role === "admin" || role === "owner" || role === "gerente" || role === "manager";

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
        .eq("tenant_id", tenantId!)
        .order("gatilho");
      if (error) throw error;
      return (data ?? []) as Automacao[];
    },
  });

  return (
    <div className="space-y-4" style={{ fontFamily: "Inter, sans-serif" }}>
      {/* Cabeçalho */}
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "#EEEDFE" }}
        >
          <IconRobot size={22} style={{ color: "#4F3EF5" }} />
        </div>
        <div className="flex-1">
          <h1 className="font-semibold" style={{ fontSize: 18 }}>
            Automações de Mensagem
          </h1>
          <p className="text-muted-foreground" style={{ fontSize: 13 }}>
            Ative, desative e personalize as mensagens automáticas enviadas aos seus clientes via WhatsApp.
          </p>
          <p className="mt-1" style={{ fontSize: 12, color: "#888" }}>
            Use <code className="px-1 rounded" style={{ background: "#EEEDFE" }}>{"{nome}"}</code> para inserir o nome da cliente automaticamente.
          </p>
        </div>
      </div>

      {/* Banner informativo */}
      <div
        className="flex items-start gap-2 rounded-xl px-3 py-2.5"
        style={{ background: "#EEF6FF", border: "1px solid #BFDBFE", color: "#1D4ED8" }}
      >
        <IconInfoCircle size={18} className="shrink-0 mt-0.5" />
        <p style={{ fontSize: 12 }}>
          As mensagens são geradas automaticamente pelo sistema e ficam registradas no histórico do cliente, prontas para envio via WhatsApp.
        </p>
      </div>

      {/* Conteúdo */}
      {isLoading || !allowed ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : !lista || lista.length === 0 ? (
        <div
          className="rounded-xl p-10 text-center"
          style={{ border: "0.5px solid var(--border)", fontSize: 13, color: "#888" }}
        >
          Nenhuma automação configurada
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {lista.map((a) => (
            <AutomacaoCard key={a.id} automacao={a} tenantId={tenantId!} />
          ))}
        </div>
      )}
    </div>
  );
}

function AutomacaoCard({ automacao, tenantId }: { automacao: Automacao; tenantId: string }) {
  const qc = useQueryClient();
  const meta = metaFor(automacao.gatilho);
  const Icon = meta.icon;
  const [ativo, setAtivo] = useState(automacao.ativa);
  const [template, setTemplate] = useState(automacao.mensagem ?? "");

  const dirty = ativo !== automacao.ativa || template !== (automacao.mensagem ?? "");

  const mutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("automacoes")
        .update({ ativa: ativo, mensagem: template })
        .eq("id", automacao.id)
        .eq("tenant_id", tenantId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Automação salva com sucesso");
      qc.invalidateQueries({ queryKey: ["automacoes", tenantId] });
    },
    onError: () => toast.error("Erro ao salvar. Tente novamente."),
  });

  const previewText = useMemo(() => preview(template), [template]);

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
            {meta.label}
          </div>
        </div>
        <Switch checked={ativo} onCheckedChange={setAtivo} />
      </div>

      <Textarea
        value={template}
        onChange={(e) => setTemplate(e.target.value)}
        placeholder="Digite a mensagem automática..."
        className="resize-y"
        style={{ minHeight: 80, fontSize: 13 }}
      />

      <p style={{ fontSize: 11, color: "#888" }}>
        Variáveis disponíveis: {meta.vars.join(", ")}
      </p>

      {automacao.gatilho === "csat" && (
        <div
          className="rounded-lg p-2.5 whitespace-pre-wrap"
          style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", fontSize: 12 }}
        >
          {previewText || <span style={{ color: "#888" }}>Pré-visualização aparecerá aqui</span>}
        </div>
      )}

      <div className="flex justify-end">
        <Button
          onClick={() => mutation.mutate()}
          disabled={!dirty || mutation.isPending}
          className="gap-1.5"
          style={{ background: "#4F3EF5", color: "#fff", borderRadius: 8, padding: "6px 16px", fontSize: 13 }}
        >
          <IconDeviceFloppy size={16} />
          {mutation.isPending ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </div>
  );
}
