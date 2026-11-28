# Keenventory ERP expansion: preliminary audit and migration plan

This document records an initial code review, not a certification of the existing system or of production data. The requested expansion is phased; each phase requires implementation and verification against its exit criteria before the next begins.

## Existing application

- Next.js 15 App Router, React, TypeScript, SQLite (`better-sqlite3`), and Better Auth. `lib/db.ts` initializes the database and additive schema changes at startup. Render is documented as a Node service with persistent disk or S3-compatible storage for uploads.
- Existing routes cover materials, suppliers, recipes, barcode operations, account management, and API endpoints for products, purchases, orders, manufacturing, adjustments, stocktakes, imports, reporting, calendar, and Shopify. Several workspaces use query-based navigation from the root.
- Materials, products, recipes, recipe items, batches, purchases, orders, adjustments, suppliers, and stocktakes already exist. Additional schema modules extend these records. Materials and products retain separate stock representations; product locations and ledger entries exist, while material reservations are derived from active manufacturing snapshots in `lib/manufacturing.ts`.
- Supplier relationships, generated identifiers, material categories, barcode capture, unit conversion, purchase-unit conversion, and idempotent material receipts have existing code and tests. Product import previews and Shopify stock push have existing safeguards. These should be extended rather than duplicated.
- Authentication includes invitations and role/feature permissions. The schema currently constrains organizations to ID 1; it is not a multi-tenant implementation. Financial visibility has separate permission checks. Full endpoint and data-flow authorization coverage still needs systematic verification.
- Inventory values and quantities include SQLite REAL fields; some costs use exact text and Decimal calculations. This mixed representation needs an explicit precision and reconciliation strategy before a wider ledger or costing migration.

## Gap and dependency assessment

Phase 1 is partially present, not complete. Confirm the behavior and coverage of existing transfers, purchasing and receiving before extending them. A warehouse hierarchy, consistent location/lot balances across item types, explicit reservations, auditable operation lifecycle, replenishment and complete procurement workflow need design and verification. A launcher and feature flags must enforce access on the server as well as hide navigation. Do not expose unfinished modules.

Later phases depend on trustworthy inventory and reservation records. Manufacturing quality release depends on controlled stock states and traceability; sales channels depend on shared availability; valuation and profitability depend on validated costs and historical movements. Multi-organization isolation requires a dedicated migration and authorization review, not removal of the current ID constraint alone. Other requested business modules should remain unadvertised until functional.

## Proposed relationships

```mermaid
erDiagram
  ORGANIZATION ||--o{ MEMBERSHIP : has
  ORGANIZATION ||--o{ LOCATION : owns
  LOCATION ||--o{ LOCATION : contains
  MATERIAL ||--o{ MATERIAL_SUPPLIER : sources
  SUPPLIER ||--o{ MATERIAL_SUPPLIER : supplies
  SUPPLIER ||--o{ PURCHASE_ORDER : receives
  PURCHASE_ORDER ||--o{ RECEIPT : has
  RECIPE ||--o{ RECIPE_ITEM : contains
  RECIPE ||--o{ MANUFACTURING_BATCH : plans
  LOCATION ||--o{ STOCK_MOVEMENT : records
```

This is a target-level sketch, not a representation of all existing foreign keys. Preserve existing material and product IDs; introduce explicit references and constraints incrementally after inspecting actual production-compatible schemas. Do not assume that proposed entity names are existing tables.

## Migration and deployment approach

1. Inventory schema versions and every stock-writing path; reconcile balances against existing ledger and location records on a copy of production data. Identify historical gaps rather than fabricating movements.
2. Back up the complete persistent data directory, including SQLite and uploads, with a consistent SQLite backup; test restoration in staging. Record row counts, balances, schema version and integrity checks before changes.
3. Design additive, versioned, transactional migrations with deterministic backfills and reconciliation reports. Preserve identifiers and retain original values. Validate nulls, duplicate names, units, and unmapped locations before enforcing constraints. Block migration on unresolved discrepancies.
4. Exercise migrations against representative restored copies, including restart and failed-migration cases. Deploy with a maintenance and rollback plan; restore the consistent database and uploads together if rollback requires it. Avoid deploying destructive migrations without backup and approval.
5. Introduce stock operations through a shared transaction boundary with idempotency, reservation and nonnegative-availability checks. Reconcile old and new balances before switching reads or writes. SQLite's write serialization and deployment topology must be considered in concurrency tests.

## Security and verification

Require authenticated membership and feature/action checks in each API and shared service. Test restricted cost fields, direct API calls, uploads, and cross-organization boundaries before claiming isolation. Keep secrets in environment configuration and private uploads on persistent disk or private object storage. Treat scanned data as untrusted; never navigate to a scanned URL automatically.

For phase 1, test opening balances, partial and duplicate receipts, unit conversion, reservations, concurrent operations, transfers preserving organization totals, adjustments, rollback, permissions, and restored backups. Run the existing suite, build, and relevant browser checks on isolated test data. Reconcile actual production balances only in an appropriately protected staging copy. Record test results and limitations at the phase boundary.

## External dependencies and open decisions

SMTP credentials are needed for email delivery; Shopify requires an Admin API token and configured mappings; S3-compatible storage requires bucket credentials if selected. Persistent Render storage, backup facilities, monitoring, and later payment, messaging or AI integrations may incur costs or need separate credentials. Verify the live configuration without exposing secrets. Select costing policy, historical reconciliation rules, and warehouse opening balances with business owners before implementing valuation or location migration.

## Phase roadmap

1. Audit and inventory/procurement foundation; verify existing balances and phase 1 exit criteria.
2. Manufacturing and quality, including traceability and release.
3. Sales, wholesale, and a standalone CRM using shared availability and customer records. CRM is a primary navigation module directly below Wholesale, not a Sales subsection.
4. Finance and reports reconciled to source records.
5. Business operations.
6. Marketing, authorized automation and optional AI assistance.

Each phase requires a change summary, migrations, routes and endpoints, tests, limitations, deployment and rollback instructions. This preliminary plan does not establish that any phase is complete.

## Dedicated CRM implementation scope

CRM is an independent, permission-controlled module. Its landing page is the CRM Dashboard, with navigation to Sales Pipeline, Leads, Opportunities, Contacts, Companies, Activities & Follow-ups, Communication History, and CRM Reports. Place it immediately below Wholesale when the primary Wholesale navigation exists; the current navigation has no standalone Wholesale entry. Do not add a nonfunctional Wholesale entry merely to establish ordering.

The dashboard must calculate lead counts, opportunity counts and values, weighted pipeline, won/lost outcomes, conversion, follow-ups, overdue activities and average sales cycle from authorized records. Reporting periods and drill-downs must consistently constrain both the metric and its underlying records. Define date and status semantics before implementation, including treatment of incomplete and reopened opportunities.

Pipeline stages start with New Lead, Researching, Contacted, Follow-up Scheduled, Interested, Samples Requested, Quotation Sent, Negotiation, Approved Retailer, Won and Lost. Authorized administrators can create, rename, reorder and archive stages without losing history. Support Kanban, list, calendar and reporting views; stage changes must be persisted and authorized on the server, including drag-and-drop changes.

Leads and opportunities need stable generated identifiers, company and contact details, source, ownership, value, probability, stage, follow-up dates, priority, notes, attachments and communication history. Model companies and contacts so that they can later link to the canonical customer system rather than creating a competing customer database. The existing sales orders store customer names as text; the reviewed schema does not establish a canonical customer-account model. Resolve that design before implementing conversion or deduplication. Preserve source records and history when a won opportunity is converted, and require explicit user action for each conversion.

Activities include calls, emails, meetings, sample deliveries, wholesale and quotation follow-ups, and customer check-ins. Integrate authorized CRM activities into the existing business calendar and generate overdue notifications once a persistent notification service exists. Communication records must not imply that an email or message was sent without a configured integration and explicit authorization.

CRM reports cover pipeline analysis, conversion, forecasts, won/lost outcomes, lead sources, follow-up performance, wholesale acquisition, sales cycles and representative performance, with date filters, interactive charts and CSV, Excel and PDF exports. Forecasts must identify assumptions and be presented as estimates. Restrict customer and financial data consistently in dashboard, API, exports and related integrations.

Implement in vertical slices after the phase 1 dependencies are verified: schema and authorization; stage and opportunity management; activities and calendar; dashboard and reporting; then customer conversion and integrations. Use additive migrations, stable IDs, organization ownership, audit history and backup/restore verification. Test role restrictions, duplicate prevention, stage history, date boundaries, exports, conversion and preservation of linked history. Integrations with Sales, Wholesale, Customers, Marketing, Documents, Shopify and Notifications depend on their existing or future canonical services; do not represent unsupported connections as working.

## Phase 2 starting assessment

Existing manufacturing batches retain recipe snapshots, reserve materials through active batch snapshots, and complete in an immediate SQLite transaction. Completion consumes materials and immediately adds output to finished product inventory. It does not provide a curing or quality-release gate. Existing completed batches must retain their historical meaning; do not retroactively quarantine or deduct their output.

Before adding the new lifecycle, verify Phase 1's location balances, reservations and stock movement reconciliation. Then design explicit work-in-progress, curing, quarantine and releasable stock states, with atomic, idempotent transitions and attributable history. Migrate existing open batches only after defining how each state maps and reconciling its reservations. Test partial output, retries, concurrent stock operations, failed quality checks, release, and the preservation of legacy completed batches before enabling the workflow.

## Phase 4 starting assessment

Existing reporting supports date filters, exports, sales, inventory, manufacturing and profitability reports. Profit reporting uses fulfilled sales lines with recorded historical costs and warns when costs are missing. Inventory snapshots and ledger entries supply some historical valuation data; cost fields use a mixture of SQLite REAL and exact representations. These reports do not establish a complete accounting system.

Before implementing finance, reconcile historical sales, receipts, inventory movements and cost snapshots, and explicitly identify missing or estimated data. Define the valuation method and effective date without silently changing existing balances. Model expenses, invoices and payments against canonical business records with clear status and authorization; prevent duplicate recognition and retain historical amounts. Add a balanced ledger only in a validated accounting phase. Test date boundaries, partial payments, reversals, historical costs, permissions and CSV, Excel and PDF totals against source transactions. Phase 1 through 3 dependencies remain incomplete, so do not present Phase 4 financial results as fully reconciled.

## Phase 5 starting assessment

The application has calendar events, user memberships, and permission-checked attachments for recipes, content and calendar records. These are useful foundations but are not employee, project, document-management or approval systems. The reviewed schema does not establish dedicated employee, timesheet, project, maintenance, knowledge, support or approval tables. Reuse the existing identity, calendar and private storage systems rather than making competing copies.

Define access boundaries and retention for employee and support records before adding them. Add independently usable vertical slices with organization-scoped records, backend authorization, audit history and migrations tested on a restored database copy. Approval actions that affect inventory, purchasing or finance must use those modules' validated transaction services and preserve decision history. Test restricted access, attachments, lifecycle transitions and backup restoration. Do not present these modules as complete until their workflows and dependencies are functional and verified.

## Phase 6 starting assessment

The existing content calendar persists scheduled entries, campaign name text, assignments, product links and attachments. It is a planning tool; a published status is not evidence of delivery through an external platform. SMTP is configured for account-related mail, not a marketing consent or campaign delivery system. The reviewed code does not establish a general automation engine, notification center or AI business assistant.

Build on the existing calendar and identity controls. Introduce campaign records and consent-aware messaging only with a configured provider and explicit authorization. For automation, specify permitted triggers and actions, organization and user authorization, idempotency, retries, execution history and failure reporting before enabling runs; external or consequential actions require explicit authorization. An optional assistant must use authorized, reconciled source records, cite them, distinguish forecasts from facts and default to read-only operation. Test permissions, deduplication, failed deliveries and retries, and never expose credentials. Earlier phases remain incomplete, so dependent automations and financial or inventory answers cannot be represented as reliable yet.
