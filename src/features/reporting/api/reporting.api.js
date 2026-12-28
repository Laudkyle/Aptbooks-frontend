import { endpoints } from '../../../shared/api/endpoints.js';

export function makeReportingApi(http) {
  return {
    ar: {
      agedReceivables: async (qs) => (await http.get(endpoints.reporting.ar.agedReceivables(qs))).data,
      openItems: async (qs) => (await http.get(endpoints.reporting.ar.openItems(qs))).data,
      customerStatement: async (qs) => (await http.get(endpoints.reporting.ar.customerStatement(qs))).data,
      emailCustomerStatement: async (body) => (await http.post(endpoints.reporting.ar.customerStatementEmail, body)).data
    },
    ap: {
      agedPayables: async (qs) => (await http.get(endpoints.reporting.ap.agedPayables(qs))).data,
      openItems: async (qs) => (await http.get(endpoints.reporting.ap.openItems(qs))).data,
      vendorStatement: async (qs) => (await http.get(endpoints.reporting.ap.vendorStatement(qs))).data
    },
    config: {
      agingBucketSets: async () => (await http.get(endpoints.reporting.config.agingBucketSets)).data
    },
    tax: {
      vatSummary: async (qs) => (await http.get(endpoints.reporting.tax.vatSummary(qs))).data,
      vatReturn: async (qs) => (await http.get(endpoints.reporting.tax.vatReturn(qs))).data,
      returns: async (qs) => (await http.get(endpoints.reporting.tax.returns(qs))).data,
      transactions: async (qs) => (await http.get(endpoints.reporting.tax.transactions(qs))).data,
      reconciliation: async (qs) => (await http.get(endpoints.reporting.tax.reconciliation(qs))).data,
      diagnostics: async (qs) => (await http.get(endpoints.reporting.tax.diagnostics(qs))).data,
      withholdingSummary: async (qs) => (await http.get(endpoints.reporting.tax.withholdingSummary(qs))).data,
      recoverability: async (qs) => (await http.get(endpoints.reporting.tax.recoverability(qs))).data,
      einvoicing: async (qs) => (await http.get(endpoints.reporting.tax.einvoicing(qs))).data,
      jurisdictionReturns: async (qs) => (await http.get(endpoints.reporting.tax.jurisdictionReturns(qs))).data,
      realtimeFilings: async (qs) => (await http.get(endpoints.reporting.tax.realtimeFilings(qs))).data,
      countryPackReadiness: async (qs) => (await http.get(endpoints.reporting.tax.countryPackReadiness(qs))).data
    }
  };
}
