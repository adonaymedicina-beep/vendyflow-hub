import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/app/metas/")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/app/metas/"!</div>;
}
