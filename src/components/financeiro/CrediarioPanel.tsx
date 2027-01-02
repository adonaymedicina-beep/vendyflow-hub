/**
 * VENDY360-DOC — Painel Crediário
 * Conteúdo reutilizável de Crediário, usado na página unificada de Recebimentos
 * e na rota legada /app/financeiro/crediario (redirect).
 */

import {
  CreditCard,
  Search,
  Filter,
  MoreVertical,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Plus,
  QrCode,
  FileText,
  Send,
  ExternalLink,
  Check,
  Printer,
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FiltroValorCampos } from "@/components/ui/filtro-valor";
import { dentroDaFaixa, faixaDeValor } from "@/lib/filtro-valor";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { formatBRL } from "@/lib/format";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { traduzirErro } from "@/lib/erros-pt";
import { useServerFn } from "@tanstack/react-start";
import { sendCrediarioCobrancaWhatsapp } from "@/lib/crediario-whatsapp.functions";

export function CrediarioPanel() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [valorMin, setValorMin] = useState("");
  const [valorMax, setValorMax] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [novoRecOpen, setNovoRecOpen] = useState(false);
  const [baixaParcela, setBaixaParcela] = useState<any>(null);
  const [formaBaixa, setFormaBaixa] = useState<string>("dinheiro");
  const { tenantId } = useTenant();

  // Busca a sessão de caixa aberta do tenant (para lançar entrada em dinheiro)
  const { data: sessaoAberta } = useQuery({
    queryKey: ["caixa_sessao_aberta", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("caixa_sessoes")
        .select("id, loja_id")
        .eq("tenant_id", tenantId!)
        .eq("status", "aberto")
        .order("aberto_em", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const { data: parcelas, isLoading } = useQuery({
    queryKey: ["crediario_parcelas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("crediario_parcelas")
        .select(`*, cliente:clientes(nome), venda:vendas(id)`)
        .eq("tenant_id", tenantId!)
        .order("data_vencimento", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  function exportarRelatorio() {
    const header = ["Cliente", "Parcela", "Vencimento", "Valor", "Status"];
    const rows = (parcelas || []).map((p: any) =>
      [
        p.cliente?.nome ?? "—",
        p.numero_parcela,
        p.data_vencimento ? new Date(p.data_vencimento).toLocaleDateString("pt-BR") : "—",
        ((Number(p.valor) || 0) / 100).toFixed(2),
        p.status,
      ].join(";"),
    );
    const csv = [header.join(";"), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crediario-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const baixarParcelaMutation = useMutation({
    mutationFn: async ({ id, forma }: { id: string; forma: string }) => {
      const { data, error } = await supabase.rpc("baixar_parcela_crediario", {
        _parcela_id: id,
        _forma: forma,
        _sessao_id: forma === "dinheiro" ? (sessaoAberta?.id ?? undefined) : undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crediario_parcelas"] });
      queryClient.invalidateQueries({ queryKey: ["lancamentos_financeiros"] });
      queryClient.invalidateQueries({ queryKey: ["caixa_movimentacoes"] });
      toast.success("Parcela baixada e receita registrada no financeiro.");
      setBaixaParcela(null);
    },
    onError: (err) => toast.error(traduzirErro(err)),
  });

  const cobrarWhatsapp = useServerFn(sendCrediarioCobrancaWhatsapp);
  const sendWhatsAppMutation = useMutation({
    mutationFn: async (id: string) => {
      return await cobrarWhatsapp({ data: { parcela_id: id } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crediario_parcelas"] });
      toast.success("Cobrança enviada via WhatsApp.");
    },
    onError: (err) => toast.error(traduzirErro(err)),
  });

  const statusMap = {
    pendente: { label: "Pendente", color: "bg-blue-100 text-blue-600" },
    enviado: { label: "Enviado", color: "bg-amber-100 text-amber-600" },
    pago: { label: "Pago", color: "bg-emerald-100 text-emerald-600" },
    vencido: { label: "Vencido", color: "bg-red-100 text-red-600" },
    cancelado: { label: "Cancelado", color: "bg-slate-100 text-slate-500" },
  };

  const filteredParcelas = parcelas?.filter((p: any) => {
    const matchesSearch = p.cliente?.nome?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter ? p.status === statusFilter : true;
    return (
      matchesSearch &&
      matchesStatus &&
      dentroDaFaixa(Number(p.valor), faixaDeValor(valorMin, valorMax))
    );
  });

  const totals = filteredParcelas?.reduce(
    (acc: any, curr: any) => {
      const valor = Number(curr.valor);
      if (curr.status === "pago") acc.recebido += valor;
      else if (curr.status === "vencido") acc.vencido += valor;
      else if (curr.status !== "cancelado") acc.aReceber += valor;
      return acc;
    },
    { aReceber: 0, recebido: 0, vencido: 0 },
  ) || { aReceber: 0, recebido: 0, vencido: 0 };

  const brl = (cents: number) => formatBRL(cents);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black tracking-tight text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-600" /> Crediário (Carnê interno)
          </h2>
          <p className="text-slate-500 font-bold text-xs">
            Parcelas internas, cobrança Lu-Bot e gestão de inadimplência
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="font-black h-11 rounded-xl border-slate-200"
            onClick={exportarRelatorio}
          >
            Exportar
          </Button>
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-11 rounded-xl"
            onClick={() => setNovoRecOpen(true)}
          >
            <Plus className="w-4 h-4" /> Novo Recebimento
          </Button>
        </div>
      </div>

      <Dialog open={novoRecOpen} onOpenChange={setNovoRecOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar recebimento</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-500">
            Para registrar um novo recebimento de crediário, use o PDV com a forma de pagamento
            "Crediário", ou baixe manualmente uma parcela existente usando o botão "Marcar como
            Pago" na lista abaixo.
          </p>
          <div className="pt-4 flex justify-end">
            <Button variant="outline" onClick={() => setNovoRecOpen(false)}>
              Entendido
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!baixaParcela} onOpenChange={(o) => !o && setBaixaParcela(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Baixar parcela</DialogTitle>
            <DialogDescription>
              {baixaParcela ? (
                <>
                  Parcela {baixaParcela.numero_parcela} — {baixaParcela.cliente?.nome ?? "cliente"}{" "}
                  · {brl(Number(baixaParcela.valor) || 0)}
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <p className="text-xs font-black uppercase tracking-widest text-slate-500">
              Forma de recebimento
            </p>
            <RadioGroup value={formaBaixa} onValueChange={setFormaBaixa} className="space-y-2">
              {[
                { v: "dinheiro", l: "Dinheiro" },
                { v: "pix", l: "Pix" },
                { v: "debito", l: "Cartão de débito" },
                { v: "credito_vista", l: "Cartão de crédito" },
                { v: "transferencia", l: "Transferência" },
              ].map((o) => (
                <div key={o.v} className="flex items-center gap-2">
                  <RadioGroupItem value={o.v} id={`forma-${o.v}`} />
                  <Label htmlFor={`forma-${o.v}`} className="font-bold text-sm cursor-pointer">
                    {o.l}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            {formaBaixa === "dinheiro" && !sessaoAberta && (
              <p className="text-xs font-bold text-amber-600">
                Nenhum caixa aberto. A baixa vai registrar apenas a receita no financeiro (sem
                entrada no caixa).
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setBaixaParcela(null)}
              disabled={baixarParcelaMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-black"
              disabled={baixarParcelaMutation.isPending || !baixaParcela}
              onClick={() =>
                baixaParcela &&
                baixarParcelaMutation.mutate({ id: baixaParcela.id, forma: formaBaixa })
              }
            >
              {baixarParcelaMutation.isPending ? "Baixando..." : "Confirmar baixa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            label: "A Receber",
            value: totals.aReceber,
            color: "text-blue-600",
            icon: <DollarSign className="w-4 h-4" />,
          },
          {
            label: "Recebido",
            value: totals.recebido,
            color: "text-emerald-600",
            icon: <CheckCircle2 className="w-4 h-4" />,
          },
          {
            label: "Vencido",
            value: totals.vencido,
            color: "text-red-600",
            icon: <AlertCircle className="w-4 h-4" />,
          },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {s.label}
                </span>
                <div className="text-slate-200">{s.icon}</div>
              </div>
              <div className={cn("text-2xl font-black", s.color)}>{brl(s.value)}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-none shadow-sm bg-white rounded-[24px] overflow-hidden">
            <CardHeader className="p-4 border-b border-slate-50 flex flex-row items-center justify-between gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Buscar por cliente..."
                  className="pl-9 h-10 bg-slate-50 border-none text-sm font-bold rounded-xl"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <FiltroValorCampos
                min={valorMin}
                max={valorMax}
                onMin={setValorMin}
                onMax={setValorMax}
                className="h-10 bg-slate-50 border-none text-sm font-bold rounded-xl"
              />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="font-black text-[10px] uppercase rounded-xl border-slate-100 h-10 px-4"
                  >
                    <Filter className="w-3 h-3 mr-2" />
                    {statusFilter
                      ? statusMap[statusFilter as keyof typeof statusMap].label
                      : "Status"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 font-bold">
                  <DropdownMenuItem onClick={() => setStatusFilter(null)}>Todos</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("pendente")}>
                    Pendente
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("enviado")}>
                    Enviado
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("pago")}>Pago</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("vencido")}>
                    Vencido
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("cancelado")}>
                    Cancelado
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[560px]">
                {isLoading ? (
                  <div className="p-12 text-center text-slate-400 font-bold uppercase tracking-widest animate-pulse">
                    Carregando parcelas...
                  </div>
                ) : filteredParcelas?.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 font-bold uppercase tracking-widest">
                    Nenhuma parcela encontrada
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {filteredParcelas?.map((p: any) => (
                      <div
                        key={p.id}
                        className="p-4 flex items-center justify-between hover:bg-slate-50 transition-all group gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 font-black group-hover:bg-blue-50 group-hover:text-blue-400 transition-colors">
                            {p.cliente?.nome?.[0] || "?"}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-black text-slate-900 truncate">
                              {p.cliente?.nome}
                            </h4>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                              Parcela {p.numero_parcela} ·{" "}
                              {format(new Date(p.data_vencimento), "dd/MM/yyyy")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                          <span className="text-sm font-black text-slate-900">
                            {brl(Number(p.valor))}
                          </span>
                          <Badge
                            className={cn(
                              "font-black text-[9px] uppercase tracking-widest px-2 py-1 border-none",
                              statusMap[p.status as keyof typeof statusMap]?.color ||
                                "bg-slate-100 text-slate-500",
                            )}
                          >
                            {statusMap[p.status as keyof typeof statusMap]?.label || p.status}
                          </Badge>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-slate-300 hover:text-blue-600"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56 font-bold">
                              <DropdownMenuItem
                                className="gap-2"
                                onClick={() => sendWhatsAppMutation.mutate(p.id)}
                              >
                                <Send className="w-4 h-4 text-amber-500" /> Reenviar WhatsApp
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="gap-2"
                                onClick={() =>
                                  p.link_boleto && window.open(p.link_boleto, "_blank")
                                }
                              >
                                <ExternalLink className="w-4 h-4 text-blue-500" /> Gerar 2ª Via
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="gap-2 text-emerald-600"
                                disabled={p.status === "cancelado" || p.status === "pago"}
                                onClick={() => {
                                  setFormaBaixa("dinheiro");
                                  setBaixaParcela(p);
                                }}
                              >
                                <Check className="w-4 h-4" /> Marcar como Pago
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[24px] p-6 overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Smartphone className="w-20 h-20" />
            </div>
            <h3 className="text-base font-black mb-4 relative z-10 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-blue-400" /> Lu-Bot Cobrança
            </h3>
            <div className="space-y-3 relative z-10">
              <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                <p className="text-xs font-bold text-blue-100 leading-relaxed">
                  Envio automático de boletos e lembretes 3 dias e 1 dia antes do vencimento.
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-400 uppercase tracking-widest">Automação</span>
                <Badge className="bg-emerald-500 text-[9px] font-black border-none uppercase">
                  ATIVO
                </Badge>
              </div>
            </div>
          </Card>

          <Card className="border-none shadow-sm bg-white rounded-[24px] p-6">
            <h3 className="text-base font-black mb-4">Ações em Lote</h3>
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full h-10 rounded-xl font-black text-xs uppercase tracking-widest border-slate-100 justify-center gap-2"
                onClick={exportarRelatorio}
              >
                <FileText className="w-4 h-4" /> Exportar Planilha
              </Button>
              <Button
                variant="outline"
                className="w-full h-10 rounded-xl font-black text-xs uppercase tracking-widest border-slate-100 justify-center gap-2"
                onClick={() => window.print()}
              >
                <Printer className="w-4 h-4" /> Imprimir Carnês
              </Button>
            </div>
          </Card>

          {totals.vencido > 0 && (
            <Card className="border-none shadow-sm bg-amber-50 rounded-[24px] p-6 border border-amber-100">
              <div className="flex items-center gap-3 text-amber-600 mb-3">
                <AlertCircle className="w-5 h-5" />
                <h3 className="font-black text-xs uppercase tracking-widest">
                  Alerta de Inadimplência
                </h3>
              </div>
              <p className="text-xs font-bold text-amber-700 leading-relaxed">
                Você possui <span className="font-black">{brl(totals.vencido)}</span> em parcelas
                vencidas.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
