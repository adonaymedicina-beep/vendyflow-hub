import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/layout/v2";
import { useTenant } from "@/hooks/use-tenant";
import { OfertasPdvPanel } from "@/components/pdv/OfertasPdvPanel";
import { BrindesPanel } from "@/components/brindes/BrindesPanel";

export const Route = createFileRoute("/app/ofertas-pdv")({ component: OfertasPdvPage });

function OfertasPdvPage() {
  const { tenantId } = useTenant();
  return (
    <div className="space-y-5">
      <PageHeader title="Ofertas do PDV" />
      {tenantId && <OfertasPdvPanel tenantId={tenantId} />}
      {tenantId && <BrindesPanel tenantId={tenantId} />}
    </div>
  );
}
