/**
 * VENDY360-DOC — Template de Email — welcome
 * Arquivo: src/lib/email-templates/welcome.tsx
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

const WelcomeEmail = ({
  recipientEmail = "voce@vendy360.com.br",
  name,
  loginUrl = "https://vendy360.com.br/app",
}: Props) => (
  <EmailShell
    preview="Bem-vindo(a) ao Vendy360 🎉"
    icon="🎉"
    title="Bem-vindo(a) ao Vendy360!"
    subtitle="Sua conta foi confirmada e está pronta para uso."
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
      , ficamos felizes em ter você no Vendy360!
    </P>
    <P>
      Sua conta está ativa e pronta. Em poucos passos você já pode cadastrar produtos, registrar
      vendas no PDV e acompanhar o financeiro da sua loja.
    </P>
    <InfoBox tone="info">
      💡 <Strong>Dica:</Strong> comece cadastrando sua loja e o primeiro produto. Em menos de 5
      minutos você faz sua primeira venda.
    </InfoBox>
    <P>Se precisar de qualquer coisa, nosso suporte está à disposição.</P>
  </EmailShell>
);

export const template = {
  component: WelcomeEmail,
  subject: "Bem-vindo(a) ao Vendy360 🎉",
  displayName: "Boas-vindas",
  previewData: { recipientEmail: "novo@cliente.com", name: "Maria" },
} satisfies TemplateEntry;
