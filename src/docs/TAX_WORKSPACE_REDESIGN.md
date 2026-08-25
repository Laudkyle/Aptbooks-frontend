# Tax Workspace Redesign

## Objective
Taxes are presented as one persistent professional workspace rather than a collection of loosely related pages. The user has one primary Tax navigation model and one contextual secondary navigation model. Child pages do not render competing global tax navigation.

## Canonical information architecture

- Overview — readiness, obligations, exceptions and control points
- VAT — overview, return, input-tax apportionment, imported services, reconciliation
- Withholding — overview, statutory events, certificates, remittances, returns, reconciliation
- Corporate tax — CIT, capital allowances, industry profile
- E-VAT — readiness, fiscal documents, queue, locations/devices, activity, settings
- Reports — tax reporting and reconciliation
- Setup — tax engine, catalog profiles, partner profiles

Canonical browser URLs are task-oriented (`/accounting/tax/vat`, `/accounting/tax/withholding`, `/accounting/tax/corporate-tax`, `/accounting/tax/e-vat`, `/accounting/tax/reports`, `/accounting/tax/setup`). Historical `/accounting/tax/ghana/...` URLs are compatibility redirects only and must not be used as navigation destinations.

## Withholding consolidation
The Tax workspace uses the Ghana statutory withholding model as the canonical lifecycle:

`source transaction -> withholding event -> certificate/remittance -> return -> reconciliation`

The former generic open-item/remittance/certificate screens have been removed from the routed frontend. Their historical URLs redirect to the relevant statutory page. This prevents users from seeing two different withholding workflows for the same tax obligation.

## Navigation rule
`tax.navigation.js` is the single source of truth for primary and contextual Tax navigation. New Tax pages must be registered there rather than creating page-local global tab bars.
