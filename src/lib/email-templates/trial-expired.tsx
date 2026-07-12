/**
 * VENDY360-DOC — Template de Email — trial-expired
 * Arquivo: src/lib/email-templates/trial-expired.tsx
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
  subscribeUrl?: string;
}

const TrialExpiredEmail = ({
  recipientEmail = "voce@vendy360.com.br",
  name,
  subscribeUrl = "https://vendy360.com.br/app/assinar",
}: Props) => (
  <EmailShell
    preview="Seu teste do Vendy360 acabou — assine para continuar"
    icon="🔒"
    title="Seu teste grátis acabou"
    subtitle="Assine para reativar o acesso completo ao Vendy360."
    recipient={recipientEmail}
    variant="danger"
    ctaLabel="Reativar minha conta"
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
      , seu período de teste chegou ao fim e o acesso aos recursos foi pausado.
    </P>
    <P>
      Boa notícia: <Strong>seus dados estão seguros</Strong>. Basta escolher um plano para voltar
      exatamente de onde parou — vendas, estoque, clientes e relatórios.
    </P>
    <InfoBox tone="info">
      💼 Planos a partir de poucos reais por dia, com suporte humanizado e atualizações constantes.
    </InfoBox>
  </EmailShell>
);

export const template = {
  component: TrialExpiredEmail,
  subject: "Seu teste do Vendy360 acabou — reative em 1 clique 🔒",
  displayName: "Trial expirado",
  previewData: { recipientEmail: "cliente@loja.com", name: "Ana" },
} satisfies TemplateEntry;
