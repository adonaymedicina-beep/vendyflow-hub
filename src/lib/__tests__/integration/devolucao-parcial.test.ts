/**
 * Integration test — devolução parcial vs total
 *
 * Reproduz o bug do cliente (src/routes/app/trocas.tsx) que passava TODOS os
 * itens da venda para processar_devolucao, mesmo quando só um item era
 * devolvido. O fix é UI: o operador seleciona itens/quantidades e a RPC
 * recebe apenas o subconjunto. Aqui verificamos, no nível da RPC, que:
 *   - devolver 1 de 3 itens credita/repõe SÓ 1;
 *   - devolver todos credita a venda inteira.
 */
import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const run = url && key ? describe : describe.skip;

run("devolução parcial vs total", () => {
  const admin = createClient(url!, key!, { auth: { persistSession: false } });

  const PRECO_A = 10000; // R$ 100,00
  const PRECO_B = 20000; // R$ 200,00
  const PRECO_C = 30000; // R$ 300,00
  const QTD = 1;

  let tenantId = "";
  let clienteA = "";
  let clienteB = "";
  let vendaAId = "";
  let vendaBId = "";
  let varA = "";
  let varB = "";
  let varC = "";
  let varA2 = "";
  let varB2 = "";
  let varC2 = "";
  let trocaParcialId = "";
  let trocaTotalId = "";

  async function seedProduto(preco: number) {
    const { data: prod } = await admin
      .from("produtos")
      .insert({ tenant_id: tenantId, nome: `Prod ${preco}`, preco_venda: preco })
      .select("id")
      .single();
    const { data: v } = await admin
      .from("produto_variantes")
      .insert({ tenant_id: tenantId, produto_id: prod!.id, nome: "Único", estoque: 0 })
      .select("id")
      .single();
    return { produtoId: prod!.id, varianteId: v!.id };
  }

  async function seedVenda(
    clienteId: string,
    itens: { produtoId: string; varianteId: string; preco: number }[],
  ) {
    const total = itens.reduce((s, i) => s + i.preco * QTD, 0);
    const { data: venda } = await admin
      .from("vendas")
      .insert({ tenant_id: tenantId, cliente_id: clienteId, total, status: "concluida" })
      .select("id")
      .single();
    for (const i of itens) {
      await admin.from("itens_venda").insert({
        tenant_id: tenantId,
        venda_id: venda!.id,
        produto_id: i.produtoId,
        variante_id: i.varianteId,
        quantidade: QTD,
        preco_unitario: i.preco,
        subtotal: i.preco * QTD,
        desconto: 0,
        total: i.preco * QTD,
      });
    }
    return venda!.id;
  }

  beforeAll(async () => {
    const { data: tenant } = await admin
      .from("tenants")
      .insert({ nome: "TST devolucao-parcial " + Date.now() })
      .select("id")
      .single();
    tenantId = tenant!.id;

    const { data: cA } = await admin
      .from("clientes")
      .insert({ tenant_id: tenantId, nome: "Cliente Parcial" })
      .select("id")
      .single();
    clienteA = cA!.id;

    const { data: cB } = await admin
      .from("clientes")
      .insert({ tenant_id: tenantId, nome: "Cliente Total" })
      .select("id")
      .single();
    clienteB = cB!.id;

    const a = await seedProduto(PRECO_A);
    const b = await seedProduto(PRECO_B);
    const c = await seedProduto(PRECO_C);
    varA = a.varianteId;
    varB = b.varianteId;
    varC = c.varianteId;
    vendaAId = await seedVenda(clienteA, [
      { produtoId: a.produtoId, varianteId: varA, preco: PRECO_A },
      { produtoId: b.produtoId, varianteId: varB, preco: PRECO_B },
      { produtoId: c.produtoId, varianteId: varC, preco: PRECO_C },
    ]);

    const a2 = await seedProduto(PRECO_A);
    const b2 = await seedProduto(PRECO_B);
    const c2 = await seedProduto(PRECO_C);
    varA2 = a2.varianteId;
    varB2 = b2.varianteId;
    varC2 = c2.varianteId;
    vendaBId = await seedVenda(clienteB, [
      { produtoId: a2.produtoId, varianteId: varA2, preco: PRECO_A },
      { produtoId: b2.produtoId, varianteId: varB2, preco: PRECO_B },
      { produtoId: c2.produtoId, varianteId: varC2, preco: PRECO_C },
    ]);

    const { data: tP } = await admin
      .from("trocas")
      .insert({
        tenant_id: tenantId,
        cliente_id: clienteA,
        venda_id: vendaAId,
        tipo: "devolucao",
        motivo: "parcial",
        status: "aprovada",
      })
      .select("id")
      .single();
    trocaParcialId = tP!.id;

    const { data: tT } = await admin
      .from("trocas")
      .insert({
        tenant_id: tenantId,
        cliente_id: clienteB,
        venda_id: vendaBId,
        tipo: "devolucao",
        motivo: "total",
        status: "aprovada",
      })
      .select("id")
      .single();
    trocaTotalId = tT!.id;
  });

  it("devolução parcial: credita e repõe estoque só do item selecionado", async () => {
    const { error } = await admin.rpc(
      "processar_devolucao" as never,
      {
        _troca_id: trocaParcialId,
        _itens: [{ variante_id: varB, quantidade: QTD, preco_unitario: PRECO_B }],
      } as never,
    );
    expect(error).toBeNull();

    const { data: saldo } = await admin
      .from("credito_cliente")
      .select("saldo")
      .eq("cliente_id", clienteA)
      .single();
    expect(saldo!.saldo).toBe(PRECO_B * QTD);

    const estoques = await Promise.all(
      [varA, varB, varC].map((id) =>
        admin.from("produto_variantes").select("estoque").eq("id", id).single(),
      ),
    );
    expect(estoques[0].data!.estoque).toBe(0);
    expect(estoques[1].data!.estoque).toBe(QTD);
    expect(estoques[2].data!.estoque).toBe(0);
  });

  it("devolução total: credita a venda inteira e repõe todos os itens", async () => {
    const totalVenda = (PRECO_A + PRECO_B + PRECO_C) * QTD;
    const { error } = await admin.rpc(
      "processar_devolucao" as never,
      {
        _troca_id: trocaTotalId,
        _itens: [
          { variante_id: varA2, quantidade: QTD, preco_unitario: PRECO_A },
          { variante_id: varB2, quantidade: QTD, preco_unitario: PRECO_B },
          { variante_id: varC2, quantidade: QTD, preco_unitario: PRECO_C },
        ],
      } as never,
    );
    expect(error).toBeNull();

    const { data: saldo } = await admin
      .from("credito_cliente")
      .select("saldo")
      .eq("cliente_id", clienteB)
      .single();
    expect(saldo!.saldo).toBe(totalVenda);

    const estoques = await Promise.all(
      [varA2, varB2, varC2].map((id) =>
        admin.from("produto_variantes").select("estoque").eq("id", id).single(),
      ),
    );
    for (const e of estoques) expect(e.data!.estoque).toBe(QTD);
  });
});
