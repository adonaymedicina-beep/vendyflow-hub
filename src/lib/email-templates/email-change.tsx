/**
 * VENDY360-DOC — Template de Email — email-change
 * Arquivo: src/lib/email-templates/email-change.tsx
 *
 * Template React Email para envio transacional/auth.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import * as React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

interface EmailChangeEmailProps {
  siteName?: string;
  siteUrl?: string;
  recipient: string;
  confirmationUrl: string;
  newEmail?: string;
}

const main = {
  backgroundColor: "#E8EDF5",
  fontFamily:
    '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
  margin: 0,
  padding: "24px 12px",
};
const email = {
  width: "100%",
  maxWidth: "560px",
  backgroundColor: "#ffffff",
  borderRadius: "16px",
  overflow: "hidden" as const,
  margin: "0 auto",
};
const hdAccent = {
  height: "3px",
  background: "linear-gradient(90deg,#1A56DB,#60A5FA,#1A56DB)",
  lineHeight: "3px",
  fontSize: 0,
};
const hd = {
  background: "linear-gradient(150deg,#0A1F5C 0%,#1240B8 60%,#1A56DB 100%)",
  padding: "36px 40px 32px",
  textAlign: "center" as const,
};
const logoText = {
  fontSize: "18px",
  fontWeight: 800 as const,
  color: "#ffffff",
  margin: "0 0 28px",
  letterSpacing: "-0.3px",
};
const logoBlue = { color: "#93C5FD" };
const iconCircle = {
  width: "64px",
  height: "64px",
  lineHeight: "60px",
  borderRadius: "50%",
  backgroundColor: "rgba(255,255,255,0.08)",
  border: "1.5px solid rgba(255,255,255,0.18)",
  textAlign: "center" as const,
  fontSize: "28px",
  margin: "0 auto 18px",
  color: "#93C5FD",
};
const hdTitle = {
  fontSize: "22px",
  fontWeight: 800 as const,
  color: "#ffffff",
  margin: "0 0 8px",
  letterSpacing: "-0.4px",
};
const hdSub = { fontSize: "13px", color: "rgba(255,255,255,0.6)", lineHeight: "1.6", margin: 0 };

const bd = { padding: "32px 40px" };
const bodyP = { fontSize: "14px", color: "#475569", lineHeight: "1.75", margin: "0 0 24px" };
const bodyStrong = { color: "#0D1117", fontWeight: 700 as const };

const ctaWrap = { textAlign: "center" as const, margin: "0 0 18px" };
const ctaBtn = {
  backgroundColor: "#1A56DB",
  color: "#ffffff",
  fontSize: "15px",
  fontWeight: 700 as const,
  padding: "15px 44px",
  borderRadius: "11px",
  textDecoration: "none",
  display: "inline-block",
};
const expireNote = {
  fontSize: "12px",
  color: "#94A3B8",
  textAlign: "center" as const,
  margin: "0 0 24px",
};
const expireStrong = { color: "#D97706", fontWeight: 600 as const };

const divider = { border: "none", borderTop: "1px solid #F1F5F9", margin: "0 0 20px" };

const infoBox = {
  backgroundColor: "#EBF5FF",
  border: "1px solid #B5D4F4",
  borderRadius: "10px",
  padding: "14px 16px",
  margin: "0 0 16px",
};
const infoText = { fontSize: "12.5px", color: "#0C447C", lineHeight: "1.6", margin: 0 };

const secNote = {
  backgroundColor: "#F8FAFC",
  border: "1px solid #E2E8F0",
  borderRadius: "10px",
  padding: "14px 16px",
};
const secNoteText = { fontSize: "12px", color: "#64748B", lineHeight: "1.6", margin: 0 };

const ft = {
  backgroundColor: "#F8FAFC",
  borderTop: "1px solid #E2E8F0",
  padding: "22px 40px 26px",
  textAlign: "center" as const,
};
const ftLogo = { fontSize: "14px", fontWeight: 800 as const, color: "#0D1117", margin: "0 0 10px" };
const ftLinks = { fontSize: "11px", color: "#94A3B8", margin: "0 0 10px" };
const ftLink = { color: "#94A3B8", textDecoration: "none", padding: "0 8px" };
const ftCopy = { fontSize: "10.5px", color: "#CBD5E1", lineHeight: "1.7", margin: 0 };

export const EmailChangeEmail = ({
  recipient,
  newEmail,
  confirmationUrl,
}: EmailChangeEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Confirme seu novo e-mail — Vendy360</Preview>
    <Body style={main}>
      <Container style={email}>
        <Section style={hdAccent}>&nbsp;</Section>
        <Section style={hd}>
          <Heading as="h2" style={logoText}>
            Vendy<span style={logoBlue}>360</span>
          </Heading>
          <Text style={iconCircle}>✉️</Text>
          <Heading as="h1" style={hdTitle}>
            Confirme seu novo e-mail
          </Heading>
          <Text style={hdSub}>Recebemos uma solicitação para alterar o e-mail da sua conta.</Text>
        </Section>

        <Section style={bd}>
          <Text style={bodyP}>
            Você pediu para alterar o e-mail de <span style={bodyStrong}>{recipient}</span>
            {newEmail ? (
              <>
                {" "}
                para <span style={bodyStrong}>{newEmail}</span>
              </>
            ) : null}
            . Confirme clicando no botão abaixo para concluir a alteração.
          </Text>

          <Section style={ctaWrap}>
            <Button style={ctaBtn} href={confirmationUrl}>
              Confirmar novo e-mail
            </Button>
          </Section>

          <Text style={expireNote}>
            ⏱ Este link expira em <span style={expireStrong}>1 hora</span> e pode ser usado apenas
            uma vez.
          </Text>

          <Hr style={divider} />

          <Section style={infoBox}>
            <Text style={infoText}>
              ℹ️ Até você confirmar, o e-mail de acesso continua sendo o atual. Após a confirmação,
              use o novo endereço para entrar no Vendy360.
            </Text>
          </Section>

          <Section style={secNote}>
            <Text style={secNoteText}>
              🛡️ Se você não fez essa solicitação, ignore este e-mail e considere trocar sua senha
              pelo{" "}
              <Link
                href="https://vendy360.com.br/suporte"
                style={{ color: "#1A56DB", textDecoration: "none", fontWeight: 600 }}
              >
                suporte oficial
              </Link>
              .
            </Text>
          </Section>
        </Section>

        <Section style={ft}>
          <Text style={ftLogo}>
            Vendy<span style={{ color: "#1A56DB" }}>360</span>
          </Text>
          <Text style={ftLinks}>
            <Link href="https://vendy360.com.br/privacidade" style={ftLink}>
              Privacidade
            </Link>
            {" · "}
            <Link href="https://vendy360.com.br/termos" style={ftLink}>
              Termos
            </Link>
            {" · "}
            <Link href="https://vendy360.com.br/suporte" style={ftLink}>
              Suporte
            </Link>
          </Text>
          <Text style={ftCopy}>
            © 2026 Vendy360 · São Luís, Maranhão — Brasil
            <br />
            Este e-mail foi enviado para {recipient}
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

export default EmailChangeEmail;
