/**
 * VENDY360-DOC — Layout de Produtos
 * Arquivo: src/routes/app/produtos.tsx
 *
 * Layout pai da área de produtos. Renderiza as páginas filhas, como a listagem
 * de produtos e o histórico completo de um SKU.
 */

import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/app/produtos")({
  component: ProdutosLayout,
});

function ProdutosLayout() {
  return <Outlet />;
}
