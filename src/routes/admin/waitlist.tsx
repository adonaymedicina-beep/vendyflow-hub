/**
 * VENDY360-DOC — Platform Admin · Waitlist
 * Arquivo: src/routes/admin/waitlist.tsx
 */

import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin/AdminStates";
import { WaitlistView } from "@/components/admin/WaitlistView";

export const Route = createFileRoute("/admin/waitlist")({
  component: () => (
    <div>
      <AdminPageHeader
        title="Waitlist"
        description="Interessados na plataforma: convites, conversão e origem."
      />
      <WaitlistView />
    </div>
  ),
});
