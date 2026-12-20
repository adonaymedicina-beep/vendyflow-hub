/** VENDY360 — Análises › Vendas */
import { createFileRoute } from "@tanstack/react-router";
import { VendasView } from "@/components/analises/analises";

export const Route = createFileRoute("/app/inteligencia")({ component: VendasView });
