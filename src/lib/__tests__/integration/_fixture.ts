/**
 * Fixture: cria um tenant isolado com loja, produto+variante (estoque=100,
 * preço R$ 50,00), owner autenticado e sessão de caixa aberta.
 *
 * Cada teste deve chamar `createTenantFixture()` no beforeEach para não
 * compartilhar estado com outros testes.
 */
import { randomUUID } from "node:crypto";
import { admin, makeUserClient } from "./_client";
import type { SupabaseClient, Session } from "@supabase/supabase-js";

export interface Fixture {
  tenantId: string;
  lojaId: string;
  produtoId: string;
  varianteId: string;
  sessaoCaixaId: string;
  ownerId: string;
  ownerEmail: string;
  session: Session;
  /** Cliente supabase autenticado como o owner (respeita RLS + auth.uid()). */
  client: SupabaseClient;
}

export interface FixtureOpts {
  precoVendaCentavos?: number;
  estoqueInicial?: number;
  produtoAtivo?: boolean;
}

export async function createTenantFixture(opts: FixtureOpts = {}): Promise<Fixture> {
  const preco = opts.precoVendaCentavos ?? 5000; // R$ 50,00
  const estoque = opts.estoqueInicial ?? 100;
  const ativo = opts.produtoAtivo ?? true;

  // 1) Usuário owner (auth.admin) + sessão via signInWithPassword.
  const email = `owner+${randomUUID()}@vendytest.local`;
  const password = "test-pass-" + randomUUID();
  const { data: userData, error: userErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (userErr || !userData.user) throw new Error(`createUser: ${userErr?.message}`);
  const ownerId = userData.user.id;

  const { data: signIn, error: signErr } = await admin.auth.signInWithPassword({
    email,
    password,
  });
  if (signErr || !signIn.session) throw new Error(`signIn: ${signErr?.message}`);
  const session = signIn.session;

  // 2) Tenant.
  const tenantId = randomUUID();
  const slug = `t-${tenantId.slice(0, 8)}`;
  const { error: tErr } = await admin.from("tenants").insert({
    id: tenantId,
    store_name: `Tenant ${slug}`,
    slug,
    plan: "pro",
    status: "active",
  });
  if (tErr) throw new Error(`tenant: ${tErr.message}`);

  // 3) tenant_members com owner (ativo=true).
  const { error: mErr } = await admin.from("tenant_members").insert({
    tenant_id: tenantId,
    user_id: ownerId,
    role: "owner",
    ativo: true,
  });
  if (mErr) throw new Error(`tenant_members: ${mErr.message}`);

  // 4) Loja principal.
  const lojaId = randomUUID();
  const { error: lErr } = await admin.from("lojas").insert({
    id: lojaId,
    tenant_id: tenantId,
    nome: "Loja Teste",
    slug: `loja-${slug}`,
    ativa: true,
    is_principal: true,
  });
  if (lErr) throw new Error(`loja: ${lErr.message}`);

  // 5) Produto + variante.
  const produtoId = randomUUID();
  const { error: pErr } = await admin.from("produtos").insert({
    id: produtoId,
    tenant_id: tenantId,
    nome: "Produto Teste",
    preco_venda: preco,
    ativo,
    unidade_medida: "un",
  });
  if (pErr) throw new Error(`produto: ${pErr.message}`);

  const varianteId = randomUUID();
  const { error: vErr } = await admin.from("produto_variantes").insert({
    id: varianteId,
    tenant_id: tenantId,
    produto_id: produtoId,
    nome: "Único",
    estoque,
    ativo: true,
  });
  if (vErr) throw new Error(`variante: ${vErr.message}`);

  // 6) Sessão de caixa aberta (necessária para pagamentos em dinheiro/pix/cartão).
  const sessaoId = randomUUID();
  const { error: sErr } = await admin.from("caixa_sessoes").insert({
    id: sessaoId,
    tenant_id: tenantId,
    loja_id: lojaId,
    usuario_id: ownerId,
    saldo_inicial: 0,
    status: "aberto",
  });
  if (sErr) throw new Error(`sessao: ${sErr.message}`);

  return {
    tenantId,
    lojaId,
    produtoId,
    varianteId,
    sessaoCaixaId: sessaoId,
    ownerId,
    ownerEmail: email,
    session,
    client: makeUserClient(session),
  };
}

/**
 * Cria um cliente (pessoa física) com limite de crédito opcional.
 */
export async function createCliente(
  tenantId: string,
  opts: { limiteCreditoCentavos?: number } = {},
): Promise<string> {
  const id = randomUUID();
  const { error } = await admin.from("clientes").insert({
    id,
    tenant_id: tenantId,
    nome: `Cliente ${id.slice(0, 6)}`,
    limite_credito: opts.limiteCreditoCentavos ?? null,
  });
  if (error) throw new Error(`cliente: ${error.message}`);
  return id;
}

/**
 * Cria um segundo membro (vendedor) do tenant. Retorna user_id.
 */
export async function createVendedor(tenantId: string): Promise<string> {
  const email = `vend+${randomUUID()}@vendytest.local`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: "vend-pass-" + randomUUID(),
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`vendedor auth: ${error?.message}`);
  const uid = data.user.id;
  const { error: mErr } = await admin.from("tenant_members").insert({
    tenant_id: tenantId,
    user_id: uid,
    role: "vendedor",
    ativo: true,
  });
  if (mErr) throw new Error(`vendedor member: ${mErr.message}`);
  return uid;
}

/**
 * Cria um cupom. Valores em REAIS (a RPC multiplica por 100 internamente).
 */
export async function createCupom(
  tenantId: string,
  opts: {
    discountType?: "percentage" | "fixed";
    discountValue?: number; // em reais
    minPurchase?: number | null; // em reais
    usageLimit?: number | null;
    usageCount?: number;
    validityDate?: string | null; // yyyy-mm-dd
    status?: "active" | "inactive";
  } = {},
): Promise<string> {
  const id = randomUUID();
  const { error } = await admin.from("cupons").insert({
    id,
    tenant_id: tenantId,
    nome: `Cupom ${id.slice(0, 6)}`,
    codigo: `C${id.slice(0, 8).toUpperCase()}`,
    trigger_type: "manual",
    discount_type: opts.discountType ?? "percentage",
    discount_value: opts.discountValue ?? 10,
    min_purchase: opts.minPurchase ?? null,
    usage_limit: opts.usageLimit ?? null,
    usage_count: opts.usageCount ?? 0,
    validity_date: opts.validityDate ?? null,
    status: opts.status ?? "active",
  });
  if (error) throw new Error(`cupom: ${error.message}`);
  return id;
}

/**
 * Consulta o estoque atual de uma variante.
 */
export async function getEstoque(varianteId: string): Promise<number> {
  const { data, error } = await admin
    .from("produto_variantes")
    .select("estoque")
    .eq("id", varianteId)
    .single();
  if (error) throw error;
  return data!.estoque as number;
}
