/**
 * VENDY360-DOC — Template de Email — payment-failed
 * Arquivo: src/lib/email-templates/payment-failed.tsx
 *
 * Template React Email para envio transacional/auth.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import * as React from "react";
import type { TemplateEntry } from "./registry";
import { EmailShell, P, Strong, InfoBox } from "./_layout";

interface Props {
  recipientEmail?: string;
  name?: string;
  amount?: string;
  retryDate?: string;
  updatePaymentUrl?: string;
}

const PaymentFailedEmail = ({
  recipientEmail = "voce@vendy360.com.br",
  name,
  amount = "R$ 0,00",
  retryDate,
  updatePaymentUrl = "https://vendy360.com.br/app/financeiro",
}: Props) => (
  <EmailShell
    preview="Tivemos um problema com seu pagamento"
    icon="⚠️"
    title="Não conseguimos processar seu pagamento"
    subtitle="Atualize seus dados para manter o acesso ao Vendy360."
    recipient={recipientEmail}
    variant="warning"
    ctaLabel="Atualizar forma de pagamento"
    ctaUrl={updatePaymentUrl}
  >
    <P>
      Olá
      {name ? (
        <>
          {" "}
          <Strong>{name}</Strong>
        </>
      ) : (
        ""
      )}
      , a cobrança de <Strong>{amount}</Strong> da sua assinatura foi recusada.
    </P>
    <P>
      Os motivos mais comuns são: cartão expirado, limite insuficiente, ou bloqueio temporário pelo
      banco.
    </P>
    <InfoBox tone="warning">
      ⚠️ Para evitar a suspensão do acesso, atualize sua forma de pagamento o quanto antes.
      {retryDate ? (
        <>
          <br />
          🔁 Próxima tentativa: <Strong>{retryDate}</Strong>
        </>
      ) : null}
    </InfoBox>
  </EmailShell>
);

export const template = {
  component: PaymentFailedEmail,
  subject: "Pagamento recusado — atualize seus dados ⚠️",
  displayName: "Pagamento recusado",
  previewData: {
    recipientEmail: "cliente@loja.com",
    name: "Rafael",
    amount: "R$ 97,00",
    retryDate: "15/06/2026",
  },
} satisfies TemplateEntry;
