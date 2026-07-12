/**
 * VENDY360-DOC — Template de Email — _styles
 * Arquivo: src/lib/email-templates/_styles.ts
 *
 * Template React Email para envio transacional/auth.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

export const main = {
  backgroundColor: "#ffffff",
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
};
export const container = {
  padding: "32px 28px",
  maxWidth: "560px",
  margin: "0 auto",
};
export const brand = {
  fontSize: "20px",
  fontWeight: 800 as const,
  color: "#1A56DB",
  margin: "0 0 24px",
  letterSpacing: "-0.5px",
};
export const h1 = {
  fontSize: "24px",
  fontWeight: 700 as const,
  color: "#0D1B3E",
  margin: "0 0 16px",
  lineHeight: "1.3",
};
export const text = {
  fontSize: "15px",
  color: "#475467",
  lineHeight: "1.6",
  margin: "0 0 20px",
};
export const link = { color: "#1A56DB", textDecoration: "underline" };
export const button = {
  backgroundColor: "#1A56DB",
  color: "#ffffff",
  fontSize: "15px",
  fontWeight: 700 as const,
  borderRadius: "8px",
  padding: "14px 24px",
  textDecoration: "none",
  display: "inline-block",
};
export const code = {
  display: "inline-block",
  padding: "14px 24px",
  fontSize: "24px",
  fontWeight: 700 as const,
  letterSpacing: "4px",
  color: "#0D1B3E",
  backgroundColor: "#EFF6FF",
  borderRadius: "8px",
  border: "1px solid #BFDBFE",
};
export const footer = {
  fontSize: "12px",
  color: "#98A2B3",
  margin: "32px 0 0",
  lineHeight: "1.5",
};
export const hr = {
  border: "none",
  borderTop: "1px solid #E4E7EC",
  margin: "24px 0",
};
