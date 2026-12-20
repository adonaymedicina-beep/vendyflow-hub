import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/layout/v2";
import { ProdutoForm } from "@/components/estoque/ProdutoForm";

export const Route = createFileRoute("/app/produtos/novo")({ component: NovoProduto });

function NovoProduto() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const voltar = () => navigate({ to: "/app/produtos" });
  return (
    <div className="space-y-5">
      <PageHeader
        title="Novo produto"
        sub="Cadastre a peça com seus tamanhos, cores, preço e estoque inicial."
      />
      <ProdutoForm
        page
        open
        onOpenChange={(o) => {
          if (!o) voltar();
        }}
        produto={null}
        onSuccess={() => qc.invalidateQueries({ queryKey: ["produtos"] })}
      />
    </div>
  );
}
