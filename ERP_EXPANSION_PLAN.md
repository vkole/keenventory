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
3. Sales and wholesale using shared availability.
4. Finance and reports reconciled to source records.
5. Business operations.
6. Marketing, authorized automation and optional AI assistance.

Each phase requires a change summary, migrations, routes and endpoints, tests, limitations, deployment and rollback instructions. This preliminary plan does not establish that any phase is complete.
