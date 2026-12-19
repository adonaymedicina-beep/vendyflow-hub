/**
 * VENDY360-DOC — Transferências entre Lojas
 * Arquivo: src/routes/app/estoque/transferencias.tsx
 *
 * Movimentação de produtos entre filiais do tenant.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { ArrowRightLeft, Plus, Search, ArrowRight, AlertCircle } from "lucide-react";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GridTable, Pill, V2Card } from "@/components/layout/v2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PlanGate } from "@/components/PlanGate";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useMultiLojaStore } from "@/hooks/use-multi-loja";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/app/estoque/transferencias")({
  component: TransferenciasEstoque,
});

function TransferenciasEstoque() {
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [detalheTransferencia, setDetalheTransferencia] = useState<any | null>(null);
  const { tenantId } = useTenant();
  const queryClient = useQueryClient();

  const { data: transferencias, isLoading } = useQuery({
    queryKey: ["transferencias-estoque", tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("transferencias_estoque")
        .select(
          `
          *,
          loja_origem:lojas!loja_origem_id(nome),
          loja_destino:lojas!loja_destino_id(nome),
          produto:produtos(nome)
        `,
        )
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  return (
    <PlanGate feature="multi_loja" featureName="Multi-loja">
      <div className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1>Transferências</h1>
            <p className="text-sm text-[#475467]">
              Mande peças de uma loja para outra sem perder o rastro.
            </p>
          </div>
          <Button
            onClick={() => setIsTransferModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100"
          >
            <Plus className="w-5 h-5" /> Nova Transferência
          </Button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] items-start">
          <V2Card title="Transferências entre lojas" right="Últimos registros">
            <GridTable
              cols={[
                ["Data", "80px"],
                ["Produto", "1.2fr"],
                ["De → Para", "1.4fr"],
                ["Peças", "70px"],
                ["Situação", "110px"],
                ["", "80px"],
              ]}
              empty="Nenhuma transferência registrada."
              rows={(transferencias ?? []).map((t) => ({
                key: t.id,
                cells: [
                  <span>{new Date(t.created_at || "").toLocaleDateString("pt-BR")}</span>,
                  <span className="font-semibold text-[#101828]">{(t.produto as any)?.nome}</span>,
                  <span>
                    {(t.loja_origem as any)?.nome} → {(t.loja_destino as any)?.nome}
                  </span>,
                  <span>{t.quantidade}</span>,
                  t.status === "concluido" ? (
                    <Pill tone="green">Recebida</Pill>
                  ) : t.status === "enviado" ? (
                    <Pill tone="blue">A caminho</Pill>
                  ) : (
                    <Pill tone="gray">{t.status}</Pill>
                  ),
                  <button
                    className="text-sm font-semibold text-[#1A56DB] hover:underline"
                    onClick={() => setDetalheTransferencia(t)}
                  >
                    Detalhes
                  </button>,
                ],
              }))}
            />
          </V2Card>
          <V2Card title="Nova transferência">
            <div className="space-y-3 text-sm text-[#475467]">
              <p>
                Já enviadas:{" "}
                <b className="text-[#101828]">
                  {transferencias?.reduce((acc, t) => acc + (t.quantidade || 0), 0) || 0} peças
                </b>{" "}
                no total.
              </p>
              <div className="rounded-lg bg-[#EEF3FF] px-3 py-2 text-[#1A44B4]">
                A transferência registra o pedido entre lojas. Ajuste o estoque na origem e no
                destino após a movimentação física.
              </div>
              <Button
                onClick={() => setIsTransferModalOpen(true)}
                className="w-full bg-[#1A56DB] hover:bg-[#1A44B4] text-white font-semibold"
              >
                Enviar
              </Button>
            </div>
          </V2Card>
        </div>

        <TransferModal
          open={isTransferModalOpen}
          onOpenChange={setIsTransferModalOpen}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ["transferencias-estoque"] })}
        />

        <Dialog
          open={!!detalheTransferencia}
          onOpenChange={(o) => !o && setDetalheTransferencia(null)}
        >
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Detalhes da transferência</DialogTitle>
              <DialogDescription>
                {detalheTransferencia ? `ID ${String(detalheTransferencia.id).slice(0, 8)}` : ""}
              </DialogDescription>
            </DialogHeader>
            {detalheTransferencia && (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-500">Produto</span>
                  <span className="font-semibold">
                    {(detalheTransferencia.produto as any)?.nome ?? "—"}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-500">Origem</span>
                  <span className="font-semibold">
                    {(detalheTransferencia.loja_origem as any)?.nome ?? "—"}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-500">Destino</span>
                  <span className="font-semibold">
                    {(detalheTransferencia.loja_destino as any)?.nome ?? "—"}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-500">Quantidade</span>
                  <span className="font-semibold">{detalheTransferencia.quantidade} un</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-500">Status</span>
                  <Badge className="font-black text-[9px] uppercase tracking-widest px-2 py-0.5 border-none bg-slate-100 text-slate-600">
                    {detalheTransferencia.status}
                  </Badge>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-500">Criada em</span>
                  <span className="font-semibold">
                    {detalheTransferencia.created_at
                      ? new Date(detalheTransferencia.created_at).toLocaleString("pt-BR")
                      : "—"}
                  </span>
                </div>
                {detalheTransferencia.data_recebimento && (
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-slate-500">Recebida em</span>
                    <span className="font-semibold">
                      {new Date(detalheTransferencia.data_recebimento).toLocaleString("pt-BR")}
                    </span>
                  </div>
                )}
                {detalheTransferencia.observacoes && (
                  <div className="pt-1">
                    <div className="text-slate-500 mb-1">Observações</div>
                    <div className="rounded-md bg-slate-50 p-2 text-slate-700">
                      {detalheTransferencia.observacoes}
                    </div>
                  </div>
                )}
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setDetalheTransferencia(null)}>
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PlanGate>
  );
}

function TransferModal({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const { tenantId } = useTenant();
  const [loading, setLoading] = useState(false);
  const [lojaOrigem, setLojaOrigem] = useState("");
  const [lojaDestino, setLojaDestino] = useState("");
  const [produtoId, setProdutoId] = useState("");
  const [quantidade, setQuantidade] = useState("");

  const { data: lojas } = useQuery({
    queryKey: ["lojas-transfer", tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lojas")
        .select("*")
        .eq("tenant_id", tenantId as string)
        .eq("ativa", true);
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  const { data: produtos } = useQuery({
    queryKey: ["produtos-transfer", tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("*")
        .eq("tenant_id", tenantId as string);
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lojaOrigem === lojaDestino) {
      toast.error("Loja de origem e destino devem ser diferentes");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from("transferencias_estoque").insert({
        tenant_id: tenantId as string,
        loja_origem_id: lojaOrigem,
        loja_destino_id: lojaDestino,
        produto_id: produtoId,
        quantidade: parseFloat(quantidade),
        status: "pendente",
      });

      if (error) throw error;

      toast.success("Transferência solicitada!");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[32px] border-none">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black">Nova Transferência</DialogTitle>
          <DialogDescription className="font-bold text-slate-500">
            Mova estoque entre suas unidades cadastradas.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Origem
              </Label>
              <Select onValueChange={setLojaOrigem} required value={lojaOrigem}>
                <SelectTrigger className="h-12 bg-slate-50 border-none font-bold rounded-xl">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {lojas?.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Destino
              </Label>
              <Select onValueChange={setLojaDestino} required value={lojaDestino}>
                <SelectTrigger className="h-12 bg-slate-50 border-none font-bold rounded-xl">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {lojas?.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Produto
            </Label>
            <Select onValueChange={setProdutoId} required value={produtoId}>
              <SelectTrigger className="h-12 bg-slate-50 border-none font-bold rounded-xl">
                <SelectValue placeholder="Selecione o produto" />
              </SelectTrigger>
              <SelectContent>
                {produtos?.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Quantidade
            </Label>
            <Input
              type="number"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              required
              className="h-12 bg-slate-50 border-none font-black text-lg rounded-xl"
            />
          </div>
          <DialogFooter className="pt-4">
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 font-black h-12 rounded-xl"
            >
              Confirmar Transferência
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
