/**
 * VENDY360-DOC — Template de Email — subscription-canceled
 * Arquivo: src/lib/email-templates/subscription-canceled.tsx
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
  endDate?: string;
  reactivateUrl?: string;
}

const SubscriptionCanceledEmail = ({
  recipientEmail = "voce@vendy360.com.br",
  name,
  endDate,
  reactivateUrl = "https://vendy360.com.br/app/assinar",
}: Props) => (
  <EmailShell
    preview="Sua assinatura Vendy360 foi cancelada"
    icon="👋"
    title="Sua assinatura foi cancelada"
    subtitle="Sentimos sua falta — você pode voltar quando quiser."
    recipient={recipientEmail}
    ctaLabel="Reativar minha conta"
    ctaUrl={reactivateUrl}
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
      , confirmamos o cancelamento da sua assinatura do Vendy360.
    </P>
    {endDate ? (
      <InfoBox tone="info">
        📅 Seu acesso permanece ativo até <Strong>{endDate}</Strong>. Após essa data, os recursos
        serão pausados.
      </InfoBox>
    ) : null}
    <P>
      Seus dados ficam preservados por tempo limitado. Se quiser voltar, é só reativar — você
      continua exatamente de onde parou.
    </P>
    <P>Obrigado por ter feito parte da nossa jornada 💙</P>
  </EmailShell>
);

export const template = {
  component: SubscriptionCanceledEmail,
  subject: "Confirmação de cancelamento — Vendy360",
  displayName: "Assinatura cancelada",
  previewData: { recipientEmail: "cliente@loja.com", name: "Beatriz", endDate: "30/06/2026" },
} satisfies TemplateEntry;
