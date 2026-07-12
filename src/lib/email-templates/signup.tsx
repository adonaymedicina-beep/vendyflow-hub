/**
 * VENDY360-DOC — Template de Email — signup
 * Arquivo: src/lib/email-templates/signup.tsx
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
  Row,
  Column,
} from "@react-email/components";

interface SignupEmailProps {
  siteName?: string;
  siteUrl?: string;
  recipient: string;
  confirmationUrl: string;
}

const main = {
  backgroundColor: "#E8EDF5",
  fontFamily:
    '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
  margin: 0,
  padding: "24px 12px",
};
const wrapper = { width: "100%", maxWidth: "600px", margin: "0 auto" };
const email = {
  width: "100%",
  maxWidth: "600px",
  backgroundColor: "#ffffff",
  borderRadius: "16px",
  overflow: "hidden" as const,
  margin: "0 auto",
};

const hdAccent = {
  height: "4px",
  background: "linear-gradient(90deg,#1A56DB 0%,#60A5FA 50%,#1A56DB 100%)",
  lineHeight: "4px",
  fontSize: 0,
};
const hdInner = { backgroundColor: "#0A1F5C", padding: "36px 40px 36px" };
const logoText = {
  fontSize: "22px",
  fontWeight: 900 as const,
  color: "#ffffff",
  margin: "0 0 28px",
  letterSpacing: "-0.3px",
};
const logoBlue = { color: "#60A5FA" };

const eyebrow = {
  fontSize: "11px",
  fontWeight: 700 as const,
  color: "#60A5FA",
  textTransform: "uppercase" as const,
  letterSpacing: "1px",
  margin: "0 0 8px",
};
const hdTitle = {
  fontSize: "24px",
  fontWeight: 900 as const,
  color: "#ffffff",
  margin: "0 0 8px",
  letterSpacing: "-0.4px",
  lineHeight: "1.25",
};
const hdTitleSpan = { color: "#60A5FA" };
const hdSub = { fontSize: "13px", color: "rgba(255,255,255,0.65)", lineHeight: "1.65", margin: 0 };

const trialBand = { backgroundColor: "#1A56DB", padding: "14px 40px" };
const trialText = { fontSize: "12px", fontWeight: 700 as const, color: "#ffffff", margin: 0 };
const trialBadge = {
  display: "inline-block",
  backgroundColor: "rgba(255,255,255,0.18)",
  border: "1px solid rgba(255,255,255,0.28)",
  borderRadius: "100px",
  padding: "4px 12px",
  fontSize: "10px",
  fontWeight: 800 as const,
  color: "#ffffff",
  textTransform: "uppercase" as const,
  letterSpacing: "0.5px",
};

const bd = { padding: "36px 40px" };
const greeting = {
  fontSize: "16px",
  fontWeight: 700 as const,
  color: "#101828",
  margin: "0 0 12px",
};
const bodyP = { fontSize: "14px", color: "#667085", lineHeight: "1.75", margin: "0 0 24px" };

const ctaSection = { textAlign: "center" as const, margin: "8px 0 24px" };
const ctaBtn = {
  backgroundColor: "#1A56DB",
  color: "#ffffff",
  fontSize: "15px",
  fontWeight: 800 as const,
  padding: "16px 44px",
  borderRadius: "10px",
  textDecoration: "none",
  display: "inline-block",
};
const ctaExpire = { fontSize: "11px", color: "#9CA3AF", margin: "12px 0 0" };
const ctaExpireBadge = {
  display: "inline-block",
  backgroundColor: "#FFF7ED",
  border: "1px solid #FED7AA",
  borderRadius: "100px",
  padding: "3px 10px",
  fontSize: "11px",
  fontWeight: 700 as const,
  color: "#C2410C",
  marginLeft: "4px",
};

const summary = {
  backgroundColor: "#FAFAFA",
  border: "1px solid #E4E7EC",
  borderRadius: "14px",
  overflow: "hidden" as const,
  margin: "0 0 28px",
};
const summaryHead = {
  backgroundColor: "#EBF5FF",
  padding: "10px 20px",
  fontSize: "11px",
  fontWeight: 700 as const,
  color: "#0C447C",
  textTransform: "uppercase" as const,
  letterSpacing: "0.7px",
  margin: 0,
};
const sRow = { padding: "12px 20px", borderBottom: "1px solid #F2F4F7" };
const sLabel = { color: "#9CA3AF", fontSize: "13px", fontWeight: 500 as const };
const sVal = {
  color: "#101828",
  fontSize: "13px",
  fontWeight: 700 as const,
  textAlign: "right" as const,
};
const sValBlue = { ...sVal, color: "#1A56DB" };
const sValGreen = { ...sVal, color: "#16A34A" };

const featuresTitle = {
  fontSize: "13px",
  fontWeight: 700 as const,
  color: "#101828",
  margin: "0 0 14px",
};
const featCard = {
  border: "1px solid #E4E7EC",
  borderRadius: "12px",
  padding: "14px 16px",
  backgroundColor: "#ffffff",
};
const featIcon = {
  fontSize: "22px",
  lineHeight: "34px",
  width: "34px",
  height: "34px",
  backgroundColor: "#EBF5FF",
  borderRadius: "8px",
  textAlign: "center" as const,
  display: "inline-block",
  marginRight: "10px",
  verticalAlign: "middle" as const,
};
const featName = {
  fontSize: "12px",
  fontWeight: 700 as const,
  color: "#101828",
  margin: "0 0 2px",
};
const featDesc = { fontSize: "11px", color: "#9CA3AF", lineHeight: "1.45", margin: 0 };

const alert = {
  backgroundColor: "#FFFBEB",
  borderLeft: "3px solid #F59E0B",
  borderRadius: "0 10px 10px 0",
  padding: "14px 18px",
  margin: "28px 0",
};
const alertText = { fontSize: "12px", color: "#78350F", lineHeight: "1.65", margin: 0 };

const linkFallback = {
  backgroundColor: "#F9FAFB",
  borderRadius: "10px",
  padding: "14px 18px",
  margin: "0 0 28px",
};
const lfLabel = {
  fontSize: "11px",
  fontWeight: 700 as const,
  color: "#9CA3AF",
  textTransform: "uppercase" as const,
  letterSpacing: "0.5px",
  margin: "0 0 6px",
};
const lfUrl = {
  fontSize: "11px",
  color: "#1A56DB",
  wordBreak: "break-all" as const,
  backgroundColor: "#EBF5FF",
  borderRadius: "6px",
  padding: "8px 10px",
  fontFamily: "monospace",
  margin: 0,
};

const ft = {
  backgroundColor: "#F9FAFB",
  borderTop: "1px solid #E4E7EC",
  padding: "28px 40px",
  textAlign: "center" as const,
};
const ftLogo = { fontSize: "15px", fontWeight: 900 as const, color: "#101828", margin: "0 0 14px" };
const ftLinks = { fontSize: "11px", color: "#9CA3AF", margin: "0 0 12px" };
const ftLink = { color: "#9CA3AF", textDecoration: "none", padding: "0 8px" };
const ftCopy = { fontSize: "10px", color: "#C4C9D4", lineHeight: "1.7", margin: 0 };

const features = [
  { icon: "🛒", name: "PDV Completo", desc: "Venda rápido com múltiplas formas de pagamento" },
  { icon: "📦", name: "Estoque em tempo real", desc: "Alertas de ruptura e inventário automático" },
  { icon: "📱", name: "WhatsApp automático", desc: "Cobranças e promoções sem esforço manual" },
  { icon: "📊", name: "Relatórios e metas", desc: "Dashboards visuais que mostram onde crescer" },
];

export const SignupEmail = ({ recipient, confirmationUrl }: SignupEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Confirme seu e-mail para ativar o Vendy360 — 7 dias grátis</Preview>
    <Body style={main}>
      <Container style={wrapper}>
        <Section style={email}>
          {/* HEADER */}
          <Section style={hdAccent}>&nbsp;</Section>
          <Section style={hdInner}>
            <Heading as="h2" style={logoText}>
              Vendy<span style={logoBlue}>360</span>
            </Heading>
            <Text style={eyebrow}>Verificação de e-mail</Text>
            <Heading as="h1" style={hdTitle}>
              Quase lá, <span style={hdTitleSpan}>{recipient}!</span>
            </Heading>
            <Text style={hdSub}>
              Confirme seu endereço para ativar sua conta e começar os 7 dias grátis.
            </Text>
          </Section>

          {/* TRIAL BAND */}
          <Section style={trialBand}>
            <Row>
              <Column>
                <Text style={trialText}>🎁 7 dias grátis ativados após a confirmação</Text>
              </Column>
              <Column align="right">
                <span style={trialBadge}>Sem cartão</span>
              </Column>
            </Row>
          </Section>

          {/* BODY */}
          <Section style={bd}>
            <Text style={greeting}>Olá! 👋</Text>
            <Text style={bodyP}>
              Recebemos seu cadastro no <strong>Vendy360</strong>. Para garantir a segurança da sua
              loja e liberar o acesso completo ao sistema, precisamos confirmar que esse é o seu
              endereço de e-mail.
            </Text>

            {/* CTA */}
            <Section style={ctaSection}>
              <Button style={ctaBtn} href={confirmationUrl}>
                Confirmar meu e-mail →
              </Button>
              <Text style={ctaExpire}>
                Este link expira em <span style={ctaExpireBadge}>⏱ 24 horas</span>
              </Text>
            </Section>

            {/* SUMMARY */}
            <Section style={summary}>
              <Text style={summaryHead}>📋 Resumo do seu cadastro</Text>
              <Row style={sRow}>
                <Column>
                  <Text style={sLabel}>E-mail</Text>
                </Column>
                <Column align="right">
                  <Text style={sVal}>{recipient}</Text>
                </Column>
              </Row>
              <Row style={sRow}>
                <Column>
                  <Text style={sLabel}>Plano</Text>
                </Column>
                <Column align="right">
                  <Text style={sValBlue}>Trial — 7 dias grátis</Text>
                </Column>
              </Row>
              <Row style={sRow}>
                <Column>
                  <Text style={sLabel}>Cartão</Text>
                </Column>
                <Column align="right">
                  <Text style={sValGreen}>✓ Não é necessário</Text>
                </Column>
              </Row>
              <Row style={{ ...sRow, borderBottom: "none" }}>
                <Column>
                  <Text style={sLabel}>Suporte</Text>
                </Column>
                <Column align="right">
                  <Text style={sVal}>WhatsApp + E-mail</Text>
                </Column>
              </Row>
            </Section>

            {/* FEATURES */}
            <Text style={featuresTitle}>O que te espera no sistema</Text>
            {features.map((f, i) => (
              <Section key={i} style={{ ...featCard, marginBottom: "8px" }}>
                <Row>
                  <Column style={{ width: "44px", verticalAlign: "top" }}>
                    <span style={featIcon}>{f.icon}</span>
                  </Column>
                  <Column>
                    <Text style={featName}>{f.name}</Text>
                    <Text style={featDesc}>{f.desc}</Text>
                  </Column>
                </Row>
              </Section>
            ))}

            {/* ALERT */}
            <Section style={alert}>
              <Text style={alertText}>
                ⚠️ <strong>Atenção:</strong> seu período de 7 dias começa a contar a partir da
                confirmação. Confirme agora para não perder nenhum dia gratuito. Caso não tenha
                feito este cadastro, ignore este e-mail com segurança.
              </Text>
            </Section>

            {/* LINK FALLBACK */}
            <Section style={linkFallback}>
              <Text style={lfLabel}>Se o botão não funcionar, copie o link:</Text>
              <Text style={lfUrl}>{confirmationUrl}</Text>
            </Section>
          </Section>

          {/* FOOTER */}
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
                Ajuda
              </Link>
            </Text>
            <Hr style={{ border: "none", borderTop: "1px solid #E4E7EC", margin: "14px 0" }} />
            <Text style={ftCopy}>
              © 2026 Vendy360 · Vendy360 Tecnologia Ltda
              <br />
              São Luís, Maranhão — Brasil
              <br />
              Você recebeu este e-mail porque se cadastrou em{" "}
              <Link href="https://vendy360.com.br" style={{ color: "#C4C9D4" }}>
                vendy360.com.br
              </Link>
              .
            </Text>
          </Section>
        </Section>
      </Container>
    </Body>
  </Html>
);

export default SignupEmail;
