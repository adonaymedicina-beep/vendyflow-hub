import { defineConfig } from "vitest/config";

/**
 * Config dedicada aos testes de integração (banco Supabase local real).
 * O bun run test padrão NÃO executa esta suíte — ela roda via
 * `bun run test:integration`, que sobe o Supabase local antes.
 */
export default defineConfig({
  test: {
    include: ["src/lib/__tests__/integration/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // Isolamento: cada teste cria seu próprio tenant. Rodar em paralelo dentro
    // do mesmo arquivo dá corrida em auth.admin; rodar arquivos em paralelo é OK.
    fileParallelism: true,
    sequence: { concurrent: false },
    globals: false,
  },
});
