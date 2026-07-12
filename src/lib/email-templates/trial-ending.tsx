/**
 * VENDY360-DOC — Template de Email — trial-ending
 * Arquivo: src/lib/email-templates/trial-ending.tsx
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
  daysLeft?: number;
  trialEndDate?: string;
  subscribeUrl?: string;
}

const TrialEndingEmail = ({
  recipientEmail = "voce@vendy360.com.br",
  name,
  daysLeft = 3,
  trialEndDate,
  subscribeUrl = "https://vendy360.com.br/app/assinar",
}: Props) => (
  <EmailShell
    preview={`Seu teste grátis termina em ${daysLeft} dias`}
    icon="⏳"
    title={`Seu teste termina em ${daysLeft} dias`}
    subtitle="Garanta a continuidade do seu Vendy360 sem interrupções."
    recipient={recipientEmail}
    variant="warning"
    ctaLabel="Assinar agora"
    ctaUrl={subscribeUrl}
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
      , seu período de teste do Vendy360 está chegando ao fim
      {trialEndDate ? (
        <>
          {" "}
          em <Strong>{trialEndDate}</Strong>
        </>
      ) : null}
      .
    </P>
    <P>
      Para não perder o acesso ao PDV, estoque, financeiro e relatórios, escolha um plano antes do
      vencimento.
    </P>
    <InfoBox tone="warning">
      ⚠️ Após o vencimento, o acesso será limitado até a assinatura ser ativada. Seus dados ficam
      preservados.
    </InfoBox>
  </EmailShell>
);

export const template = {
  component: TrialEndingEmail,
  subject: ({ daysLeft = 3 }: any) => `Seu teste do Vendy360 termina em ${daysLeft} dias ⏳`,
  displayName: "Trial expirando",
  previewData: {
    recipientEmail: "cliente@loja.com",
    name: "João",
    daysLeft: 3,
    trialEndDate: "12/06/2026",
  },
} satisfies TemplateEntry;
