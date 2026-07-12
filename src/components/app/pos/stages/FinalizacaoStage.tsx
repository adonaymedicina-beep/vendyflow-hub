/**
 * VENDY360-DOC — PDV — Etapa Finalização
 * Arquivo: src/components/app/pos/stages/FinalizacaoStage.tsx
 *
 * Confirma venda via RPC, abre comprovante, oferece nova venda ou envio por WhatsApp.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Printer,
  MessageCircle,
  Plus,
  Eye,
  ChevronRight,
  Receipt,
  Calendar,
  User,
  DollarSign,
  CreditCard,
  ShieldCheck,
} from "lucide-react";
import { Receipt as ReceiptDialog } from "../Receipt";
import { Button } from "@/components/ui/button";
import { NfceBadge } from "@/components/fiscal/NfceBadge";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { sendVendaWhatsapp } from "@/lib/whatsapp.functions";

interface FinalizacaoStageProps {
  venda: any;
  onNovaVenda: () => void;
  loading: boolean;
}

const brl = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

export const FinalizacaoStage: React.FC<FinalizacaoStageProps> = ({
  venda,
  onNovaVenda,
  loading,
}) => {
  const dataFmt = new Date().toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const formaPagamento = venda.pagamentos?.[0]?.forma_pagamento || "dinheiro";
  const totalPago = venda.pagamentos?.reduce((a: number, p: any) => a + p.valor, 0) || venda.total;
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [sendingWa, setSendingWa] = useState(false);
  const enviarWhatsapp = useServerFn(sendVendaWhatsapp);

  const handleEnviarWhatsapp = async () => {
    if (!venda?.id) {
      toast.error("Venda ainda não foi registrada.");
      return;
    }
    if (!venda.cliente?.id) {
      toast.error("Selecione um cliente com WhatsApp para enviar o comprovante.");
      return;
    }
    setSendingWa(true);
    try {
      const res: any = await enviarWhatsapp({ data: { venda_id: venda.id } });
      if (!res?.ok) {
        if (res?.reason === "no_phone") {
          toast.error("Este cliente não possui WhatsApp cadastrado.");
        } else {
          toast.error("Não foi possível enviar pelo WhatsApp.");
        }
        return;
      }
      if (res.mode === "sent") {
        toast.success("Comprovante enviado pelo WhatsApp! ✅");
      } else if (res.mode === "link" && res.waLink) {
        window.open(res.waLink, "_blank", "noopener,noreferrer");
        toast.success("Abrindo conversa no WhatsApp…");
      }
    } catch (e: any) {
      console.error("[wa] erro:", e);
      toast.error(e?.message || "Falha ao enviar WhatsApp.");
    } finally {
      setSendingWa(false);
    }
  };

  useEffect(() => {
    if (!loading) {
      const t = setTimeout(() => setReceiptOpen(true), 400);
      return () => clearTimeout(t);
    }
  }, [loading]);

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 flex-1 min-h-0 overflow-auto">
        {/* LEFT - Sucesso */}
        <div className="bg-white rounded-3xl border border-slate-100 p-10 flex flex-col items-center justify-center">
          <div className="relative mb-6">
            <div className="absolute inset-0 -m-6 opacity-30">
              {[...Array(8)].map((_, i) => (
                <span
                  key={i}
                  className="absolute w-2 h-2 rounded-full"
                  style={{
                    background: ["#60a5fa", "#34d399", "#f472b6", "#fbbf24"][i % 4],
                    top: `${Math.random() * 100}%`,
                    left: `${Math.random() * 100}%`,
                  }}
                />
              ))}
            </div>
            <div className="relative w-24 h-24 rounded-full bg-emerald-500 flex items-center justify-center shadow-xl shadow-emerald-500/30">
              <CheckCircle2 className="w-14 h-14 text-white" strokeWidth={3} />
            </div>
          </div>

          <h2 className="text-3xl font-black text-slate-900 mb-2">Venda realizada com sucesso!</h2>
          <p className="text-sm font-bold text-slate-400 mb-4">
            Comprovante gerado e estoque atualizado.
          </p>
          {venda.id && (
            <div className="mb-6">
              <NfceBadge vendaId={venda.id} size="md" showWhenEmpty />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 w-full max-w-md mb-3">
            <InfoCard icon={Receipt} label="Nº da venda" value={venda.numero || "#0000000"} />
            <InfoCard icon={Calendar} label="Data" value={dataFmt} />
            <InfoCard
              icon={User}
              label="Cliente"
              value={venda.cliente?.nome || "Consumidor Final"}
            />
            <InfoCard
              icon={DollarSign}
              label="Total"
              value={brl(venda.total)}
              valueClass="text-emerald-500"
            />
          </div>

          <div className="w-full max-w-md rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Pagamento
              </p>
              <p className="text-sm font-black text-slate-900 capitalize">
                {formaPagamento.replace("_", " ")}
              </p>
            </div>
            <p className="text-sm font-black text-slate-900">{brl(totalPago)}</p>
          </div>

          {Number(venda.troco) > 0 && (
            <div className="w-full max-w-md mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <DollarSign className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-700">
                  Troco
                </p>
                <p className="text-sm font-black text-emerald-800">Entregue ao cliente</p>
              </div>
              <p className="text-lg font-black text-emerald-700">{brl(Number(venda.troco))}</p>
            </div>
          )}

          <div className="flex items-center gap-2 mt-6 text-xs font-bold text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500" /> Seus dados estão protegidos
          </div>
        </div>

        {/* RIGHT - Próximas ações */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6">
          <h3 className="text-lg font-black text-slate-900 mb-5">Próximas ações</h3>
          <div className="space-y-3">
            <ActionButton
              variant="primary"
              icon={Receipt}
              label="Ver comprovante"
              onClick={() => setReceiptOpen(true)}
            />
            <ActionButton
              variant="success"
              icon={MessageCircle}
              label={sendingWa ? "Enviando…" : "Enviar por WhatsApp"}
              onClick={handleEnviarWhatsapp}
              disabled={sendingWa}
            />
            <ActionButton variant="ghost" icon={Plus} label="Nova venda" onClick={onNovaVenda} />
            <ActionButton
              variant="ghost"
              icon={Eye}
              label="Ver detalhes da venda"
              onClick={() => setReceiptOpen(true)}
            />
          </div>
        </div>
      </div>

      <ReceiptDialog open={receiptOpen} onOpenChange={setReceiptOpen} venda={venda} />
    </div>
  );
};

const InfoCard: React.FC<{ icon: any; label: string; value: string; valueClass?: string }> = ({
  icon: Icon,
  label,
  value,
  valueClass = "text-slate-900",
}) => (
  <div className="rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
      <Icon className="w-5 h-5" />
    </div>
    <div className="min-w-0">
      <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">{label}</p>
      <p className={`text-sm font-black truncate ${valueClass}`}>{value}</p>
    </div>
  </div>
);

const ActionButton: React.FC<{
  variant: "primary" | "success" | "ghost";
  icon: any;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}> = ({ variant, icon: Icon, label, onClick, disabled }) => {
  const styles = {
    primary: "bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20",
    success: "bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/20",
    ghost: "bg-white hover:bg-slate-50 text-slate-900 border border-slate-100",
  } as const;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center gap-3 p-4 rounded-2xl font-black text-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed ${styles[variant]}`}
    >
      <Icon className="w-5 h-5" />
      <span className="flex-1 text-left">{label}</span>
      <ChevronRight className="w-4 h-4 opacity-70" />
    </button>
  );
};
