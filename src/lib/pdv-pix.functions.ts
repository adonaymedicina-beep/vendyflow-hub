import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { AbacatePayService } from './abacatepay.server';

const schema = z.object({
  vendaId: z.string().uuid(),
  valorCentavos: z.number().int().positive(),
  descricao: z.string().optional(),
  cliente: z
    .object({
      nome: z.string(),
      telefone: z.string().optional(),
      email: z.string().optional(),
      cpfCnpj: z.string().optional(),
    })
    .optional(),
});

/** Cria cobrança Pix no AbacatePay para uma venda do PDV */
export const criarCobrancaPix = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => schema.parse(data))
  .handler(async ({ data, context }) => {
    const apiKey = process.env.ABACATEPAY_API_KEY;
    if (!apiKey) throw new Error('ABACATEPAY_API_KEY não configurada');

    const service = new AbacatePayService(apiKey);
    const qr = await service.createPixQrCode({
      amount: data.valorCentavos,
      description: data.descricao ?? `Venda ${data.vendaId.slice(0, 8)}`,
      externalId: data.vendaId,
      customer: data.cliente
        ? {
            name: data.cliente.nome,
            cellphone: data.cliente.telefone,
            email: data.cliente.email,
            taxId: data.cliente.cpfCnpj,
          }
        : undefined,
    });

    // Registra pagamento como pendente
    // Buscar tenant_id da venda (obrigatório por RLS)
    const { data: venda, error: vErr } = await context.supabase
      .from('vendas')
      .select('tenant_id')
      .eq('id', data.vendaId)
      .single();
    if (vErr || !venda) throw new Error('Venda não encontrada');

    await context.supabase.from('pagamentos_venda').insert({
      venda_id: data.vendaId,
      tenant_id: (venda as { tenant_id: string }).tenant_id,
      forma_pagamento: 'pix',
      valor: data.valorCentavos / 100,
      status: 'pending',
      provider: 'abacatepay',
      provider_id: qr.id,
      qr_code_payload: qr.brCode,
    });

    return {
      id: qr.id,
      brCode: qr.brCode,
      brCodeBase64: qr.brCodeBase64,
      expiresAt: qr.expiresAt,
    };
  });
