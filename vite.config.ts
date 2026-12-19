/**
 * Config do Vite — independente da Lovable.
 *
 * Substitui o antigo wrapper @lovable.dev/vite-tanstack-config e liga os mesmos
 * plugins que ele ligava: TanStack Start (SSR), React, Tailwind, paths do tsconfig
 * e Nitro (empacotamento do servidor).
 *
 * Destino do build (Nitro):
 *  - Na Vercel o preset é detectado sozinho.
 *  - Local / servidor próprio: gera um servidor Node (`node .output/server/index.mjs`).
 *  - Para forçar outro destino: NITRO_PRESET=cloudflare-module (ou outro preset do Nitro).
 *
 * As variáveis VITE_SUPABASE_* são OBRIGATÓRIAS no build (não há mais valor padrão
 * apontando para o projeto antigo — isso evitaria apontar sem querer para o banco errado).
 */
import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

const REQUIRED_PUBLIC_ENV = [
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "VITE_SUPABASE_PROJECT_ID",
] as const;

export default defineConfig(({ command, mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env };

  if (command === "build") {
    const faltando = REQUIRED_PUBLIC_ENV.filter((k) => !env[k]);
    if (faltando.length > 0) {
      throw new Error(
        `Variáveis de ambiente ausentes no build: ${faltando.join(", ")}. ` +
          "Defina-as no .env (local) ou nas Environment Variables da hospedagem.",
      );
    }
  }

  // Injeta as VITE_* no bundle (cliente e servidor).
  const envDefine: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    if (key.startsWith("VITE_") && typeof value === "string") {
      envDefine[`import.meta.env.${key}`] = JSON.stringify(value);
    }
  }

  return {
    define: envDefine,
    css: { transformer: "lightningcss" },
    resolve: {
      alias: { "@": `${process.cwd()}/src` },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    optimizeDeps: {
      include: ["react", "react-dom", "react-dom/client", "react/jsx-runtime"],
    },
    plugins: [
      tailwindcss(),
      tsConfigPaths({ projects: ["./tsconfig.json"] }),
      tanstackStart({
        // Entrada do servidor SSR com wrapper de erro (src/server.ts).
        server: { entry: "server" },
        importProtection: {
          behavior: "error",
          client: { files: ["**/server/**"], specifiers: ["server-only"] },
        },
      }),
      ...(command === "build"
        ? [nitro(process.env.NITRO_PRESET ? { preset: process.env.NITRO_PRESET } : {})]
        : []),
      viteReact(),
    ],
    // V-36: descartar apenas `debugger` no bundle de produção.
    // NÃO derrubar `console.*`: perdemos rastros de erros do React
    // (hydration errors, error boundaries) e de bibliotecas em produção.
    esbuild: { drop: ["debugger"] },
    server: { host: "::", port: 8080 },
  };
});
