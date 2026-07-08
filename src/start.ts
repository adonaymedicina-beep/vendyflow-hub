import { createStart, createMiddleware } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";

import { renderErrorPage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/lovable/")) {
    return next();
  }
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
 * - Permissions-Policy: desativa APIs de sensor por padrão.
 * - CSP frame-ancestors: bloqueia clickjacking permitindo somente o próprio
 *   domínio e os previews do Lovable (necessário para o editor funcionar).
 */
const securityHeadersMiddleware = createMiddleware().server(async ({ next, request }) => {
  const response = await next();

  const url = new URL(request.url);
  const contentType = response.headers.get("content-type") ?? "";
  const isHtml = contentType.includes("text/html");

  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(self), usb=(), magnetometer=(), gyroscope=()"
  );

  if (url.protocol === "https:") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }

  // Anti-clickjacking. Permite o iframe do editor Lovable (preview).
  // Só aplicamos em respostas HTML — assets/JSON não precisam.
  if (isHtml) {
    response.headers.set(
      "Content-Security-Policy",
      "frame-ancestors 'self' https://*.lovable.app https://*.lovable.dev"
    );
  }

  return response;
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [errorMiddleware, securityHeadersMiddleware],
}));
