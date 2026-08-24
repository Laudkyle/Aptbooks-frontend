export const reportingEndpoints = {
    ar: {
      agedReceivables: (qs) =>
        `/reporting/ar/aged-receivables?${new URLSearchParams(qs ?? {}).toString()}`,
      openItems: (qs) =>
        `/reporting/ar/open-items?${new URLSearchParams(qs ?? {}).toString()}`,
      customerStatement: (qs) =>
        `/reporting/ar/customer-statement?${new URLSearchParams(qs ?? {}).toString()}`,
    },
    ap: {
      agedPayables: (qs) =>
        `/reporting/ap/aged-payables?${new URLSearchParams(qs ?? {}).toString()}`,
      openItems: (qs) =>
        `/reporting/ap/open-items?${new URLSearchParams(qs ?? {}).toString()}`,
      vendorStatement: (qs) =>
        `/reporting/ap/vendor-statement?${new URLSearchParams(qs ?? {}).toString()}`,
    },
    config: {
      agingBucketSets: `/reporting/config/bucket-sets`,
    },
    tax: {
      vatSummary: (qs) =>
        `/reporting/tax/vat-summary?${new URLSearchParams(qs ?? {}).toString()}`,
      vatReturn: (qs) =>
        `/reporting/tax/vat-return?${new URLSearchParams(qs ?? {}).toString()}`,
      createVatReturn: `/reporting/tax/vat-returns`,
      ghanaVatReturn: (qs) =>
        `/reporting/tax/ghana/vat-return?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaVatTransactions: (qs) =>
        `/reporting/tax/ghana/vat-transactions?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaVatReconciliation: (qs) =>
        `/reporting/tax/ghana/vat-reconciliation?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaImportedServicesSummary: (qs) =>
        `/reporting/tax/ghana/imported-services-summary?${new URLSearchParams(qs ?? {}).toString()}`,
      returns: (qs) =>
        `/reporting/tax/returns?${new URLSearchParams(qs ?? {}).toString()}`,
      transactions: (qs) =>
        `/reporting/tax/transactions?${new URLSearchParams(qs ?? {}).toString()}`,
      reconciliation: (qs) =>
        `/reporting/tax/reconciliation?${new URLSearchParams(qs ?? {}).toString()}`,
      diagnostics: (qs) =>
        `/reporting/tax/diagnostics?${new URLSearchParams(qs ?? {}).toString()}`,
      withholdingSummary: (qs) =>
        `/reporting/tax/withholding-summary?${new URLSearchParams(qs ?? {}).toString()}`,
      withholdingPayable: (qs) =>
        `/reporting/tax/withholding/payable?${new URLSearchParams(qs ?? {}).toString()}`,
      withholdingReceivable: (qs) =>
        `/reporting/tax/withholding/receivable?${new URLSearchParams(qs ?? {}).toString()}`,
      withholdingOpenItems: (qs) =>
        `/reporting/tax/withholding/open-items?${new URLSearchParams(qs ?? {}).toString()}`,
      withholdingReconciliation: (qs) =>
        `/reporting/tax/withholding/reconciliation?${new URLSearchParams(qs ?? {}).toString()}`,
      recoverability: (qs) =>
        `/reporting/tax/recoverability?${new URLSearchParams(qs ?? {}).toString()}`,
      einvoicing: (qs) =>
        `/reporting/tax/einvoicing?${new URLSearchParams(qs ?? {}).toString()}`,
      jurisdictionReturns: (qs) =>
        `/reporting/tax/jurisdiction-returns?${new URLSearchParams(qs ?? {}).toString()}`,
      realtimeFilings: (qs) =>
        `/reporting/tax/realtime-filings?${new URLSearchParams(qs ?? {}).toString()}`,
      countryPackReadiness: (qs) =>
        `/reporting/tax/country-pack-readiness?${new URLSearchParams(qs ?? {}).toString()}`,
    },
  };
