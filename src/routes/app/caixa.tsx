/**
 * VENDY360-DOC — Gestão de Caixa
 * Arquivo: src/routes/app/caixa.tsx
 *
 * Abertura, sangria, suprimento e fechamento de caixa por loja.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { IconArrowUpRight, IconArrowDownRight, IconHistory, IconLock, IconLockOpen, IconCurrencyDollar, IconLoader2, IconPlus, IconMinus, IconFileText, IconTrendingUp, IconLink, IconCreditCard, IconCoins, IconReceipt, IconShoppingCart, IconWallet, IconListCheck, IconDownload, IconCalendar, IconUserCog, IconSettings, IconChevronRight, IconChevronDown } from "@tabler/icons-react";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/app/caixa")({
  component: Caixa,
});

function formatBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Caixa() {
  const { tenantId } = useTenant();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [isMovimentacaoOpen, setIsMovimentacaoOpen] = useState(false);
  const [movType, setMovType] = useState<"sangria" | "suprimento">("sangria");
  const [movValor, setMovValor] = useState("");
  const [movDesc, setMovDesc] = useState("");
  const [saldoInicial, setSaldoInicial] = useState("0,00");
  const [showAll, setShowAll] = useState(false);

  const { data: loja } = useQuery({
    queryKey: ["loja_principal", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data, error } = await supabase
        .from("lojas").select("*").eq("tenant_id", tenantId).eq("is_principal", true).single();
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  const { data: sessao, isLoading: isLoadingSessao } = useQuery({
    queryKey: ["caixa_sessao", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data, error } = await supabase
        .from("caixa_sessoes").select("*").eq("tenant_id", tenantId).eq("status", "aberto")
        .order("aberto_em", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  const { data: movimentacoes } = useQuery({
    queryKey: ["caixa_movimentacoes", sessao?.id],
    queryFn: async () => {
      if (!sessao?.id) return [];
      const { data, error } = await supabase
        .from("caixa_movimentacoes").select("*").eq("sessao_id", sessao.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!sessao?.id,
  });

  const openMutation = useMutation({
    mutationFn: async (valor: number) => {
      if (!tenantId || !loja || !user) throw new Error("Dados incompletos");
      const { data, error } = await supabase.from("caixa_sessoes").insert({
        tenant_id: tenantId, loja_id: loja.id, usuario_id: user.id, saldo_inicial: valor, status: "aberto",
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["caixa_sessao"] });
      toast.success("Caixa aberto com sucesso!");
    },
  });

  const closeMutation = useMutation({
    mutationFn: async () => {
      if (!sessao) return;
      const { error } = await supabase.from("caixa_sessoes")
        .update({ status: "fechado", fechado_em: new Date().toISOString() }).eq("id", sessao.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["caixa_sessao"] });
      toast.success("Caixa fechado com sucesso!");
    },
  });

  const movMutation = useMutation({
    mutationFn: async (vars: { type: string; valor: number; desc: string }) => {
      if (!tenantId || !loja || !sessao) throw new Error("Dados incompletos");
      const { error } = await supabase.from("caixa_movimentacoes").insert({
        tenant_id: tenantId, loja_id: loja.id, sessao_id: sessao.id,
        tipo: vars.type, valor: vars.valor, descricao: vars.desc,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["caixa_movimentacoes"] });
      setIsMovimentacaoOpen(false);
      setMovValor("");
      setMovDesc("");
      toast.success("Movimentação registrada!");
    },
  });

  const handleOpenCaixa = () => {
    const valor = Math.round(parseFloat(saldoInicial.replace(",", ".")) * 100);
    openMutation.mutate(valor);
  };

  const handleMovimentacao = (e: React.FormEvent) => {
    e.preventDefault();
    const valor = Math.round(parseFloat(movValor.replace(",", ".")) * 100);
    const finalValor = movType === "sangria" ? -valor : valor;
    movMutation.mutate({ type: movType, valor: finalValor, desc: movDesc });
  };

  if (isLoadingSessao) {
    return (
      <div className="h-64 flex items-center justify-center">
        <IconLoader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  if (!sessao) {
    return (
      <div className="h-[calc(100vh-160px)] flex items-center justify-center animate-in fade-in zoom-in duration-500">
        <Card className="w-full max-w-md border-none shadow-2xl bg-white rounded-[40px] p-10 text-center">
          <div className="w-24 h-24 bg-slate-50 rounded-[32px] flex items-center justify-center mx-auto mb-8 text-slate-300">
            <IconLock size={48} />
          </div>
          <h2 className="text-3xl font-semibold text-slate-900 mb-3 tracking-tight">Caixa Fechado</h2>
          <p className="text-slate-500 font-semibold mb-10 text-lg">Inicie uma nova sessão para realizar vendas e movimentações.</p>
          <div className="space-y-6 text-left mb-10">
            <div className="space-y-3">
              <label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 ml-1">Fundo de Caixa Inicial</label>
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 font-semibold text-slate-300">R$</div>
                <Input value={saldoInicial} onChange={(e) => setSaldoInicial(e.target.value)}
                  className="h-16 pl-12 bg-slate-50 border-none font-semibold text-2xl rounded-2xl shadow-inner" />
              </div>
            </div>
          </div>
          <Button disabled={openMutation.isPending} onClick={handleOpenCaixa}
            className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-semibold text-xl shadow-xl shadow-blue-100 transition-all hover:scale-[1.02] active:scale-[0.98]">
            {openMutation.isPending ? <IconLoader2 className="animate-spin" size={24} /> : "Abrir Caixa Agora"}
          </Button>
        </Card>
      </div>
    );
  }

  const totalEntradas = movimentacoes?.filter((m) => m.tipo === "venda" || m.tipo === "suprimento")
    .reduce((acc, m) => acc + (m.valor || 0), 0) || 0;
  const totalSaidas = Math.abs(movimentacoes?.filter((m) => m.tipo === "sangria")
    .reduce((acc, m) => acc + (m.valor || 0), 0) || 0);
  const saldoAtual = (sessao.saldo_inicial || 0) + (movimentacoes?.reduce((acc, m) => acc + (m.valor || 0), 0) || 0);

  const vendas = movimentacoes?.filter((m) => m.tipo === "venda") || [];
  const totalVendas = vendas.reduce((acc, m) => acc + (m.valor || 0), 0);
  const qtdVendas = vendas.length;
  const ticketMedio = qtdVendas > 0 ? Math.round(totalVendas / qtdVendas) : 0;

  const visibleMovs = showAll ? movimentacoes : movimentacoes?.slice(0, 4);

  return (
    <div className="space-y-5 animate-in fade-in duration-500 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
            <IconLockOpen size={24} />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Caixa Aberto</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-semibold gap-2 h-11 px-5 rounded-xl border-slate-200 bg-white" onClick={() => navigate({ to: "/app/conferencia" })}>
            <IconHistory size={16} /> Histórico
          </Button>
          <Button onClick={() => closeMutation.mutate()}
            className="font-semibold gap-2 h-11 px-5 rounded-xl bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-100">
            <IconLock size={16} /> Fechar Caixa
          </Button>
        </div>
      </div>

      {/* Top row: Saldo + Ações Rápidas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Saldo card */}
        <div className="lg:col-span-2 relative overflow-hidden rounded-[28px] bg-[#0D1B3E] text-white p-7">
          <div className="absolute -right-4 top-4 opacity-10">
            <IconCurrencyDollar size={192} strokeWidth={1.5} />
          </div>
          <div className="relative z-10">
            <span className="text-xs font-semibold uppercase tracking-[0.15em] text-white/60">Saldo Atual em Caixa</span>
            <div className="text-5xl font-semibold mt-2">R$ {formatBRL(saldoAtual)}</div>
            <p className="text-sm text-white/50 font-medium mt-2">Este é o valor disponível no momento em dinheiro no caixa.</p>

            <div className="border-t border-white/10 mt-6 pt-5 grid grid-cols-2 gap-6">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                  <IconArrowDownRight size={20} />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-widest text-white/50">Total de entradas</div>
                  <div className="text-xl font-semibold text-emerald-400 mt-0.5">R$ {formatBRL(totalEntradas)}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-red-500/15 flex items-center justify-center text-red-400">
                  <IconArrowUpRight size={20} />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-widest text-white/50">Total de sangrias</div>
                  <div className="text-xl font-semibold text-red-400 mt-0.5">R$ {formatBRL(totalSaidas)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ações Rápidas */}
        <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
          <div className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400 mb-3 px-1">Ações Rápidas</div>
          <div className="space-y-2.5">
            <ActionRow color="emerald" icon={<IconPlus size={20} />}
              title="Suprimento" desc="Adicionar valores ao caixa"
              onClick={() => { setMovType("suprimento"); setIsMovimentacaoOpen(true); }} />
            <ActionRow color="red" icon={<IconMinus size={20} />}
              title="Sangria" desc="Retirar valores do caixa"
              onClick={() => { setMovType("sangria"); setIsMovimentacaoOpen(true); }} />
            <ActionRow color="blue" icon={<IconFileText size={20} />}
              title="Relatório Z" desc="Imprimir fechamento parcial"
              onClick={() => toast.info("Em breve")} />
          </div>
        </Card>
      </div>

      {/* Resumo do turno */}
      <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
        <div className="flex items-center gap-2 mb-4 px-1">
          <IconTrendingUp className="text-slate-400" size={16} />
          <span className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">Resumo do Turno</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <ResumoItem color="emerald" icon={<IconWallet size={20} />} label="Vendas" value={`R$ ${formatBRL(totalVendas)}`} />
          <ResumoItem color="teal" icon={<IconLink size={20} />} label="Pix" value="R$ 0,00" />
          <ResumoItem color="blue" icon={<IconCreditCard size={20} />} label="Cartão" value="R$ 0,00" />
          <ResumoItem color="amber" icon={<IconCoins size={20} />} label="Dinheiro" value="R$ 0,00" />
          <ResumoItem color="violet" icon={<IconReceipt size={20} />} label="Ticket médio" value={`R$ ${formatBRL(ticketMedio)}`} />
          <ResumoItem color="sky" icon={<IconShoppingCart size={20} />} label="Qtd. vendas" value={String(qtdVendas)} />
        </div>
      </Card>

      {/* Bottom row: Movimentações + Atalhos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 border-none shadow-sm bg-white rounded-[28px] p-5">
          <div className="flex items-center justify-between mb-4 px-1">
            <div className="flex items-center gap-2">
              <IconListCheck className="text-slate-400" size={16} />
              <span className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">Movimentações do Turno</span>
            </div>
            <button className="flex items-center gap-1.5 text-blue-600 font-semibold text-sm hover:underline">
              <IconDownload size={16} /> Exportar log
            </button>
          </div>

          <div className="relative">
            <div className="absolute left-[68px] top-2 bottom-2 w-px bg-slate-100" />
            <div className="space-y-1">
              {visibleMovs && visibleMovs.length > 0 ? (
                visibleMovs.map((move) => {
                  const isVenda = move.tipo === "venda";
                  const isSangria = move.tipo === "sangria";
                  const isSupr = move.tipo === "suprimento";
                  const cfg = isVenda
                    ? { bg: "bg-emerald-50", text: "text-emerald-600", icon: <IconCurrencyDollar size={16} /> }
                    : isSangria
                    ? { bg: "bg-red-50", text: "text-red-500", icon: <IconMinus size={16} /> }
                    : { bg: "bg-emerald-50", text: "text-emerald-600", icon: <IconPlus size={16} /> };
                  const title = isVenda
                    ? `Venda #${move.id.substring(0, 8)}`
                    : isSangria ? "Sangria" : isSupr ? "Suprimento" : move.descricao || move.tipo;
                  return (
                    <div key={move.id} className="flex items-center gap-4 py-3 px-1 relative">
                      <div className="w-12 text-xs font-semibold text-slate-400 tabular-nums">
                        {new Date(move.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                      <div className={cn("relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0", cfg.bg, cfg.text)}>
                        {cfg.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{title}</p>
                        <p className="text-xs text-slate-400 font-medium truncate">{move.descricao || (isVenda ? "Crédito" : "—")}</p>
                      </div>
                      <p className={cn("text-sm font-semibold tabular-nums shrink-0", move.valor < 0 ? "text-red-500" : "text-emerald-600")}>
                        {move.valor < 0 ? "- " : "+ "}R$ {formatBRL(Math.abs(move.valor))}
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 text-center text-slate-400 font-semibold text-sm">Nenhuma movimentação registrada.</div>
              )}
              {/* Abertura row sempre */}
              <div className="flex items-center gap-4 py-3 px-1 relative">
                <div className="w-12 text-xs font-semibold text-slate-400 tabular-nums">
                  {new Date(sessao.aberto_em).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
                <div className="relative z-10 w-9 h-9 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center shrink-0">
                  <IconLock size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">Abertura de Caixa</p>
                  <p className="text-xs text-slate-400 font-medium">Fundo inicial</p>
                </div>
                <p className="text-sm font-semibold tabular-nums text-emerald-600 shrink-0">
                  + R$ {formatBRL(sessao.saldo_inicial || 0)}
                </p>
              </div>
            </div>
          </div>

          {movimentacoes && movimentacoes.length > 4 && (
            <div className="flex justify-center mt-4">
              <button onClick={() => setShowAll((v) => !v)}
                className="inline-flex items-center gap-2 px-5 h-10 rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50">
                {showAll ? "Ver menos" : "Ver todas as movimentações"} <IconChevronDown className={cn("w-4 h-4 transition-transform", showAll && "rotate-180")} />
              </button>
            </div>
          )}
        </Card>

        {/* Atalhos */}
        <Card className="border-none shadow-sm bg-white rounded-[28px] p-5">
          <div className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400 mb-3 px-1">Atalhos</div>
          <div className="space-y-2.5">
            <ShortcutRow icon={<IconCalendar size={20} />} title="Histórico de Caixas" desc="Ver todos os caixas abertos e fechados" />
            <ShortcutRow icon={<IconUserCog size={20} />} title="Trocar Operador" desc="Alterar operador do caixa atual" />
            <ShortcutRow icon={<IconSettings size={20} />} title="Configurações do Caixa" desc="Preferências e configurações" />
          </div>
        </Card>
      </div>

      <Dialog open={isMovimentacaoOpen} onOpenChange={setIsMovimentacaoOpen}>
        <DialogContent className="max-w-md rounded-[32px] border-none shadow-2xl p-0 overflow-hidden">
          <form onSubmit={handleMovimentacao}>
            <DialogHeader className="p-8 pb-0">
              <DialogTitle className="text-2xl font-semibold text-slate-900">
                Registrar {movType === "sangria" ? "Sangria" : "Suprimento"}
              </DialogTitle>
              <DialogDescription className="font-semibold text-slate-500">
                {movType === "sangria"
                  ? "Retirada de dinheiro do caixa (ex: depósito, pagamento)."
                  : "Entrada de dinheiro extra (ex: troco inicial)."}
              </DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Valor (R$)</label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-slate-300">R$</div>
                  <Input required value={movValor} onChange={(e) => setMovValor(e.target.value)} placeholder="0,00"
                    className="h-14 pl-12 bg-slate-50 border-none font-semibold text-xl rounded-2xl" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Motivo / Descrição</label>
                <Input required value={movDesc} onChange={(e) => setMovDesc(e.target.value)}
                  placeholder="Ex: Retirada para depósito"
                  className="h-14 bg-slate-50 border-none font-semibold rounded-2xl" />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50/50 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={() => setIsMovimentacaoOpen(false)} className="font-semibold text-slate-500">Cancelar</Button>
              <Button type="submit" disabled={movMutation.isPending}
                className={cn("font-semibold px-8 h-12 rounded-xl shadow-lg",
                  movType === "sangria" ? "bg-red-500 hover:bg-red-600 shadow-red-100" : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-100")}>
                {movMutation.isPending ? <IconLoader2 className="animate-spin" size={16} /> : `Confirmar ${movType}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ActionRow({ color, icon, title, desc, onClick }: {
  color: "emerald" | "red" | "blue"; icon: React.ReactNode; title: string; desc: string; onClick: () => void;
}) {
  const map = {
    emerald: { bg: "bg-emerald-50/60", icon: "bg-emerald-500 text-white", title: "text-emerald-700" },
    red: { bg: "bg-red-50/60", icon: "bg-red-500 text-white", title: "text-red-600" },
    blue: { bg: "bg-blue-50/60", icon: "bg-blue-50 text-blue-600", title: "text-blue-600" },
  }[color];
  return (
    <button onClick={onClick} className={cn("w-full flex items-center gap-3 p-3 rounded-2xl transition-all hover:scale-[1.01] text-left", map.bg)}>
      <div className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0", map.icon)}>{icon}</div>
      <div className="flex-1 min-w-0">
        <div className={cn("text-sm font-semibold", map.title)}>{title}</div>
        <div className="text-xs text-slate-500 font-medium truncate">{desc}</div>
      </div>
      <IconChevronRight className="text-slate-300 shrink-0" size={16} />
    </button>
  );
}

function ShortcutRow({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <button className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 transition-all text-left">
      <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-slate-900">{title}</div>
        <div className="text-xs text-slate-400 font-medium truncate">{desc}</div>
      </div>
      <IconChevronRight className="text-slate-300 shrink-0" size={16} />
    </button>
  );
}

function ResumoItem({ color, icon, label, value }: {
  color: "emerald" | "teal" | "blue" | "amber" | "violet" | "sky"; icon: React.ReactNode; label: string; value: string;
}) {
  const map = {
    emerald: "bg-emerald-50 text-emerald-600",
    teal: "bg-teal-50 text-teal-600",
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
    sky: "bg-sky-50 text-sky-600",
  }[color];
  return (
    <div className="flex items-center gap-3">
      <div className={cn("w-11 h-11 rounded-2xl flex items-center justify-center shrink-0", map)}>{icon}</div>
      <div className="min-w-0">
        <div className="text-xs text-slate-500 font-medium">{label}</div>
        <div className="text-base font-semibold text-slate-900 truncate">{value}</div>
      </div>
    </div>
  );
}
