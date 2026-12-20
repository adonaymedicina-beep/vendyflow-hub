/** VENDY360 — Análises › previsao */
import { createFileRoute } from "@tanstack/react-router";
import { PrevisaoView } from "@/components/analises/analises";

export const Route = createFileRoute("/app/analises/previsao")({ component: PrevisaoView });
