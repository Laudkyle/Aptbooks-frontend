# Assets & Inventory Workspace

## Product structure

Assets and Inventory are presented as two coherent workspaces instead of a collection of peer scaffold pages.

### Assets

- Overview
- Register
- Depreciation
- Categories

The overview is a control centre for asset population, gross book value, accumulated depreciation, carrying value, depreciation readiness, and lifecycle exceptions.

### Inventory

- Overview
- Items
- Stock Operations
- Warehousing
- Stock Control
- Traceability
- Reports
- Setup

The overview surfaces valuation, stock health, reorder exposure, posting state, and data-integrity exceptions.

## In-context creation

Operational forms use the reusable `CreatableSelect` pattern where the selected master is legitimately owned by the current workflow.

A dropdown may expose `＋ Create …`. Selecting it opens a compact modal. After a successful create, the relevant query/cache is refreshed, the modal closes, and the newly created record is selected automatically.

Supported examples include:

- Inventory unit
- Inventory category
- Warehouse
- Item
- Asset category
- Asset location
- Asset department

The affordance is permission-aware and deliberately not offered for reporting filters, accounting periods, workflow status values, or master data owned by another bounded context unless that domain exposes a safe creation contract.

Inventory-category account selection reuses the existing Chart of Accounts quick-create behavior instead of duplicating account management.

## Financial UI rules

- Monetary values received from the backend are treated as financial strings/decimal-safe values; financial carrying value is not recomputed with browser floating-point arithmetic.
- Depreciation screens expose method, basis, residual value, convention, component identity, posting preview/control total, run history, and calculation evidence.
- Operational pages distinguish draft/approved/posted states and surface exceptions rather than hiding them in raw tables.
