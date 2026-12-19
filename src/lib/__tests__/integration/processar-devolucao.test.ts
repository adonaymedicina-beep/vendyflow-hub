/**
 * Integration test — processar_devolucao RPC
 *
 * Reproduz o bug de dupla contagem de crédito e verifica idempotência +
 * crédito apenas dos itens efetivamente devolvidos.
 *
 * Requer SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY no ambiente.
 */
import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const run = url && key ? describe : describe.skip;

run("processar_devolucao", () => {
  const admin = createClient(url!, key!, { auth: { persistSession: false } });

  let tenantId = "";
  let clienteId = "";
  let vendaId = "";
  let varianteId = "";
  let trocaId = "";
  const PRECO = 20000; // R$ 200,00 em centavos
  const QTD_VENDIDA = 5;
  const QTD_DEVOLVIDA = 1;

  beforeAll(async () => {
    const { data: tenant } = await admin
      .from("tenants")
      .insert({ nome: "TST devolucao " + Date.now() })
      .select("id")
      .single();
    tenantId = tenant!.id;

    const { data: cliente } = await admin
      .from("clientes")
      .insert({ tenant_id: tenantId, nome: "Cliente Teste" })
      .select("id")
      .single();
    clienteId = cliente!.id;

    const { data: prod } = await admin
      .from("produtos")
      .insert({
        tenant_id: tenantId,
        nome: "Produto Teste",
        preco_venda: PRECO,
      })
      .select("id")
      .single();

    const { data: variante } = await admin
      .from("produto_variantes")
      .insert({
        tenant_id: tenantId,
        produto_id: prod!.id,
        nome: "Único",
        estoque: 0,
      })
      .select("id")
      .single();
    varianteId = variante!.id;

    const { data: venda } = await admin
      .from("vendas")
      .insert({
        tenant_id: tenantId,
        cliente_id: clienteId,
        total: PRECO * QTD_VENDIDA,
        status: "concluida",
      })
      .select("id")
      .single();
    vendaId = venda!.id;

    await admin.from("itens_venda").insert({
      tenant_id: tenantId,
      venda_id: vendaId,
      produto_id: prod!.id,
      variante_id: varianteId,
      quantidade: QTD_VENDIDA,
      preco_unitario: PRECO,
      subtotal: PRECO * QTD_VENDIDA,
      desconto: 0,
      total: PRECO * QTD_VENDIDA,
    });

    const { data: troca } = await admin
      .from("trocas")
      .insert({
        tenant_id: tenantId,
        cliente_id: clienteId,
        venda_id: vendaId,
        tipo: "devolucao",
        motivo: "teste",
        status: "aprovada",
      })
      .select("id")
      .single();
    trocaId = troca!.id;
  });

  it("credita SÓ o valor dos itens devolvidos e restaura estoque por delta", async () => {
    const { error } = await admin.rpc(
      "processar_devolucao" as never,
      {
        _troca_id: trocaId,
        _itens: [{ variante_id: varianteId, quantidade: QTD_DEVOLVIDA, preco_unitario: PRECO }],
      } as never,
    );
    expect(error).toBeNull();

    const { data: saldo } = await admin
      .from("credito_cliente")
      .select("saldo")
      .eq("cliente_id", clienteId)
      .single();
    // Bug antigo daria PRECO*QTD_VENDIDA*2. Correto: PRECO*QTD_DEVOLVIDA, uma vez.
    expect(saldo!.saldo).toBe(PRECO * QTD_DEVOLVIDA);

    const { data: variante } = await admin
      .from("produto_variantes")
      .select("estoque")
      .eq("id", varianteId)
      .single();
    expect(variante!.estoque).toBe(QTD_DEVOLVIDA);

    const { count } = await admin
      .from("credito_movimentos")
      .select("*", { count: "exact", head: true })
      .eq("cliente_id", clienteId);
    expect(count).toBe(1);
  });

  it("é idempotente: segunda chamada falha e não credita de novo", async () => {
    const { error } = await admin.rpc(
      "processar_devolucao" as never,
      {
        _troca_id: trocaId,
        _itens: [{ variante_id: varianteId, quantidade: QTD_DEVOLVIDA, preco_unitario: PRECO }],
      } as never,
    );
    expect(error).not.toBeNull();
    expect(error!.message).toMatch(/devolucao_ja_processada/);

    const { data: saldo } = await admin
      .from("credito_cliente")
      .select("saldo")
      .eq("cliente_id", clienteId)
      .single();
    expect(saldo!.saldo).toBe(PRECO * QTD_DEVOLVIDA);
  });
});
