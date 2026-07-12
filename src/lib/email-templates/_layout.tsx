/**
 * VENDY360-DOC — Template de Email — _layout
 * Arquivo: src/lib/email-templates/_layout.tsx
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

export const main = {
  backgroundColor: "#E8EDF5",
  fontFamily:
    '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
  margin: 0,
  padding: "24px 12px",
};
export const email = {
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
const hd = (variant: HeaderVariant) => ({
  background:
    variant === "success"
      ? "linear-gradient(150deg,#065F46 0%,#059669 60%,#10B981 100%)"
      : variant === "warning"
        ? "linear-gradient(150deg,#7C2D12 0%,#C2410C 60%,#EA580C 100%)"
        : variant === "danger"
          ? "linear-gradient(150deg,#7F1D1D 0%,#B91C1C 60%,#DC2626 100%)"
          : "linear-gradient(150deg,#0A1F5C 0%,#1240B8 60%,#1A56DB 100%)",
  padding: "36px 40px 32px",
  textAlign: "center" as const,
});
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
  border: "1.5px solid rgba(255,255,255,0.22)",
  textAlign: "center" as const,
  fontSize: "28px",
  margin: "0 auto 18px",
  color: "#ffffff",
};
const hdTitle = {
  fontSize: "22px",
  fontWeight: 800 as const,
  color: "#ffffff",
  margin: "0 0 8px",
  letterSpacing: "-0.4px",
};
const hdSub = {
  fontSize: "13px",
  color: "rgba(255,255,255,0.75)",
  lineHeight: "1.6",
  margin: 0,
};
const bd = { padding: "32px 40px" };
const bodyP = {
  fontSize: "14px",
  color: "#475569",
  lineHeight: "1.75",
  margin: "0 0 20px",
};
const ctaWrap = { textAlign: "center" as const, margin: "8px 0 18px" };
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
const divider = {
  border: "none",
  borderTop: "1px solid #F1F5F9",
  margin: "20px 0",
};
const ft = {
  backgroundColor: "#F8FAFC",
  borderTop: "1px solid #E2E8F0",
  padding: "22px 40px 26px",
  textAlign: "center" as const,
};
const ftLogo = {
  fontSize: "14px",
  fontWeight: 800 as const,
  color: "#0D1117",
  margin: "0 0 10px",
};
const ftLinks = { fontSize: "11px", color: "#94A3B8", margin: "0 0 10px" };
const ftLink = {
  color: "#94A3B8",
  textDecoration: "none",
  padding: "0 8px",
};
const ftCopy = {
  fontSize: "10.5px",
  color: "#CBD5E1",
  lineHeight: "1.7",
  margin: 0,
};

export type HeaderVariant = "default" | "success" | "warning" | "danger";

interface ShellProps {
  preview: string;
  icon: string;
  title: string;
  subtitle: string;
  recipient: string;
  variant?: HeaderVariant;
  ctaLabel?: string;
  ctaUrl?: string;
  children: React.ReactNode;
}

export const EmailShell = ({
  preview,
  icon,
  title,
  subtitle,
  recipient,
  variant = "default",
  ctaLabel,
  ctaUrl,
  children,
}: ShellProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={main}>
      <Container style={email}>
        <Section style={hdAccent}>&nbsp;</Section>
        <Section style={hd(variant)}>
          <Heading as="h2" style={logoText}>
            Vendy<span style={logoBlue}>360</span>
          </Heading>
          <Text style={iconCircle}>{icon}</Text>
          <Heading as="h1" style={hdTitle}>
            {title}
          </Heading>
          <Text style={hdSub}>{subtitle}</Text>
        </Section>

        <Section style={bd}>
          {children}
          {ctaLabel && ctaUrl ? (
            <Section style={ctaWrap}>
              <Button style={ctaBtn} href={ctaUrl}>
                {ctaLabel}
              </Button>
            </Section>
          ) : null}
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

export const P = ({ children }: { children: React.ReactNode }) => (
  <Text style={bodyP}>{children}</Text>
);
export const Strong = ({ children }: { children: React.ReactNode }) => (
  <span style={{ color: "#0D1117", fontWeight: 700 }}>{children}</span>
);
export const Divider = () => <Hr style={divider} />;

export const InfoBox = ({
  tone = "info",
  children,
}: {
  tone?: "info" | "warning" | "success" | "danger";
  children: React.ReactNode;
}) => {
  const palette = {
    info: { bg: "#EBF5FF", border: "#B5D4F4", color: "#0C447C" },
    warning: { bg: "#FFF7ED", border: "#FED7AA", color: "#9A3412" },
    success: { bg: "#ECFDF5", border: "#A7F3D0", color: "#065F46" },
    danger: { bg: "#FEF2F2", border: "#FECACA", color: "#991B1B" },
  }[tone];
  return (
    <Section
      style={{
        backgroundColor: palette.bg,
        border: `1px solid ${palette.border}`,
        borderRadius: "10px",
        padding: "14px 16px",
        margin: "0 0 16px",
      }}
    >
      <Text style={{ fontSize: "12.5px", color: palette.color, lineHeight: "1.6", margin: 0 }}>
        {children}
      </Text>
    </Section>
  );
};
