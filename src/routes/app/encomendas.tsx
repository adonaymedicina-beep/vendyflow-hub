/**
 * VENDY360-DOC — Encomendas / Pré-vendas
 * Arquivo: src/routes/app/encomendas.tsx
 *
 * Gestão de pedidos sob encomenda e separação.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Package, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/app/encomendas")({
  component: EncomendasPage,
});

type Encomenda = {
  id: string;
  status: string;
  total_estimado: number | null;
  prazo_entrega: string | null;
  created_at: string;
  detalhes: any;
  cliente_id: string;
  clientes: { nome: string | null; telefone: string | null } | null;
};

const STATUS_OPTIONS = ["pendente", "confirmada", "entregue", "cancelada"] as const;
type Status = (typeof STATUS_OPTIONS)[number];
const STATUS_LABEL: Record<Status, string> = {
  pendente: "Pendente",
  confirmada: "Confirmada",
  entregue: "Entregue",
  cancelada: "Cancelada",
};
const STATUS_CLASS: Record<Status, string> = {
  pendente: "bg-amber-100 text-amber-700",
  confirmada: "bg-blue-100 text-blue-700",
  entregue: "bg-green-100 text-green-700",
  cancelada: "bg-slate-200 text-slate-600",
};

function EncomendasPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<Status>("pendente");
  const [open, setOpen] = useState(false);

  const encomendas = useQuery({
    queryKey: ["encomendas", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("encomendas")
        .select(
          "id, status, total_estimado, prazo_entrega, created_at, detalhes, cliente_id, clientes(nome, telefone)",
        )
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Encomenda[];
    },
    enabled: !!tenantId,
  });

  const clientes = useQuery({
    queryKey: ["clientes-select", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data } = await supabase
        .from("clientes")
        .select("id, nome")
        .eq("tenant_id", tenantId)
        .order("nome");
      return data ?? [];
    },
    enabled: !!tenantId,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const { error } = await supabase.from("encomendas").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Status atualizado");
      qc.invalidateQueries({ queryKey: ["encomendas", tenantId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro"),
  });

  const filtradas = (encomendas.data ?? []).filter((e) => e.status === filtro);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Encomendas</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full font-black">
              <Plus className="w-4 h-4 mr-1" /> Nova encomenda
            </Button>
          </DialogTrigger>
          <NovaEncomendaDialog
            tenantId={tenantId}
            clientes={clientes.data ?? []}
            onSuccess={() => {
              setOpen(false);
              qc.invalidateQueries({ queryKey: ["encomendas", tenantId] });
            }}
          />
        </Dialog>
      </div>

      <Tabs value={filtro} onValueChange={(v) => setFiltro(v as Status)}>
        <TabsList className="bg-white border rounded-full">
          {STATUS_OPTIONS.map((s) => (
            <TabsTrigger key={s} value={s} className="rounded-full font-black">
              {STATUS_LABEL[s]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {encomendas.isLoading ? (
        <p className="text-slate-400 font-bold">Carregando...</p>
      ) : filtradas.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-dashed text-center">
          <Package className="w-12 h-12 mx-auto text-slate-300 mb-2" />
          <p className="font-black text-slate-500">
            Nenhuma encomenda {STATUS_LABEL[filtro].toLowerCase()}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtradas.map((e) => (
            <div
              key={e.id}
              className="bg-white p-4 rounded-2xl border flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="font-black truncate">{e.clientes?.nome ?? "Cliente"}</div>
                <div className="text-xs font-bold text-slate-500">
                  {e.detalhes?.observacoes
                    ? String(e.detalhes.observacoes).slice(0, 80)
                    : "Sem observações"}
                </div>
                <div className="text-xs font-bold text-slate-400 mt-1">
                  {e.prazo_entrega
                    ? `Prazo: ${new Date(e.prazo_entrega).toLocaleDateString("pt-BR")}`
                    : ""}
                  {e.total_estimado ? ` · R$ ${(e.total_estimado / 100).toFixed(2)}` : ""}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge
                  className={`${STATUS_CLASS[e.status as Status] ?? "bg-slate-100"} font-black`}
                >
                  {STATUS_LABEL[e.status as Status] ?? e.status}
                </Badge>
                <Select
                  value={e.status}
                  onValueChange={(v) => updateStatus.mutate({ id: e.id, status: v as Status })}
                >
                  <SelectTrigger className="w-[140px] h-8 text-xs font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NovaEncomendaDialog({
  tenantId,
  clientes,
  onSuccess,
}: {
  tenantId: string | undefined;
  clientes: { id: string; nome: string | null }[];
  onSuccess: () => void;
}) {
  const [clienteId, setClienteId] = useState("");
  const [valorSinal, setValorSinal] = useState("");
  const [valorTotal, setValorTotal] = useState("");
  const [prazo, setPrazo] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [saving, setSaving] = useState(false);

  async function salvar() {
    if (!tenantId || !clienteId || !observacoes.trim()) {
      toast.error("Preencha cliente e descrição");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("encomendas").insert({
      tenant_id: tenantId,
      cliente_id: clienteId,
      status: "pendente",
      total_estimado: valorTotal ? Math.round(parseFloat(valorTotal) * 100) : null,
      prazo_entrega: prazo ? new Date(prazo).toISOString() : null,
      detalhes: {
        observacoes: observacoes.trim(),
        valor_sinal: valorSinal ? Math.round(parseFloat(valorSinal) * 100) : 0,
      },
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Encomenda criada");
    setClienteId("");
    setValorSinal("");
    setValorTotal("");
    setPrazo("");
    setObservacoes("");
    onSuccess();
  }

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle className="font-black text-2xl">Nova encomenda</DialogTitle>
      </DialogHeader>
      <div className="space-y-3 pt-2">
        <div>
          <Label className="font-bold">Cliente</Label>
          <Select value={clienteId} onValueChange={setClienteId}>
            <SelectTrigger>
              <SelectValue placeholder="Selecionar cliente" />
            </SelectTrigger>
            <SelectContent>
              {clientes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nome ?? "Sem nome"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="font-bold">Descrição do pedido</Label>
          <Textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value.slice(0, 1000))}
            placeholder="O que o cliente deseja encomendar?"
            maxLength={1000}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="font-bold">Valor total (R$)</Label>
            <Input
              type="number"
              step="0.01"
              value={valorTotal}
              onChange={(e) => setValorTotal(e.target.value)}
            />
          </div>
          <div>
            <Label className="font-bold">Sinal (R$)</Label>
            <Input
              type="number"
              step="0.01"
              value={valorSinal}
              onChange={(e) => setValorSinal(e.target.value)}
            />
          </div>
        </div>
        <div>
          <Label className="font-bold">Prazo de entrega</Label>
          <Input type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
        </div>
        <Button onClick={salvar} disabled={saving} className="w-full font-black rounded-full">
          {saving ? "Salvando..." : "Criar encomenda"}
        </Button>
      </div>
    </DialogContent>
  );
}
