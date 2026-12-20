/** VENDY360 — Análises › clientes */
import { createFileRoute } from "@tanstack/react-router";
import { ClientesView } from "@/components/analises/analises";

export const Route = createFileRoute("/app/analises/clientes")({ component: ClientesView });
