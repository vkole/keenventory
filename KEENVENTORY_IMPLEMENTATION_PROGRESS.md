# Keenventory implementation progress

This is a checkpoint for the full ERP directive. Existing capabilities are not a claim that a phase is complete. No production migration or deployment was performed.

## Phase 1 — IN PROGRESS

- TESTED: Manufacturing material-consumption ledger entries now record the material's stored location instead of the generic `Inventory` location. This corrects new entries; historical entries are not rewritten. Modified `lib/manufacturing.ts`, `lib/production.ts`, and `lib/production.test.ts`. No migration, endpoint, or route was added. The targeted manufacturing suite passed (3 tests).
- Previously implemented and tested: cancelled purchase orders cannot receive material inventory; Shopify stock preview excludes draft reservations. These are partial integrity fixes, not phase completion.
- TESTED: Product-to-component conversion records the destination material's location and synchronizes its exact unit-cost fields after recalculating cost. Modified `app/api/products/actions/route.ts` and `lib/products.test.ts`; the targeted product lifecycle test passed. No migration or new route was added. Historical records are unchanged.
- IN PROGRESS: Added a read-only reconciliation diagnostic in `lib/inventoryReconciliation.ts` and `scripts/reconcile-inventory.ts`. Run `npx tsx scripts/reconcile-inventory.ts` with `KEENVENTORY_DATA_DIR` set to a protected database copy. It compares material balances and product location balances with ledger history, reports missing history and unknown units, and never repairs records. It cannot establish the correctness of an opening balance. Production-copy verification remains.
- Remaining: centralized transaction architecture, reconciled material and product balances by location and lot, warehouse hierarchy, transfer lifecycle, procurement and partial receipts, replenishment, scanner workflows, valuation and all Phase 1 acceptance criteria. Existing materials, suppliers and scanner functionality need verification against the full directive.
- Known limitation: existing historical manufacturing entries with the generic location remain unchanged. Deriving their original location from today's material record would risk falsifying history.
- External dependencies: production backup and staging access are needed to verify migrations against production-like records; do not expose credentials or deploy without the required backup.
- IN PROGRESS: Material reconciliation now checks consecutive recorded movements and reports broken balance chains and unconvertible historical units. The targeted reconciliation and unit-change suites passed (5 tests). Product ledger chains, legacy edge cases, and validation on a protected restored database copy remain.
- TESTED: Product reconciliation checks each recorded location's latest ledger balance and consecutive movements, and reports missing location records with nonzero historical balances. Five targeted diagnostic tests passed. Zero-balance historical locations are not treated as discrepancies. No database migration or application route was added.
- Next task: test legacy material histories and reconciliation against representative restored copies, then implement a verified warehouse/location workflow with additive migrations and permissions.

## Phase 2 — NOT STARTED

The existing recipe and batch features require expansion and verification for versioning, curing, quality and traceability. No Phase 2 acceptance claim is made. Next task: after Phase 1 passes, implement controlled work-in-progress and quality-release transitions.

## Phase 3 — IN PROGRESS

CRM has an initial lead creation and listing workflow at `/crm`, backed by `/api/crm` and the additive `crm_leads` table. Owner access follows the existing permission model; a one-time `crm_migrations` entry grants existing Admin memberships CRM access when no explicit CRM permission exists. Lead records are scoped to the existing single organization and API calls require CRM permissions. The targeted CRM persistence and authorization tests passed. Files: `lib/db.ts`, `lib/permissions.ts`, `lib/navigation.ts`, `components/WorkspaceNavigation.tsx`, `components/CrmLeads.tsx`, `app/crm/page.tsx`, `app/api/crm/route.ts`, and `lib/crm.test.ts`.

An initial Wholesale dashboard at `/wholesale` displays a database-driven inquiry count, with separate listing and creation routes at `/wholesale/inquiries` and `/wholesale/inquiries/new`. `/api/wholesale` stores inquiries as shared CRM leads with a Wholesale source, and rejects duplicate nonempty email addresses during inquiry creation. The additive source-column migration and one-time existing Admin permission migration run at startup. Targeted API tests cover persistence, shared CRM visibility, duplicate-email rejection and unauthorized access. Files include `app/wholesale/page.tsx`, `app/wholesale/inquiries/`, `app/api/wholesale/route.ts`, `components/CrmLeads.tsx`, and the CRM/navigation/schema files above. The current change adds no migration or endpoint; targeted CRM and navigation tests passed. Browser acceptance tests remain outstanding.

CRM and Wholesale are incomplete: editing, complete duplicate prevention, pipeline, retailer applications, pricing, quotations, orders, portal, activities, reports, integrations and conversion remain. POS and the application launcher do not yet exist. The application currently supports one organization, not multi-tenant isolation. No production migration or deployment has been performed. Next task: implement validated inquiry and lead lifecycle and a canonical customer model without duplicating existing sales records.

## Phase 4 — NOT STARTED

Finance and reporting require source reconciliation, historical costing, invoices, payments and expenses. No Phase 4 migration, endpoint or route is claimed. Next task: reconcile source data and implement the first validated financial workflow after its dependencies pass.

## Phase 5 — NOT STARTED

Projects, employees, maintenance, documents, support, approvals and notifications remain to be implemented. No Phase 5 migration, endpoint or route is claimed. Next task: implement an authorized persistent operations workflow after prerequisite phases pass.

## Phase 6 — NOT STARTED

Marketing, automation and the optional AI assistant remain to be implemented. Existing content calendar functionality is not completion of the phase. External messaging and AI providers require configuration and credentials. Next task: extend the content calendar and implement campaign records after prerequisite phases pass.
