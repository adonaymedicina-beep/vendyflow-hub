/**
 * VENDY360-DOC — Template de Email — invoice-generated
 * Arquivo: src/lib/email-templates/invoice-generated.tsx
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
  invoiceNumber?: string;
  amount?: string;
  dueDate?: string;
  invoiceUrl?: string;
}

const InvoiceGeneratedEmail = ({
  recipientEmail = "voce@vendy360.com.br",
  name,
  invoiceNumber,
  amount = "R$ 0,00",
  dueDate,
  invoiceUrl = "https://vendy360.com.br/app/financeiro",
}: Props) => (
  <EmailShell
    preview="Sua fatura mensal do Vendy360"
    icon="🧾"
    title="Sua fatura está disponível"
    subtitle="Confira os detalhes da sua fatura deste mês."
    recipient={recipientEmail}
    ctaLabel="Ver fatura"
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
      , geramos sua fatura mensal do Vendy360.
    </P>
    <InfoBox tone="info">
      {invoiceNumber ? (
        <>
          🧾 Fatura: <Strong>#{invoiceNumber}</Strong>
          <br />
        </>
      ) : null}
      💰 Valor: <Strong>{amount}</Strong>
      {dueDate ? (
        <>
          <br />
          📅 Vencimento: <Strong>{dueDate}</Strong>
        </>
      ) : null}
    </InfoBox>
    <P>
      O pagamento será debitado automaticamente no método cadastrado. Caso queira revisar antes,
      acesse o painel.
    </P>
  </EmailShell>
);

export const template = {
  component: InvoiceGeneratedEmail,
  subject: "Sua fatura mensal Vendy360 está disponível 🧾",
  displayName: "Fatura mensal",
  previewData: {
    recipientEmail: "cliente@loja.com",
    name: "Patrícia",
    invoiceNumber: "2026-06-001",
    amount: "R$ 97,00",
    dueDate: "10/07/2026",
  },
} satisfies TemplateEntry;
