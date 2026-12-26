/**
 * VENDY360-DOC — Layout raiz
 * Arquivo: src/routes/__root.tsx
 *
 * Provider global do app: monta <html>, providers (Auth, QueryClient, Tooltip), banner de cookies, toaster e <Outlet/> para todas as rotas.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/sonner";
import { CookieBanner } from "@/components/CookieBanner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que você procura não existe ou foi movida.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Ir para o início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    // Registra a falha para o suporte (app_errors) com a rota e o navegador.
    import("@/lib/report-error")
      .then((m) =>
        m.reportError("error_boundary", error, {
          ua: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 120) : "",
        }),
      )
      .catch(() => console.error(error));
  }, [error]);
  const detalhe = String((error as Error)?.message ?? error ?? "").slice(0, 160);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-2xl text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado do nosso lado. Tente atualizar a página ou voltar ao início.
        </p>
        {detalhe && (
          <p className="mt-3 break-words text-xs text-muted-foreground/70 select-all">
            Detalhe técnico: {detalhe}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar de novo
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Ir para o início
          </a>
        </div>
      </div>
    </div>
  );
}

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Vendy360 — Sistema de Gestão para Lojas" },
      {
        name: "description",
        content:
          "Vendy360: PDV, estoque, CRM, financeiro e IA no WhatsApp para lojas de moda. Teste grátis por 7 dias.",
      },
      { property: "og:site_name", content: "Vendy360" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
      { rel: "shortcut icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Vendy360",
          url: "https://vendy360.com.br",
          logo: "https://vendy360.com.br/vendy360-logo.png",
          sameAs: ["https://www.vendy360.com.br"],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  // Depois de uma atualização do sistema, uma aba aberta pode pedir um arquivo antigo que não
  // existe mais (no iPhone: "Importing a module script failed"). Recarrega uma vez sozinho.
  useEffect(() => {
    const recarregar = () => {
      try {
        if (sessionStorage.getItem("vendy-reload-chunk") === "1") return;
        sessionStorage.setItem("vendy-reload-chunk", "1");
      } catch {
        /* sem sessionStorage: recarrega mesmo assim, uma vez */
      }
      window.location.reload();
    };
    const onRejection = (ev: PromiseRejectionEvent) => {
      const msg = String((ev.reason as Error)?.message ?? ev.reason ?? "");
      if (
        /importing a module script failed|failed to fetch dynamically imported module|error loading dynamically imported module/i.test(
          msg,
        )
      )
        recarregar();
    };
    window.addEventListener("vite:preloadError", recarregar);
    window.addEventListener("unhandledrejection", onRejection);
    const t = window.setTimeout(() => {
      try {
        sessionStorage.removeItem("vendy-reload-chunk");
      } catch {
        /* ignore */
      }
    }, 15000);
    return () => {
      window.removeEventListener("vite:preloadError", recarregar);
      window.removeEventListener("unhandledrejection", onRejection);
      window.clearTimeout(t);
    };
  }, []);

  // PWA: registra o service worker para o app poder ser instalado no celular.
  useEffect(() => {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Outlet />
        <Toaster richColors position="top-right" />
        <CookieBanner />
      </AuthProvider>
    </QueryClientProvider>
  );
}
