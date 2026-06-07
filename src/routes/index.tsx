import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vendy360 — Sistema de gestão para lojas" },
      {
        name: "description",
        content:
          "PDV, estoque, CRM, financeiro e IA no WhatsApp. O sistema completo para lojistas que querem crescer.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-6">
      <div className="max-w-2xl text-center space-y-6">
        <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase">
          Em construção — Fase 1 / 5
        </span>
        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight">
          Vendy<span className="text-primary">360</span>
        </h1>
        <p className="text-lg text-muted-foreground">
          PDV, estoque, CRM, financeiro e IA no WhatsApp.
          <br />O sistema completo para lojistas que querem crescer.
        </p>
        <div className="flex gap-3 justify-center pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground px-5 py-2.5 text-sm font-medium hover:opacity-90 transition"
          >
            Em breve
          </Link>
        </div>
        <p className="text-xs text-muted-foreground pt-4">
          Setup base concluído · Banco conectado · Design system ativo
        </p>
      </div>
    </main>
  );
}
