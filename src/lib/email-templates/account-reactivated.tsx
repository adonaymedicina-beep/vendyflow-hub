/**
 * VENDY360-DOC — Template de Email — account-reactivated
 * Arquivo: src/lib/email-templates/account-reactivated.tsx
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
  loginUrl?: string;
}

const AccountReactivatedEmail = ({
  recipientEmail = "voce@vendy360.com.br",
  name,
  loginUrl = "https://vendy360.com.br/app",
}: Props) => (
  <EmailShell
    preview="Bem-vindo(a) de volta ao Vendy360 💙"
    icon="🚀"
    title="Sua conta foi reativada!"
    subtitle="Que bom ter você de volta no Vendy360."
    recipient={recipientEmail}
    variant="success"
    ctaLabel="Acessar minha conta"
    ctaUrl={loginUrl}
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
      , sua conta no Vendy360 está ativa novamente. Todos os recursos foram liberados e seus dados
      continuam exatamente como você deixou.
    </P>
    <InfoBox tone="success">
      ✨ <Strong>Tudo pronto</Strong> — PDV, estoque, financeiro e relatórios estão liberados.
    </InfoBox>
    <P>Se precisar de ajuda para retomar de onde parou, conte com nosso suporte.</P>
  </EmailShell>
);

export const template = {
  component: AccountReactivatedEmail,
  subject: "Sua conta Vendy360 foi reativada 🚀",
  displayName: "Conta reativada",
  previewData: { recipientEmail: "cliente@loja.com", name: "Lucas" },
} satisfies TemplateEntry;
