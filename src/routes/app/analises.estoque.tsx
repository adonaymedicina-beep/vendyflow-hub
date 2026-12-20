/** VENDY360 — Análises › estoque */
import { createFileRoute } from "@tanstack/react-router";
import { EstoqueView } from "@/components/analises/analises";

export const Route = createFileRoute("/app/analises/estoque")({ component: EstoqueView });
