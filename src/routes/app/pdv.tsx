import { createFileRoute } from "@tanstack/react-router";
import { PosWizard } from "@/components/app/pos/PosWizard";

export const Route = createFileRoute("/app/pdv")({
  component: PDVPage,
});

function PDVPage() {
  return (
    <div className="h-[calc(100vh-100px)] p-6 overflow-hidden">
      <PosWizard />
    </div>
  );
}
