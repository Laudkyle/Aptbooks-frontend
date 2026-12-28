import { cleanQueryString } from "../query-string.js";

export const reportingEndpoints = {
    ar: {
      agedReceivables: (qs) =>
        `/reporting/ar/aged-receivables?${cleanQueryString(qs)}`,
      openItems: (qs) =>
        `/reporting/ar/open-items?${cleanQueryString(qs)}`,
      customerStatementEmail: "/reporting/ar/customer-statement/email",
      customerStatement: (qs) =>
        `/reporting/ar/customer-statement?${cleanQueryString(qs)}`,
    },
    ap: {
      agedPayables: (qs) =>
        `/reporting/ap/aged-payables?${cleanQueryString(qs)}`,
      openItems: (qs) =>
        `/reporting/ap/open-items?${cleanQueryString(qs)}`,
      vendorStatement: (qs) =>
        `/reporting/ap/vendor-statement?${cleanQueryString(qs)}`,
    },
    config: {
      agingBucketSets: `/reporting/config/bucket-sets`,
      agingBucketSet: (id) => `/reporting/config/bucket-sets/${id}`,
      agingBuckets: (id) => `/reporting/config/bucket-sets/${id}/buckets`,
      cashFlow: `/reporting/config/cash-flow`,
      cashFlowAccount: (id) => `/reporting/config/cash-flow/accounts/${id}`,
      cashFlowCategories: `/reporting/config/cash-flow/categories`,
      cashFlowCategory: (id) => `/reporting/config/cash-flow/categories/${id}`,
    },
    tax: {
      vatSummary: (qs) =>
        `/reporting/tax/vat-summary?${cleanQueryString(qs)}`,
      vatReturn: (qs) =>
        `/reporting/tax/vat-return?${cleanQueryString(qs)}`,
      createVatReturn: `/reporting/tax/vat-returns`,
      ghanaVatReturn: (qs) =>
        `/reporting/tax/ghana/vat-return?${cleanQueryString(qs)}`,
      ghanaVatTransactions: (qs) =>
        `/reporting/tax/ghana/vat-transactions?${cleanQueryString(qs)}`,
      ghanaVatReconciliation: (qs) =>
        `/reporting/tax/ghana/vat-reconciliation?${cleanQueryString(qs)}`,
      ghanaImportedServicesSummary: (qs) =>
        `/reporting/tax/ghana/imported-services-summary?${cleanQueryString(qs)}`,
      returns: (qs) =>
        `/reporting/tax/returns?${cleanQueryString(qs)}`,
      transactions: (qs) =>
        `/reporting/tax/transactions?${cleanQueryString(qs)}`,
      reconciliation: (qs) =>
        `/reporting/tax/reconciliation?${cleanQueryString(qs)}`,
      diagnostics: (qs) =>
        `/reporting/tax/diagnostics?${cleanQueryString(qs)}`,
      withholdingSummary: (qs) =>
        `/reporting/tax/withholding-summary?${cleanQueryString(qs)}`,
      withholdingPayable: (qs) =>
        `/reporting/tax/withholding/payable?${cleanQueryString(qs)}`,
      withholdingReceivable: (qs) =>
        `/reporting/tax/withholding/receivable?${cleanQueryString(qs)}`,
      withholdingOpenItems: (qs) =>
        `/reporting/tax/withholding/open-items?${cleanQueryString(qs)}`,
      withholdingReconciliation: (qs) =>
        `/reporting/tax/withholding/reconciliation?${cleanQueryString(qs)}`,
      recoverability: (qs) =>
        `/reporting/tax/recoverability?${cleanQueryString(qs)}`,
      einvoicing: (qs) =>
        `/reporting/tax/einvoicing?${cleanQueryString(qs)}`,
      jurisdictionReturns: (qs) =>
        `/reporting/tax/jurisdiction-returns?${cleanQueryString(qs)}`,
      realtimeFilings: (qs) =>
        `/reporting/tax/realtime-filings?${cleanQueryString(qs)}`,
      countryPackReadiness: (qs) =>
        `/reporting/tax/country-pack-readiness?${cleanQueryString(qs)}`,
    },
  };
