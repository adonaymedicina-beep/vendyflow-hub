# Plan: Portal do Contador (Accountant Portal)

Implement an isolated, read-only area for accountants with dedicated dashboard, payroll, DRE, and fiscal document management.

## 1. Database & Security
- Add `is_contador()` helper function to Postgres.
- Update RLS on relevant tables (`vendas`, `folhas_pagamento`, `lancamentos_financeiros`, `funcionarios`, `alertas_fiscais`) to grant read-only access (SELECT) for users with the 'contador' role.
- Ensure 'contador' role has NO permissions for INSERT, UPDATE, or DELETE on any operational tables.
- Table `portal_contador_acessos` will track accountant logins for audit purposes.

## 2. Shared Layout & Components
- Create `ContadorSidebar`: Navigation with Dashboard, Payroll, DRE, Sales, Taxes, and Documents.
- Create `ContadorLayout`: A clean, focused wrapper for the portal, distinct from the main store app.

## 3. Routes & Pages
- `/portal-contador/$tenantSlug`:
  - **Dashboard**: Fiscal KPIs (Monthly/Annual Revenue), Sales by Category chart, Staff summary.
  - **Folhas de Pagamento**: Listing of all payroll records with individual and bulk download actions.
  - **DRE & Fluxo**: Financial statement view with date range filters and XLSX/PDF export options.
  - **Histórico de Vendas**: Detailed sales log for fiscal reconciliation.
  - **Alertas de Impostos**: Tracking of tax deadlines (DAS, FGTS, etc.) and statuses.
  - **Documentos Fiscais**: Repository for NFe XMLs, bank statements, and expense receipts.

## 4. Authorization Logic
- Use TanStack Router's `beforeLoad` to verify the user role in `tenant_members` for the specific tenant.
- Redirect unauthorized users to the main app or login page.

## Technical Details
- **Role Check**: `my_role() = 'contador'`.
- **Isolation**: Accountants will not see stock management, CRM, or marketing modules.
- **Data Access**: PostgREST RLS will enforce the read-only constraint at the database level.
