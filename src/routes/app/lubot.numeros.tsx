/**
 * VENDY360-DOC — Lu IconRobot — Números
 * Arquivo: src/routes/app/lubot.numeros.tsx
 *
 * Gerenciamento de instâncias/números WhatsApp conectados.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listarInstancias,
  toggleIaInstancia,
  atualizarModoInstancia,
} from "@/lib/lubot/instances.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { IconCopy, IconRobot, IconPhone, IconBuildingStore, IconWebhook } from "@tabler/icons-react";
import { toast } from "sonner";
import { PlanGate } from "@/components/PlanGate";

export const Route = createFileRoute("/app/lubot/numeros")({
  component: () => (
    <PlanGate feature="lubot_vendas_wpp" featureName="Números WhatsApp + IA">
      <NumerosPage />
    </PlanGate>
  ),
});

function NumerosPage() {
  const qc = useQueryClient();
  const fetchInstancias = useServerFn(listarInstancias);
  const fnToggle = useServerFn(toggleIaInstancia);
  const fnModo = useServerFn(atualizarModoInstancia);

  const { data: instancias = [], isLoading } = useQuery({
    queryKey: ["lubot-instancias"],
    queryFn: () => fetchInstancias(),
  });

  const toggle = useMutation({
    mutationFn: (vars: { id: string; ia_ativa: boolean }) => fnToggle({ data: vars }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["lubot-instancias"] }),
  });
  const modoM = useMutation({
    mutationFn: (vars: { id: string; modo: "vendas" | "atendimento" | "ambos" }) =>
      fnModo({ data: vars }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["lubot-instancias"] }),
  });

  const copy = (txt: string) => {
    navigator.clipboard.writeText(txt);
    toast.success("Copiado!");
  };

  return (
    <div className="p-6 space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-3">
          <IconRobot className="text-blue-600" size={32} /> Números WhatsApp · IA
        </h1>
        <p className="text-slate-500 text-sm font-semibold mt-1">
          Cada loja pode ter seu próprio número com IA atendendo separadamente.
        </p>
      </header>

      {isLoading && <p className="text-sm text-slate-500">Carregando...</p>}

      {!isLoading && instancias.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            Nenhuma instância Z-API configurada. Configure em <b>Configurações → Integrações</b>.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {instancias.map((inst: any) => (
          <Card key={inst.id} className="border-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <IconBuildingStore className="text-blue-600" size={16} />
                {inst.loja_nome || "Sem loja vinculada"}
              </CardTitle>
              <Badge variant={inst.is_active ? "default" : "secondary"}>
                {inst.is_active ? "Conectado" : "Offline"}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                    <IconPhone className="inline mr-1" size={12} /> Número
                  </label>
                  <p className="text-sm font-semibold">{inst.numero_whatsapp || "—"}</p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                    Instance ID
                  </label>
                  <p className="text-xs font-mono text-slate-600">{inst.instance_id}</p>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50">
                <div>
                  <p className="text-sm font-semibold">IA Lu-IconRobot ativa</p>
                  <p className="text-xs text-slate-500">Responde automaticamente neste número</p>
                </div>
                <Switch
                  checked={inst.ia_ativa}
                  onCheckedChange={(v) => toggle.mutate({ id: inst.id, ia_ativa: v })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  Modo de operação
                </label>
                <Select
                  value={inst.modo}
                  onValueChange={(v) =>
                    modoM.mutate({ id: inst.id, modo: v as any })
                  }
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ambos">Vendas + Atendimento</SelectItem>
                    <SelectItem value="vendas">Apenas Vendas</SelectItem>
                    <SelectItem value="atendimento">Apenas Atendimento</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  <IconWebhook className="inline mr-1" size={12} /> IconWebhook (cole na Z-API)
                </label>
                <div className="flex gap-2">
                  <Input value={inst.webhook_url} readOnly className="font-mono text-xs" />
                  <Button size="icon" variant="outline" onClick={() => copy(inst.webhook_url)}>
                    <IconCopy size={16} />
                  </Button>
                </div>
                <p className="text-xs text-slate-400">
                  Na Z-API, configure este URL em <b>IconWebhook → Ao receber mensagem</b>.
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
