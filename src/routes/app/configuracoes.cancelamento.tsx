/**
 * VENDY360-DOC — Configurações — Cancelamento
 * Arquivo: src/routes/app/configuracoes.cancelamento.tsx
 *
 * Regras de cancelamento de venda e motivos.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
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

  return (
    <div className="p-8 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-black flex items-center gap-3">
          <XCircle className="w-8 h-8 text-red-500" /> Cancelar Assinatura
        </h1>
        <p className="text-slate-500 text-sm">
          Sentimos muito que esteja pensando em sair. Conte o motivo para podermos melhorar.
        </p>
      </div>

      <Alert>
        <AlertTriangle className="w-4 h-4" />
        <AlertTitle>Antes de cancelar</AlertTitle>
        <AlertDescription>
          Ao cancelar, seus dados ficam disponíveis por 30 dias para exportação. Após esse período,
          são apagados em definitivo.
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
  );
}
