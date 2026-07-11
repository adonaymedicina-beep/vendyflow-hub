/**
 * VENDY360-DOC — Matriz de permissões por papel
 * Arquivo: src/lib/permissions.ts
 *
 * Fonte da verdade para autorização no cliente. NÃO substitui a RLS: é UX +
 * defesa em profundidade. Toda ação sensível também é validada por policy no
 * banco (ver migration 20260711124519_*).
 *
 * Papéis (tenant_members.role):
 *  - admin    → tudo
 *  - gerente  → operação + financeiro (leitura/escrita); RH leitura; sem plano/backup
 *  - vendedor → PDV, CRM, estoque (leitura), metas próprias
 *  - caixa    → PDV, caixa; sem financeiro consolidado nem RH
 */

export { ROLES, isRole } from "./roles";
export type { Role } from "./roles";
import type { Role } from "./roles";

export type Resource =
  // Operação
  | "pdv"
  | "caixa"
  | "vendas.historico"
  | "malinhas"
  // CRM
  | "crm"
  | "campanhas"
  | "cupons"
  | "fidelidade"
  | "automacoes"
  // Estoque
  | "estoque.leitura"
  | "estoque.escrita"
  | "produtos"
  | "compras"
  | "conferencia"
  | "etiquetas"
  // Financeiro
  | "financeiro.dashboard"
  | "financeiro.dre"
  | "financeiro.comissoes"
  | "financeiro.custos"
  | "financeiro.recebimentos"
  | "financeiro.crediario"
  | "financeiro.taxas"
  | "financeiro.carteira"
  | "financeiro.contas_receber"
  | "financeiro.portal_contador"
  // RH
  | "rh.leitura"
  | "rh.escrita"
  | "rh.folha"
  | "rh.ponto"
  | "rh.ferias"
  | "rh.advertencias"
  // Metas
  | "metas"
  // Fiscal
  | "fiscal.notas"
  | "fiscal.calendario"
  // Configurações / Admin
  | "equipe"
  | "configuracoes"
  | "backups"
  | "importacao"
  | "assinatura"
  | "consumo_ia"
  // IA & Lubot
  | "assistente"
  | "lubot";

const MATRIX: Record<Role, ReadonlySet<Resource>> = {
  admin: new Set<Resource>([
    "pdv","caixa","vendas.historico","malinhas",
    "crm","campanhas","cupons","fidelidade","automacoes",
    "estoque.leitura","estoque.escrita","produtos","compras","conferencia","etiquetas",
    "financeiro.dashboard","financeiro.dre","financeiro.comissoes","financeiro.custos",
    "financeiro.recebimentos","financeiro.crediario","financeiro.taxas","financeiro.carteira",
    "financeiro.contas_receber","financeiro.portal_contador",
    "rh.leitura","rh.escrita","rh.folha","rh.ponto","rh.ferias","rh.advertencias",
    "metas","fiscal.notas","fiscal.calendario",
    "equipe","configuracoes","backups","importacao","assinatura","consumo_ia",
    "assistente","lubot",
  ]),
  gerente: new Set<Resource>([
    "pdv","caixa","vendas.historico","malinhas",
    "crm","campanhas","cupons","fidelidade","automacoes",
    "estoque.leitura","estoque.escrita","produtos","compras","conferencia","etiquetas",
    "financeiro.dashboard","financeiro.dre","financeiro.comissoes","financeiro.custos",
    "financeiro.recebimentos","financeiro.crediario","financeiro.taxas","financeiro.carteira",
    "financeiro.contas_receber","financeiro.portal_contador",
    "rh.leitura","rh.ponto","rh.ferias","rh.advertencias", // leitura de RH; sem folha
    "metas","fiscal.notas","fiscal.calendario",
    "assistente","lubot",
  ]),
  vendedor: new Set<Resource>([
    "pdv","vendas.historico","malinhas",
    "crm","cupons","fidelidade",
    "estoque.leitura","produtos",
    "metas",
    "assistente",
  ]),
  caixa: new Set<Resource>([
    "pdv","caixa","vendas.historico",
    "crm","cupons",
    "estoque.leitura","produtos",
    "assistente",
  ]),
};

export function can(role: Role | null | undefined, resource: Resource): boolean {
  if (!role) return false;
  const set = MATRIX[role];
  return !!set && set.has(resource);
}

/**
 * Casa um pathname a um recurso. Retorna null quando a rota é pública dentro
 * do /app (dashboard, alertas, ajuda etc.) e não exige gate.
 */
export function resourceForPath(pathname: string): Resource | null {
  const p = pathname.replace(/\/+$/, "");

  // RH
  if (p === "/app/rh/folha") return "rh.folha";
  if (p.startsWith("/app/rh/ponto")) return "rh.ponto";
  if (p.startsWith("/app/rh/ferias")) return "rh.ferias";
  if (p.startsWith("/app/rh/advertencias")) return "rh.advertencias";
  if (p.startsWith("/app/rh")) return "rh.leitura";

  // Financeiro (leaf → específico; painel → dashboard)
  if (p === "/app/financeiro/dre") return "financeiro.dre";
  if (p === "/app/financeiro/comissoes") return "financeiro.comissoes";
  if (p === "/app/financeiro/custos") return "financeiro.custos";
  if (p === "/app/financeiro/recebimentos") return "financeiro.recebimentos";
  if (p === "/app/financeiro/crediario") return "financeiro.crediario";
  if (p === "/app/financeiro/taxas") return "financeiro.taxas";
  if (p === "/app/financeiro/carteira") return "financeiro.carteira";
  if (p === "/app/financeiro/contas-receber") return "financeiro.contas_receber";
  if (p === "/app/portal-contador") return "financeiro.portal_contador";
  if (p.startsWith("/app/financeiro")) return "financeiro.dashboard";

  // Admin / config
  if (p === "/app/equipe") return "equipe";
  if (p === "/app/backups") return "backups";
  if (p === "/app/importacao") return "importacao";
  if (p === "/app/admin/consumo-ia") return "consumo_ia";
  if (p === "/app/configuracoes/cancelamento") return "assinatura";
  if (p.startsWith("/app/configuracoes")) return "configuracoes";

  // Fiscal
  if (p === "/app/fiscal/notas") return "fiscal.notas";
  if (p === "/app/fiscal/calendario") return "fiscal.calendario";

  return null;
}
