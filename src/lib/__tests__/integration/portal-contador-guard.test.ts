/**
 * Regressão H-3 / L-9: guard do /portal-contador/$tenantSlug deve autorizar
 * contadores com vínculo ativo em portal_contador_acessos para o tenant do
 * slug e bloquear acesso a slugs sem vínculo.
 *
 * Este teste valida a lógica ao nível de dados (mesma consulta que o
 * beforeLoad faz via cliente autenticado), já que o guard roda no browser.
 */
import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { createTenantFixture } from "./_fixture";
import { admin, makeUserClient } from "./_client";

async function criarContador(tenantId: string) {
  const email = `contador+${randomUUID()}@vendytest.local`;
  const password = "cont-pass-" + randomUUID();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`contador auth: ${error?.message}`);
  const uid = data.user.id;

  const { error: aErr } = await admin.from("portal_contador_acessos").insert({
    tenant_id: tenantId,
    user_id: uid,
    nome_contador: "Contador Teste",
    email_contador: email,
    ativo: true,
  });
  if (aErr) throw aErr;

  const { data: sign, error: sErr } = await admin.auth.signInWithPassword({
    email,
    password,
  });
  if (sErr || !sign.session) throw new Error(`contador signIn: ${sErr?.message}`);
  return { uid, session: sign.session, client: makeUserClient(sign.session) };
}

async function guardAllows(client: ReturnType<typeof makeUserClient>, slug: string) {
  const { data: tenant } = await client
    .from("tenants")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (!tenant) return false;
  const { data: uid } = await client.auth.getUser();
  const userId = uid.user!.id;
  const { data: acesso } = await client
    .from("portal_contador_acessos")
    .select("id")
    .eq("user_id", userId)
    .eq("tenant_id", tenant.id)
    .eq("ativo", true)
    .maybeSingle();
  if (acesso) return true;
  const { data: member } = await client
    .from("tenant_members")
    .select("role")
    .eq("user_id", userId)
    .eq("tenant_id", tenant.id)
    .eq("role", "admin")
    .maybeSingle();
  return !!member;
}

describe("portal-contador guard", () => {
  it("contador com vínculo ativo entra no slug do próprio tenant", async () => {
    const fx = await createTenantFixture();
    const { data: t } = await admin.from("tenants").select("slug").eq("id", fx.tenantId).single();
    const contador = await criarContador(fx.tenantId);

    expect(await guardAllows(contador.client, t!.slug)).toBe(true);
  });

  it("contador NÃO entra em slug de tenant sem vínculo", async () => {
    const fxA = await createTenantFixture();
    const fxB = await createTenantFixture();
    const { data: tB } = await admin.from("tenants").select("slug").eq("id", fxB.tenantId).single();
    const contador = await criarContador(fxA.tenantId);

    expect(await guardAllows(contador.client, tB!.slug)).toBe(false);
  });
});
