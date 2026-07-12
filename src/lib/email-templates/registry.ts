/**
 * VENDY360-DOC — Template de Email — registry
 * Arquivo: src/lib/email-templates/registry.ts
 *
 * Template React Email para envio transacional/auth.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import type { ComponentType } from "react";

import { template as welcome } from "./welcome";
import { template as trialEnding } from "./trial-ending";
import { template as trialExpired } from "./trial-expired";
import { template as subscriptionActivated } from "./subscription-activated";
import { template as invoiceGenerated } from "./invoice-generated";
import { template as paymentFailed } from "./payment-failed";
import { template as subscriptionCanceled } from "./subscription-canceled";
import { template as accountReactivated } from "./account-reactivated";

export interface TemplateEntry {
  component: ComponentType<any>;
  subject: string | ((data: Record<string, any>) => string);
  displayName?: string;
  previewData?: Record<string, any>;
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string;
}

export const TEMPLATES: Record<string, TemplateEntry> = {
  welcome,
  "trial-ending": trialEnding,
  "trial-expired": trialExpired,
  "subscription-activated": subscriptionActivated,
  "invoice-generated": invoiceGenerated,
  "payment-failed": paymentFailed,
  "subscription-canceled": subscriptionCanceled,
  "account-reactivated": accountReactivated,
};
