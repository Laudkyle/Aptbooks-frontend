# Banking & Treasury Workspaces

Banking and Treasury are presented as two persistent operational workspaces rather than a flat list of unrelated routes.

## Banking
- Overview
- Bank accounts
- Statements
- Reconciliation
- Cashbook
- Matching controls

## Treasury
- Overview
- Payments
- Transfers
- Approvals
- Cheques
- Cash forecast
- Controls

The application sidebar exposes only Banking and Treasury; task navigation lives inside each workspace. Old Treasury dashboard URLs redirect to the canonical Treasury overview.

## In-context creation
Operational forms use the reusable Bank Account selector. When the user has `banking.accounts.manage`, the selector includes `＋ Create new bank account…`. The modal creates the bank account through the standard Banking API, refreshes the selector, and selects the new account without losing the current form. The linked GL account selector reuses the existing Chart-of-Accounts quick-create flow.

Currencies, accounting periods, workflow statuses, approval instructions, and other controlled/reference values intentionally do not expose inline creation.
