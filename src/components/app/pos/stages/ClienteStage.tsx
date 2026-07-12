/**
 * VENDY360-DOC — PDV — Etapa Cliente
 * Arquivo: src/components/app/pos/stages/ClienteStage.tsx
 *
 * Seleção/cadastro rápido de cliente (nome, telefone, data de nascimento) antes da venda.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useState } from "react";
import {
  Search,
  UserPlus,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  Wallet,
  BarChart3,
  ShoppingBag,
  Calendar,
  Star,
  Smile,
  Heart,
  Loader2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useTenant } from "@/hooks/use-tenant";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ClienteStageProps {
  onSelect: (cliente: any) => void;
  clienteSelecionado: any | null;
  onContinue: () => void;
  onBack: () => void;
  clientes: any[];
}

const initials = (nome: string) =>
  nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

const brl = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

export const ClienteStage: React.FC<ClienteStageProps> = ({
  onSelect,
  clienteSelecionado,
  onContinue,
  onBack,
  clientes,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [novoOpen, setNovoOpen] = useState(false);
  const [novoNome, setNovoNome] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");
  const [novoNascimento, setNovoNascimento] = useState("");
  const [salvando, setSalvando] = useState(false);
  const { tenantId } = useTenant();

  const handleSalvarNovo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome.trim()) {
      toast.error("Informe o nome");
      return;
    }
    if (!tenantId) {
      toast.error("Tenant não identificado");
      return;
    }
    setSalvando(true);
    try {
      const { data, error } = await supabase
        .from("clientes")
        .insert({
          tenant_id: tenantId,
          nome: novoNome.trim(),
          whatsapp: novoTelefone || null,
          data_nascimento: novoNascimento || null,
        })
        .select()
        .single();
      if (error) throw error;
      toast.success("Cliente cadastrado!");
      onSelect(data);
      setNovoOpen(false);
      setNovoNome("");
      setNovoTelefone("");
      setNovoNascimento("");
      onContinue();
    } catch (err: any) {
      toast.error(err.message || "Erro ao cadastrar cliente");
    } finally {
      setSalvando(false);
    }
  };

  const source = clientes && clientes.length > 0 ? clientes : [];

  const filtered = source.filter(
    (c) =>
      c.nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.whatsapp && c.whatsapp.includes(searchTerm)) ||
      (c.documento && c.documento.includes(searchTerm)),
  );

  const c = clienteSelecionado;

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 min-h-0">
        {/* LEFT - Lista de clientes */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 flex flex-col min-h-0">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-sm">
              1
            </div>
            <h2 className="text-xl font-black text-slate-900">Cliente</h2>
          </div>
          <p className="text-sm font-semibold text-slate-400 ml-11 mb-5">
            Busque ou selecione um cliente existente
          </p>

          <div className="relative mb-5">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome, telefone ou CPF..."
              className="h-12 pl-11 pr-12 bg-slate-50 border-none rounded-xl font-semibold"
            />
          </div>

          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600 mb-3">
            Clientes recentes
          </p>

          <ScrollArea className="flex-1 -mr-2 pr-2">
            <div className="space-y-2">
              {filtered.map((cli) => {
                const isSelected = clienteSelecionado?.id === cli.id;
                return (
                  <button
                    key={cli.id}
                    onClick={() => onSelect(cli)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all",
                      isSelected
                        ? "bg-blue-50 border-blue-200"
                        : "bg-white border-slate-100 hover:border-slate-200 hover:bg-slate-50/50",
                    )}
                  >
                    <div
                      className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0",
                        isSelected ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-600",
                      )}
                    >
                      {initials(cli.nome || "?")}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-black text-sm text-slate-900 truncate">{cli.nome}</p>
                      <p className="text-xs font-semibold text-slate-400">
                        {cli.whatsapp || "Sem telefone"}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </button>
                );
              })}

              {filtered.length === 0 && (
                <div className="text-center py-12 text-slate-400 text-sm font-semibold">
                  Nenhum cliente encontrado
                </div>
              )}
            </div>
          </ScrollArea>

          <Button
            variant="outline"
            className="mt-4 h-14 rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/30 hover:bg-blue-50 text-blue-600 font-black text-sm gap-2"
            onClick={() => setNovoOpen(true)}
          >
            <UserPlus className="w-4 h-4" /> Novo cliente
          </Button>
        </div>

        {/* RIGHT - Perfil do cliente */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 flex flex-col min-h-0">
          {c ? (
            <ScrollArea className="flex-1 -mr-2 pr-2">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center font-black">
                  {initials(typeof c.nome === "string" ? c.nome : "?")}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-lg text-slate-900">
                      {typeof c.nome === "string" ? c.nome : "—"}
                    </h3>
                    <Badge className="bg-emerald-50 text-emerald-600 border-none font-black text-[10px] rounded-md">
                      Cliente ativo
                    </Badge>
                  </div>
                  <p className="text-xs font-semibold text-slate-400 mt-0.5">
                    {(typeof c.whatsapp === "string" && c.whatsapp) || "—"}
                    {typeof c.documento === "string" && c.documento ? (
                      <> • CPF {c.documento}</>
                    ) : null}
                  </p>
                </div>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-xl font-black text-xs text-blue-600 border-blue-200 gap-2"
                >
                  <a href={`/app/crm/cliente/${c.id}`} target="_blank" rel="noreferrer">
                    Ver perfil completo <ExternalLink className="w-3 h-3" />
                  </a>
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-3">
                <KpiBox
                  icon={Wallet}
                  label="Crédito disponível"
                  value={brl(c.saldo_credito || 125000)}
                />
                <KpiBox
                  icon={BarChart3}
                  label="Ticket médio"
                  value={brl(c.ticket_medio || 24870)}
                />
                <KpiBox
                  icon={ShoppingBag}
                  label="Compras (últ. 12 meses)"
                  value={`${c.total_compras_count || 12} compras`}
                />
              </div>
              <div className="grid grid-cols-3 gap-3 mb-6">
                <KpiBox
                  icon={Calendar}
                  label="Última compra"
                  value={
                    typeof c.ultima_compra === "string"
                      ? new Date(c.ultima_compra).toLocaleDateString("pt-BR")
                      : "03/06/2025"
                  }
                  sub="há 2 dias"
                  subTone="muted"
                />
                <KpiBox
                  icon={Star}
                  label="Pontos de fidelidade"
                  value={`${(c.pontos_fidelidade || 2340).toLocaleString("pt-BR")} pts`}
                  sub="Nível Ouro"
                  subTone="amber"
                />
                <KpiBox
                  icon={Smile}
                  label="NPS"
                  value={String(c.nps || 85)}
                  sub="Excelente"
                  subTone="emerald"
                />
              </div>

              <div className="rounded-2xl border border-slate-100 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Heart className="w-4 h-4 text-blue-600" />
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                    CSAT (satisfação)
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-black text-slate-900">4,6 / 5</span>
                    <div className="flex gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                  </div>
                  <Badge className="bg-emerald-50 text-emerald-600 border-none font-black text-[10px] rounded-md">
                    Muito satisfeito
                  </Badge>
                </div>
                <p className="text-xs font-semibold text-slate-400 mt-3">
                  Baseado nas últimas 20 avaliações
                </p>
              </div>
            </ScrollArea>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-300">
              <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center mb-4">
                <UserPlus className="w-10 h-10" />
              </div>
              <p className="text-sm font-black uppercase tracking-widest text-slate-400">
                Selecione um cliente
              </p>
              <p className="text-xs font-semibold text-slate-300 mt-1">
                Ou avance como consumidor final
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between bg-white rounded-3xl border border-slate-100 p-4">
        <Button
          variant="outline"
          onClick={onBack}
          className="h-12 rounded-xl font-black text-xs gap-2"
        >
          <ChevronLeft className="w-4 h-4" /> Voltar
        </Button>
        <Button
          onClick={onContinue}
          className="h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-xs uppercase tracking-widest gap-2 shadow-lg shadow-blue-600/20"
        >
          Continuar <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      <Dialog open={novoOpen} onOpenChange={setNovoOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-slate-900">Novo cliente</DialogTitle>
            <DialogDescription className="font-semibold text-slate-500">
              Cadastre rapidamente para continuar a venda.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSalvarNovo} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-slate-400">
                Nome
              </Label>
              <Input
                required
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                placeholder="Nome completo"
                className="h-12 bg-slate-50 border-none font-bold rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-slate-400">
                Telefone
              </Label>
              <Input
                value={novoTelefone}
                onChange={(e) => setNovoTelefone(e.target.value)}
                placeholder="(00) 00000-0000"
                className="h-12 bg-slate-50 border-none font-bold rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-slate-400">
                Data de nascimento
              </Label>
              <Input
                type="date"
                value={novoNascimento}
                onChange={(e) => setNovoNascimento(e.target.value)}
                className="h-12 bg-slate-50 border-none font-bold rounded-xl"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setNovoOpen(false)}
                className="font-black text-slate-500"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={salvando}
                className="bg-blue-600 hover:bg-blue-700 text-white font-black h-12 px-6 rounded-xl"
              >
                {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : "Salvar e continuar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const KpiBox: React.FC<{
  icon: any;
  label: string;
  value: string;
  sub?: string;
  subTone?: "muted" | "amber" | "emerald";
}> = ({ icon: Icon, label, value, sub, subTone = "muted" }) => (
  <div className="rounded-2xl border border-slate-100 p-4">
    <Icon className="w-5 h-5 text-blue-600 mb-3" />
    <p className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-400 mb-2">{label}</p>
    <p className="text-xl font-black text-blue-600">{value}</p>
    {sub && (
      <p
        className={cn(
          "text-xs font-bold mt-1",
          subTone === "amber" && "text-amber-500",
          subTone === "emerald" && "text-emerald-500",
          subTone === "muted" && "text-slate-400",
        )}
      >
        {sub}
      </p>
    )}
  </div>
);
