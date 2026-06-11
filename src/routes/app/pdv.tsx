import { createFileRoute } from "@tanstack/react-router";
import { PosWizard } from "@/components/app/pos/PosWizard";

export const Route = createFileRoute("/app/pdv")({
  component: PDVPage,
});

function PDVPage() {
  return (
    <div className="h-[calc(100vh-40px)] px-6 pt-4 pb-2 overflow-hidden">
      <PosWizard />
    </div>

  );
}
