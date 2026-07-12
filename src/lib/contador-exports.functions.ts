/**
 * VENDY360 — Server functions das exportações do Portal do Contador.
 *
 * Segue o padrão tanstack-serverfn-splitting: este arquivo contém apenas
 * `createServerFn` wrappers finos. Toda lógica está em `.server.ts`.
 *
 * O tenant é derivado do usuário autenticado (portal_contador_acessos.user_id).
 * O navegador NUNCA envia `tenant_id`.
 */

import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const exportarXmlNotasFiscaisServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { ano?: number }) => ({
    ano:
      data?.ano && Number.isInteger(data.ano) && data.ano > 2000 && data.ano < 3000
        ? data.ano
        : undefined,
  }))
  .handler(async ({ data, context }) => {
    const { gerarZipXmlNotasFiscais } = await import("./contador-exports.server");
    const ip = (() => {
      try {
        return getRequestIP({ xForwardedFor: true }) ?? null;
      } catch {
        return null;
      }
    })();
    return gerarZipXmlNotasFiscais({
      userId: context.userId,
      contadorEmail: (context.claims as { email?: string } | null)?.email ?? null,
      ip,
      ano: data.ano,
    });
  });

export const exportarRelatorioAnualServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { ano?: number }) => ({
    ano:
      data?.ano && Number.isInteger(data.ano) && data.ano > 2000 && data.ano < 3000
        ? data.ano
        : undefined,
  }))
  .handler(async ({ data, context }) => {
    const { gerarRelatorioAnual } = await import("./contador-exports.server");
    const ip = (() => {
      try {
        return getRequestIP({ xForwardedFor: true }) ?? null;
      } catch {
        return null;
      }
    })();
    return gerarRelatorioAnual({
      userId: context.userId,
      contadorEmail: (context.claims as { email?: string } | null)?.email ?? null,
      ip,
      ano: data.ano,
    });
  });

export const gerarLinkArquivoContadorServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { bucket: string; path: string }) => {
    if (!data?.bucket || typeof data.bucket !== "string") throw new Error("bucket obrigatório");
    if (!data?.path || typeof data.path !== "string") throw new Error("path obrigatório");
    if (data.path.includes("..")) throw new Error("path inválido");
    return { bucket: data.bucket, path: data.path };
  })
  .handler(async ({ data, context }) => {
    const { gerarLinkArquivoContador } = await import("./contador-exports.server");
    const ip = (() => {
      try {
        return getRequestIP({ xForwardedFor: true }) ?? null;
      } catch {
        return null;
      }
    })();
    return gerarLinkArquivoContador({
      userId: context.userId,
      contadorEmail: (context.claims as { email?: string } | null)?.email ?? null,
      ip,
      bucket: data.bucket,
      path: data.path,
    });
  });
