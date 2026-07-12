/**
 * VENDY360-DOC — Badge de status da NFC-e
 * Arquivo: src/components/fiscal/NfceBadge.tsx
 *
 * Mostra o status da nota fiscal vinculada a uma venda. Não renderiza nada
 * se o módulo fiscal estiver desativado para o tenant ou se não houver nota.
 */

import React from "react";
import { IconLoader2, IconCircleCheck, IconX, IconBan, IconFileText } from "@tabler/icons-react";
import { useFiscalAtivo, useNfceStatus } from "@/hooks/use-nfce-status";

interface Props {
  vendaId: string | null | undefined;
  size?: "sm" | "md";
  showWhenEmpty?: boolean;
}

const styles: Record<string, string> = {
  processando: "bg-amber-50 text-amber-700 border-amber-200",
  autorizada: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejeitada: "bg-red-50 text-red-700 border-red-200",
  cancelada: "bg-slate-100 text-slate-600 border-slate-200",
  pendente: "bg-slate-50 text-slate-500 border-slate-200",
};

const labels: Record<string, string> = {
  processando: "NFC-e processando",
  autorizada: "NFC-e autorizada",
  rejeitada: "NFC-e rejeitada",
  cancelada: "NFC-e cancelada",
  pendente: "NFC-e pendente",
};

export const NfceBadge: React.FC<Props> = ({ vendaId, size = "sm", showWhenEmpty = false }) => {
  const fiscalAtivo = useFiscalAtivo();
  const { data, isLoading } = useNfceStatus(vendaId, fiscalAtivo);

  if (!fiscalAtivo || !vendaId) return null;

  const status = data?.status ?? (isLoading ? null : showWhenEmpty ? "pendente" : null);
  if (!status) return null;

  const cls = styles[status] ?? styles.pendente;
  const label = labels[status] ?? "NFC-e";
  const Icon =
    status === "processando"
      ? IconLoader2
      : status === "autorizada"
        ? IconCircleCheck
        : status === "rejeitada"
          ? IconX
          : status === "cancelada"
            ? IconBan
            : IconFileText;

  const sizeCls = size === "md" ? "text-xs px-2.5 py-1" : "text-xs px-2 py-0.5";

  return (
    <span
      title={data?.motivo_rejeicao || label}
      className={`inline-flex items-center gap-1 rounded-full border font-semibold ${cls} ${sizeCls}`}
    >
      <Icon className={`w-3 h-3 ${status === "processando" ? "animate-spin" : ""}`} />
      {label}
      {data?.numero ? ` · ${data.numero}` : ""}
    </span>
  );
};
