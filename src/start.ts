import { createStart, createMiddleware } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";

import { renderErrorPage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

/**
 * Security headers (defense-in-depth) — OWASP ASVS aligned.
 *
 * - HSTS: força HTTPS por 1 ano (aplicado só quando a origem já é HTTPS).
 * - X-Content-Type-Options: bloqueia MIME sniffing.
 * - Referrer-Policy: não vaza URL completa para terceiros.
 * - Permissions-Policy: desativa APIs de sensor por padrão (câmera liberada só para o próprio
 *   domínio: leitor de código de barras do PDV e da conferência).
 * - CSP frame-ancestors: bloqueia clickjacking permitindo somente o próprio
 *   domínio.
 */
const securityHeadersMiddleware = createMiddleware().server(async ({ next, request }) => {
  const url = new URL(request.url);

  setResponseHeader("X-Content-Type-Options", "nosniff");
  setResponseHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  setResponseHeader(
    "Permissions-Policy",
    "camera=(self), microphone=(), geolocation=(), payment=(self), usb=(), magnetometer=(), gyroscope=()",
  );

  if (url.protocol === "https:") {
    setResponseHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }

  // Anti-clickjacking. Só permite iframe do próprio domínio.
  setResponseHeader("Content-Security-Policy", "frame-ancestors 'self'");

  return next();
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [errorMiddleware, securityHeadersMiddleware],
}));
