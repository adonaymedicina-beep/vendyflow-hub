import js from "@eslint/js";
import eslintPluginPrettier from "eslint-plugin-prettier/recommended";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", ".output", ".vinxi"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "server-only",
              message:
                "TanStack Start does not use the Next.js `server-only` package. Rename the module to `*.server.ts` or mark it with `@tanstack/react-start/server-only`.",
            },
          ],
        },
      ],
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.name='navigate'] TSAsExpression[typeAnnotation.type='TSAnyKeyword']",
          message:
            "Não use `as any` dentro de navigate(...) — isso silencia o type-check do TanStack Router e permite rotas/params quebrados. Ajuste o validateSearch da rota destino.",
        },
        {
          selector:
            "JSXElement[openingElement.name.name='Link'] TSAsExpression[typeAnnotation.type='TSAnyKeyword']",
          message:
            "Não use `as any` dentro de <Link ...> — isso silencia o type-check do TanStack Router. Ajuste o validateSearch da rota destino.",
        },
        {
          selector:
            "CallExpression[callee.property.name='navigate'] TSAsExpression[typeAnnotation.type='TSAnyKeyword']",
          message:
            "Não use `as any` dentro de router.navigate(...) — silencia o type-check do TanStack Router.",
        },
      ],
    },
  },
  eslintPluginPrettier,
);
