/**
 * VENDY360-DOC — Configurações — Cancelamento
 * Arquivo: src/routes/app/configuracoes.cancelamento.tsx
 *
 * Regras de cancelamento de venda e motivos.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { PageHeader, V2Card } from "@/components/layout/v2";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, XCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/configuracoes/cancelamento")({
  component: CancelamentoPage,
});

const MOTIVOS = [
  "Muito caro",
  "Não estou usando",
  "Faltam funcionalidades",
  "Encontrei alternativa",
  "Fechando a loja",
  "Outro",
];

function CancelamentoPage() {
  const { tenantId } = useTenant();
  const { user } = useAuth();
  const [pedidos, setPedidos] = useState<any[]>([]);
  const [motivo, setMotivo] = useState("");
  const [feedback, setFeedback] = useState("");

  async function load() {
    if (!tenantId) return;
    const { data } = await supabase
      .from("cancellation_requests")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false });
    setPedidos(data || []);
  }
  useEffect(() => {
    load();
  }, [tenantId]);

  async function solicitar() {
    if (!tenantId || !user || !motivo) return toast.error("Selecione um motivo");
    const { error } = await supabase
      .from("cancellation_requests")
      .insert({ tenant_id: tenantId, solicitado_por: user.id, motivo, feedback });
    if (error) return toast.error(error.message);
    toast.success("Solicitação enviada. Nossa equipe entrará em contato.");
    setMotivo("");
    setFeedback("");
    load();
  }

  const temPendente = pedidos.some((p) => p.status === "pendente");

  const [mostrarCancelar, setMostrarCancelar] = useState(false);
  const assinatura = useQuery({
    queryKey: ["assinatura-atual", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const [t, sub] = await Promise.all([
        supabase.from("tenants").select("plan, trial_ends_at").eq("id", tenantId!).maybeSingle(),
        supabase
          .from("subscriptions")
          .select("plan, status, price_cents, current_period_end, billing_cycle, discount_pct")
          .eq("tenant_id", tenantId!)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);
      return { tenant: t.data, sub: sub.data };
    },
  });
  const planoAtual = String(assinatura.data?.sub?.plan ?? assinatura.data?.tenant?.plan ?? "");
  const PLANOS = [
    {
      id: "starter",
      nome: "Starter",
      preco: "R$ 129,90",
      itens: ["1 loja", "PDV, estoque e clientes", "Notas fiscais e mensagens"],
    },
    {
      id: "profissional",
      nome: "Profissional",
      preco: "R$ 249,90",
      itens: ["1 loja", "WhatsApp próprio da loja", "Lu e automações"],
    },
    {
      id: "empresarial",
      nome: "Empresarial",
      preco: "R$ 399,90",
      itens: ["Várias lojas na mesma conta", "Tudo do Profissional", "Visão da rede"],
    },
  ];
  const sub = assinatura.data?.sub;
  const proxima = sub?.current_period_end
    ? new Date(sub.current_period_end).toLocaleDateString("pt-BR")
    : assinatura.data?.tenant?.trial_ends_at
      ? `fim do teste em ${new Date(assinatura.data.tenant.trial_ends_at).toLocaleDateString("pt-BR")}`
      : "—";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Assinatura"
        sub="Seu plano e as cobranças, sem letra miúda."
        actions={
          <Link
            to="/checkout"
            search={{ plano: planoAtual || "profissional", ciclo: undefined } as never}
            className="inline-flex h-10 items-center rounded-lg bg-[#1A56DB] px-4 text-sm font-semibold text-white hover:bg-[#1A44B4]"
          >
            Trocar de plano
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        {PLANOS.map((pl) => {
          const atual = pl.id === planoAtual;
          return (
            <div
              key={pl.id}
              className={`rounded-xl bg-white p-5 ${atual ? "border-2 border-[#1A56DB]" : "border border-[#E4E7EC]"}`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-semibold text-[#101828]">{pl.nome}</span>
                {atual && (
                  <span className="rounded-full bg-[#EEF3FF] px-2 py-0.5 text-xs font-medium text-[#1A44B4]">
                    Seu plano
                  </span>
                )}
              </div>
              <div className="mb-3 text-[26px] font-semibold text-[#101828]">
                {pl.preco}
                <span className="text-sm font-normal text-[#667085]">/mês</span>
              </div>
              <ul className="space-y-1.5 text-sm text-[#475467]">
                {pl.itens.map((i) => (
                  <li key={i}>✓ {i}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <V2Card title="Pagamento">
        {[
          [
            "Próxima cobrança",
            sub?.price_cents
              ? `${proxima} · ${(sub.price_cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`
              : proxima,
          ],
          ["Ciclo", sub?.billing_cycle === "anual" ? "Anual" : "Mensal"],
          ["Plano anual", "20% de desconto"],
        ].map(([k, v]) => (
          <div
            key={k}
            className="flex items-center justify-between border-b border-[#EAECF0] py-3 text-sm last:border-0"
          >
            <span className="text-[#475467]">{k}</span>
            <span className="font-semibold text-[#101828]">{v}</span>
          </div>
        ))}
      </V2Card>

      <div className="text-sm">
        <button
          className="text-[#667085] underline hover:text-[#B42318]"
          onClick={() => setMostrarCancelar((v) => !v)}
        >
          {mostrarCancelar || temPendente ? "Ocultar cancelamento" : "Cancelar assinatura"}
        </button>
      </div>

      {(mostrarCancelar || temPendente) && (
        <div className="space-y-5 max-w-3xl">
          <Alert>
            <AlertTriangle className="w-4 h-4" />
            <AlertTitle>Antes de cancelar</AlertTitle>
            <AlertDescription>
              Ao cancelar, seus dados ficam disponíveis por 30 dias para exportação. Após esse
              período, são apagados em definitivo.
            </AlertDescription>
          </Alert>

          {!temPendente && (
            <Card>
              <CardHeader>
                <CardTitle>Nova solicitação</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Motivo principal *</Label>
                  <Select value={motivo} onValueChange={setMotivo}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {MOTIVOS.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Conte mais (opcional)</Label>
                  <Textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="O que poderíamos ter feito melhor?"
                    rows={4}
                  />
                </div>
                <Button variant="destructive" onClick={solicitar}>
                  Enviar solicitação de cancelamento
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Histórico</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pedidos.map((p) => (
                <div
                  key={p.id}
                  className="flex items-start justify-between border-b pb-3 last:border-0"
                >
                  <div>
                    <p className="font-bold">{p.motivo}</p>
                    {p.feedback && <p className="text-sm text-slate-500 mt-1">{p.feedback}</p>}
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(p.created_at).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <Badge
                    variant={
                      p.status === "pendente"
                        ? "secondary"
                        : p.status === "aprovado"
                          ? "destructive"
                          : "outline"
                    }
                  >
                    {p.status}
                  </Badge>
                </div>
              ))}
              {pedidos.length === 0 && (
                <p className="text-slate-400 text-center py-4">Nenhuma solicitação registrada</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
