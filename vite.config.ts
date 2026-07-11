// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const SUPABASE_PUBLIC_CONFIG = {
  VITE_SUPABASE_PROJECT_ID: "zovmolocqawaawjbzdmg",
  VITE_SUPABASE_URL: "https://zovmolocqawaawjbzdmg.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpvdm1vbG9jcWF3YWF3amJ6ZG1nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA4MDc0MjUsImV4cCI6MjA5NjM4MzQyNX0.PcYtIQrKrav459EbE_AhWuPwIN5GKx8mw9XDjw6kFj4",
};

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    define: {
      "import.meta.env.VITE_SUPABASE_PROJECT_ID": JSON.stringify(
        process.env.VITE_SUPABASE_PROJECT_ID ?? SUPABASE_PUBLIC_CONFIG.VITE_SUPABASE_PROJECT_ID,
      ),
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(
        process.env.VITE_SUPABASE_URL ?? SUPABASE_PUBLIC_CONFIG.VITE_SUPABASE_URL,
      ),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(
        process.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
          SUPABASE_PUBLIC_CONFIG.VITE_SUPABASE_PUBLISHABLE_KEY,
      ),
    },
    // V-36: descartar apenas `debugger` no bundle de produção.
    // NÃO derrubar `console.*`: perdemos rastros de erros do React
    // (hydration errors, error boundaries) e de bibliotecas em produção,
    // o que já causou uma tela "This page didn't load" sem qualquer log.
    esbuild: { drop: ["debugger"] },
  },
});
