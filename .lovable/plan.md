## Platform Administrative Panel (/admin) Implementation Plan

I will implement a secure, restricted administrative panel for the platform superadmin, incorporating MFA AAL2 enforcement, server-side service role queries, and the requested management modules.

### 1. Security & Authentication
- **MFA AAL2 Enforcement**: Update the `/admin` route to verify both `is_superadmin` status and `aal2` authentication level.
- **Admin API**: Create a single `platform-admin` Edge Function that acts as a secure proxy for all administrative actions, using the Service Role Key to bypass multi-tenant RLS where necessary.

### 2. Management Modules (Frontend)
- **Dashboard**: Real-time metrics for MRR, churn, and slot occupancy (X/60).
- **Tenant Management**: Interface to suspend/reactivate stores, change plans, and trigger audited impersonation sessions.
- **Subscription Management**: View payment history and manually reprocess or discount charges.
- **Waitlist**: Manage the queue of pending signups and automate vacancy notifications.
- **Communications**: Individual and mass WhatsApp messaging via system message queue.
- **Feature Flags**: Dynamic control over feature availability by plan level.
- **Settings**: Global configuration for pricing, tenant limits, and legal templates.

### 3. Backend & Audit
- **Audit Logs**: Every administrative action will be recorded in the `audit_logs` table with timestamp, admin ID, and details of the change.
- **Rate Limiting**: Apply server-side limits to prevent abuse of admin endpoints.

### Technical Details
- **Routes**: TanStack Router with nested admin routes for better modularity.
- **UI Components**: Shadcn UI with high-contrast, professional admin aesthetics.
- **Edge Function**: Deno-based Supabase Edge Function with JWT validation and RLS-bypass capabilities.
