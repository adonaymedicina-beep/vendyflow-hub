import { createFileRoute } from "@tanstack/react-router";
import { SupportChat } from "@/components/support/SupportChat";
import { LifeBuoy } from "lucide-react";

export const Route = createFileRoute("/app/central-ajuda")({
  component: CentralAjudaPage,
});

function CentralAjudaPage() {
  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col">
      <div className="mb-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
          <LifeBuoy className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">Central de Ajuda</h1>
          <p className="text-sm font-bold text-slate-400 mt-0.5">
            Abra um chamado e converse com nossa equipe de suporte em tempo real.
          </p>
        </div>
      </div>
      <div className="flex-1 min-h-0">
        <SupportChat role="user" />
      </div>
    </div>
  );
}
