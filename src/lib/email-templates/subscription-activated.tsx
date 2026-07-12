/**
 * VENDY360-DOC — Template de Email — subscription-activated
 * Arquivo: src/lib/email-templates/subscription-activated.tsx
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
  planName?: string;
  amount?: string;
  nextChargeDate?: string;
  invoiceUrl?: string;
}

const SubscriptionActivatedEmail = ({
  recipientEmail = "voce@vendy360.com.br",
  name,
  planName = "Plano Pro",
  amount = "R$ 0,00",
  nextChargeDate,
  invoiceUrl,
}: Props) => (
  <EmailShell
    preview="Pagamento confirmado — assinatura ativada ✅"
    icon="✅"
    title="Assinatura ativada!"
    subtitle="Recebemos seu pagamento e liberamos todos os recursos."
    recipient={recipientEmail}
    variant="success"
    ctaLabel={invoiceUrl ? "Ver comprovante" : undefined}
    ctaUrl={invoiceUrl}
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
      , seu pagamento foi confirmado e sua assinatura do Vendy360 está ativa.
    </P>
    <InfoBox tone="success">
      📦 Plano: <Strong>{planName}</Strong>
      <br />
      💰 Valor: <Strong>{amount}</Strong>
      {nextChargeDate ? (
        <>
          <br />
          📅 Próxima cobrança: <Strong>{nextChargeDate}</Strong>
        </>
      ) : null}
    </InfoBox>
    <P>Obrigado por escolher o Vendy360. Bons negócios! 🚀</P>
  </EmailShell>
);

export const template = {
  component: SubscriptionActivatedEmail,
  subject: "Pagamento confirmado — Vendy360 ativado ✅",
  displayName: "Assinatura ativada",
  previewData: {
    recipientEmail: "cliente@loja.com",
    name: "Carlos",
    planName: "Plano Pro",
    amount: "R$ 97,00",
    nextChargeDate: "10/07/2026",
  },
} satisfies TemplateEntry;
