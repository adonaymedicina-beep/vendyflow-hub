import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { PageHeader } from "@/components/layout/v2";
import { ProdutoForm } from "@/components/estoque/ProdutoForm";

export const Route = createFileRoute("/app/produtos/$id/editar")({ component: EditarProduto });

function EditarProduto() {
  const { id } = Route.useParams();
  const { tenantId } = useTenant();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const voltar = () => navigate({ to: "/app/produtos" });

  const { data: produto, isLoading } = useQuery({
    queryKey: ["produto-editar", tenantId, id],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("produtos")
        .select("*, produto_variantes ( * )")
        .eq("id", id)
        .eq("tenant_id", tenantId!)
        .eq("produto_variantes.ativo", true)
        .maybeSingle();
      return data;
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={produto?.nome ?? "Editar produto"}
        sub="Tudo sobre uma peça em um só lugar."
        actions={
          <Link
            to="/app/produtos/$id/historico"
            params={{ id }}
            className="rounded-lg border border-[#D0D5DD] bg-white px-4 py-2 text-sm font-medium text-[#344054]"
          >
            Ver histórico
          </Link>
        }
      />
      {isLoading ? (
        <p className="text-sm text-[#667085]">Carregando…</p>
      ) : !produto ? (
        <p className="text-sm text-[#667085]">Produto não encontrado.</p>
      ) : (
        <ProdutoForm
          page
          open
          onOpenChange={(o) => {
            if (!o) voltar();
          }}
          produto={produto}
          onSuccess={() => {
            qc.invalidateQueries({ queryKey: ["produtos"] });
            qc.invalidateQueries({ queryKey: ["produto-editar"] });
          }}
        />
      )}
    </div>
  );
}
