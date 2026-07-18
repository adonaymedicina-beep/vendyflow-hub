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
import {
  ArrowRightLeft,
  Plus,
  Search,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Transferências</h1>
        </div>
        <Button
          onClick={() => setIsTransferModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100"
        >
          <Plus className="w-5 h-5" /> Nova Transferência
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-sm bg-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Em Trânsito
              </span>
              <Clock className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {transferencias?.filter((t) => t.status === "enviado").length || 0}
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Concluídas (Mês)
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {transferencias?.filter((t) => t.status === "concluido").length || 0}
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Total Transferido
              </span>
              <ArrowRightLeft className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {transferencias?.reduce((acc, t) => acc + (t.quantidade || 0), 0) || 0} un
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <CardHeader className="p-8 pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-400">
              Histórico de Movimentações
            </CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar produto..."
                className="pl-9 h-10 bg-slate-50 border-none rounded-xl text-xs font-bold"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-8 py-4 font-black text-[10px] uppercase text-slate-400">
                    Data
                  </th>
                  <th className="px-8 py-4 font-black text-[10px] uppercase text-slate-400">
                    Produto
                  </th>
                  <th className="px-8 py-4 font-black text-[10px] uppercase text-slate-400">
                    Origem → Destino
                  </th>
                  <th className="px-8 py-4 font-black text-[10px] uppercase text-slate-400">Qtd</th>
                  <th className="px-8 py-4 font-black text-[10px] uppercase text-slate-400">
                    Status
                  </th>
                  <th className="px-8 py-4 font-black text-[10px] uppercase text-slate-400">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {transferencias?.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-8 py-4 text-xs font-bold text-slate-500">
                      {new Date(t.created_at || "").toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-8 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-slate-900">
                          {(t.produto as any)?.nome}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          ID: {t.id.slice(0, 8)}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-4">
                      <div className="flex items-center gap-2 text-xs font-black text-slate-600">
                        <span className="bg-slate-100 px-2 py-1 rounded-lg">
                          {(t.loja_origem as any)?.nome}
                        </span>
                        <ArrowRight className="w-3 h-3 text-slate-300" />
                        <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded-lg">
                          {(t.loja_destino as any)?.nome}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-4">
                      <span className="text-sm font-black text-slate-900">{t.quantidade} un</span>
                    </td>
                    <td className="px-8 py-4">
                      <Badge
                        className={cn(
                          "font-black text-[9px] uppercase tracking-widest px-2 py-0.5 border-none",
                          t.status === "concluido"
                            ? "bg-emerald-100 text-emerald-600"
                            : t.status === "enviado"
                              ? "bg-blue-100 text-blue-600"
                              : "bg-slate-100 text-slate-500",
                        )}
                      >
                        {t.status}
                      </Badge>
                    </td>
                    <td className="px-8 py-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="font-black text-blue-600"
                        onClick={() => setDetalheTransferencia(t)}
                      >
                        Ver Detalhes
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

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
