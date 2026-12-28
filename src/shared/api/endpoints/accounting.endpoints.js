import { cleanQueryString } from "../query-string.js";

export const accountingEndpoints = {
    accounts: {
      list: (qs) =>
        `/core/accounting/accounts?${cleanQueryString(qs)}`,
      create: "/core/accounting/accounts",
      detail: (id) => `/core/accounting/accounts/${id}`,
      report: (id, qs) => `/core/accounting/accounts/${id}/report?${cleanQueryString(qs)}`,
      update: (id) => `/core/accounting/accounts/${id}`,
      archive: (id) => `/core/accounting/accounts/${id}/archive`,
    },
    periods: {
      list: "/core/accounting/periods",
      current: "/core/accounting/periods/current",
      create: "/core/accounting/periods",
      closePreview: (id) => `/core/accounting/periods/${id}/close-preview`,
      close: (id) => `/core/accounting/periods/${id}/close`,
      reopen: (id) => `/core/accounting/periods/${id}/reopen`,
      lock: (id) => `/core/accounting/periods/${id}/lock`,
      unlock: (id) => `/core/accounting/periods/${id}/unlock`,
      rollForward: (id) => `/core/accounting/periods/${id}/roll-forward`,
    },
    journals: {
      list: (qs) =>
        `/core/accounting/journals?${cleanQueryString(qs)}`,
      create: "/core/accounting/journals",
      detail: (id) => `/core/accounting/journals/${id}`,
      update: (id) => `/core/accounting/journals/${id}`,
      replaceLines: (id) => `/core/accounting/journals/${id}/lines`,
      addLine: (id) => `/core/accounting/journals/${id}/lines`,
      updateLine: (id, lineNo) =>
        `/core/accounting/journals/${id}/lines/${lineNo}`,
      deleteLine: (id, lineNo) =>
        `/core/accounting/journals/${id}/lines/${lineNo}`,
      submit: (id) => `/core/accounting/journals/${id}/submit`,
      approve: (id) => `/core/accounting/journals/${id}/approve`,
      reject: (id) => `/core/accounting/journals/${id}/reject`,
      cancel: (id) => `/core/accounting/journals/${id}/cancel`,
      post: (id) => `/core/accounting/journals/${id}/post`,
      batchPost: "/core/accounting/journals/batch/post",
      void: (id) => `/core/accounting/journals/${id}/void`,
    },
    balances: {
      trialBalance: (qs) =>
        `/core/accounting/balances/trial-balance?${cleanQueryString(qs)}`,
      gl: (qs) =>
        `/core/accounting/balances/gl?${cleanQueryString(qs)}`,
      accountActivity: (qs) =>
        `/core/accounting/balances/account-activity?${cleanQueryString(qs)}`,
    },
    statements: {
      trialBalance: (qs) =>
        `/core/accounting/statements/trial-balance?${cleanQueryString(qs)}`,
      incomeStatement: (qs) =>
        `/core/accounting/statements/income-statement?${cleanQueryString(qs)}`,
      balanceSheet: (qs) =>
        `/core/accounting/statements/balance-sheet?${cleanQueryString(qs)}`,
      cashFlow: (qs) =>
        `/core/accounting/statements/cash-flow?${cleanQueryString(qs)}`,
      changesInEquity: (qs) =>
        `/core/accounting/statements/changes-in-equity?${cleanQueryString(qs)}`,
    },
    exports: {
      trialBalance: (qs) =>
        `/core/accounting/exports/trial-balance?${cleanQueryString(qs)}`,
      generalLedger: (qs) =>
        `/core/accounting/exports/general-ledger?${cleanQueryString(qs)}`,
      accountActivity: (qs) =>
        `/core/accounting/exports/account-activity?${cleanQueryString(qs)}`,
    },
    imports: {
      coa: (qs) =>
        `/core/accounting/imports/coa?${cleanQueryString(qs)}`,
      journals: (qs) =>
        `/core/accounting/imports/journals?${cleanQueryString(qs)}`,
    },
    fx: {
      rateTypes: "/core/accounting/fx/rate-types",
      createRateType: "/core/accounting/fx/rate-types",
      rates: (qs) =>
        `/core/accounting/fx/rates?${cleanQueryString(qs)}`,
      upsertRate: "/core/accounting/fx/rates",
      effectiveRate: (qs) =>
        `/core/accounting/fx/rates/effective?${cleanQueryString(qs)}`,
    },
    reconciliation: {
      period: (qs) =>
        `/core/accounting/reconciliation/period?${cleanQueryString(qs)}`,

      discrepancyDetails: (qs) =>
        `/core/accounting/reconciliation/discrepancy-details?${cleanQueryString(qs)}`,

      autoCorrect: "/core/accounting/reconciliation/auto-correct",
      rebuildBalances: "/core/accounting/reconciliation/rebuild-balances",
      history: (qs) =>
        `/core/accounting/reconciliation/history?${cleanQueryString(qs)}`,
      policy: "/core/accounting/reconciliation/policy",
      export: (qs) =>
        `/core/accounting/reconciliation/export?${cleanQueryString(qs)}`,
    },
    integrity: {
      run: "/core/accounting/integrity/run",
      latest: "/core/accounting/integrity/latest",
      runById: (id) => `/core/accounting/integrity/runs/${id}`,
    },
    policy: {
      effective: (qs) => `/core/accounting/policy/effective?${cleanQueryString(qs)}`,
      versions: "/core/accounting/policy/versions",
    },
    tax: {
      workspace: "/core/accounting/tax/workspace",
      jurisdictions: "/core/accounting/tax/jurisdictions",
      jurisdictionUpdate: (id) => `/core/accounting/tax/jurisdictions/${id}`,
      jurisdictionDelete: (id) => `/core/accounting/tax/jurisdictions/${id}`,
      codes: (qs) =>
        `/core/accounting/tax/codes?${cleanQueryString(qs)}`,
      codeUpdate: (id) => `/core/accounting/tax/codes/${id}`,
      codeDelete: (id) => `/core/accounting/tax/codes/${id}`,
      settingsGet: "/core/accounting/tax/settings",
      settingsPut: "/core/accounting/tax/settings",
      adjustments: (qs) => `/core/accounting/tax/adjustments?${cleanQueryString(qs)}`,
      createAdjustment: "/core/accounting/tax/adjustments",
      postAdjustment: (id) => `/core/accounting/tax/adjustments/${id}/post`,
      voidAdjustment: (id) => `/core/accounting/tax/adjustments/${id}/void`,
      registrations: (qs) => `/core/accounting/tax/registrations?${cleanQueryString(qs)}`,
      registrationCreate: `/core/accounting/tax/registrations`,
      registrationUpdate: (id) => `/core/accounting/tax/registrations/${id}`,
      rules: (qs) => `/core/accounting/tax/rules?${cleanQueryString(qs)}`,
      ruleCreate: `/core/accounting/tax/rules`,
      ruleUpdate: (id) => `/core/accounting/tax/rules/${id}`,
      taxProfiles: (qs) => `/core/accounting/tax/partner-profiles?${cleanQueryString(qs)}`,
      einvoicingSettings: `/core/accounting/tax/einvoicing/settings`,
      returnsConfig: (qs) => `/core/accounting/tax/returns/config?${cleanQueryString(qs)}`,
      returnTemplates: (qs) => `/core/accounting/tax/returns/templates?${cleanQueryString(qs)}`,
      countryPacks: (qs) => `/core/accounting/tax/country-packs?${cleanQueryString(qs)}`,
      countryPackInstall: `/core/accounting/tax/country-packs/install`,
      ghanaSetupChecklist: `/core/accounting/tax/ghana/setup-checklist`,
      ghanaDiagnostics: `/core/accounting/tax/ghana/diagnostics`,
      ghanaCalculate: `/core/accounting/tax/ghana/calculate`,
      ghanaInstallWorkflows: `/core/accounting/tax/ghana/install-workflows`,
      automationRules: (qs) => `/core/accounting/tax/automation-rules?${cleanQueryString(qs)}`,
      filingAdapters: (qs) => `/core/accounting/tax/filing-adapters?${cleanQueryString(qs)}`,
      withholdingDashboard: (qs) => `/core/accounting/tax/withholding/dashboard?${cleanQueryString(qs)}`,
      withholdingOpenItems: (qs) => `/core/accounting/tax/withholding/open-items?${cleanQueryString(qs)}`,
      withholdingRemittances: (qs) => `/core/accounting/tax/withholding/remittances?${cleanQueryString(qs)}`,
      withholdingRemittanceDetail: (id) => `/core/accounting/tax/withholding/remittances/${id}`,
      withholdingRemittanceSubmit: (id) => `/core/accounting/tax/withholding/remittances/${id}/submit`,
      withholdingRemittanceApprove: (id) => `/core/accounting/tax/withholding/remittances/${id}/approve`,
      withholdingRemittanceReject: (id) => `/core/accounting/tax/withholding/remittances/${id}/reject`,
      withholdingRemittancePost: (id) => `/core/accounting/tax/withholding/remittances/${id}/post`,
      withholdingRemittanceVoid: (id) => `/core/accounting/tax/withholding/remittances/${id}/void`,
      withholdingCertificates: (qs) => `/core/accounting/tax/withholding/certificates?${cleanQueryString(qs)}`,
      withholdingCertificateDetail: (id) => `/core/accounting/tax/withholding/certificates/${id}`,
      withholdingCertificateSubmit: (id) => `/core/accounting/tax/withholding/certificates/${id}/submit`,
      withholdingCertificateApprove: (id) => `/core/accounting/tax/withholding/certificates/${id}/approve`,
      withholdingCertificateReject: (id) => `/core/accounting/tax/withholding/certificates/${id}/reject`,
      withholdingCertificatePost: (id) => `/core/accounting/tax/withholding/certificates/${id}/post`,
      withholdingCertificateVoid: (id) => `/core/accounting/tax/withholding/certificates/${id}/void`,

      // Ghana compliance centre — exact GRA 1–6 backend contracts
      catalogProfiles: (qs) => `/core/accounting/tax/catalog-profiles?${cleanQueryString(qs)}`,
      catalogProfile: (id) => `/core/accounting/tax/catalog-profiles/${id}`,
      ledger: (qs) => `/core/accounting/tax/ledger?${cleanQueryString(qs)}`,
      partnerProfiles: (qs) => `/core/accounting/tax/partner-profiles?${cleanQueryString(qs)}`,
      partnerProfile: (id) => `/core/accounting/tax/partner-profiles/${id}`,
      ghanaReadiness: (qs) => `/core/accounting/tax/ghana/readiness?${cleanQueryString(qs)}`,
      ghanaWithholdingRates: `/core/accounting/tax/ghana/withholding/rates`,
      ghanaWithholdingDashboard: (qs) => `/core/accounting/tax/ghana/withholding/dashboard?${cleanQueryString(qs)}`,
      ghanaWithholdingReconciliation: (qs) => `/core/accounting/tax/ghana/withholding/reconciliation?${cleanQueryString(qs)}`,
      ghanaWithholdingThresholdPosition: (qs) => `/core/accounting/tax/ghana/withholding/threshold-position?${cleanQueryString(qs)}`,
      ghanaWithholdingPreview: `/core/accounting/tax/ghana/withholding/preview`,
      ghanaWithholdingEvents: (qs) => `/core/accounting/tax/ghana/withholding/events?${cleanQueryString(qs)}`,
      ghanaWithholdingCertificates: (qs) => `/core/accounting/tax/ghana/withholding/certificates?${cleanQueryString(qs)}`,
      ghanaWithholdingCertificateReceived: `/core/accounting/tax/ghana/withholding/certificates/received`,
      ghanaWithholdingReturns: (qs) => `/core/accounting/tax/ghana/withholding/returns?${cleanQueryString(qs)}`,
      ghanaWithholdingReturn: (id) => `/core/accounting/tax/ghana/withholding/returns/${id}`,
      ghanaWithholdingReturnFinalize: (id) => `/core/accounting/tax/ghana/withholding/returns/${id}/finalize`,
      ghanaWithholdingReturnFiled: (id) => `/core/accounting/tax/ghana/withholding/returns/${id}/filed`,
      ghanaWithholdingRemittances: (qs) => `/core/accounting/tax/ghana/withholding/remittances?${cleanQueryString(qs)}`,
      ghanaWithholdingRemittancePost: (id) => `/core/accounting/tax/ghana/withholding/remittances/${id}/post`,
      ghanaWithholdingRemittanceVoid: (id) => `/core/accounting/tax/ghana/withholding/remittances/${id}/void`,
      ghanaVatRegistrationMonitor: (qs) => `/core/accounting/tax/ghana/vat/registration-monitor?${cleanQueryString(qs)}`,
      ghanaVatApportionments: (qs) => `/core/accounting/tax/ghana/vat/apportionments?${cleanQueryString(qs)}`,
      ghanaVatApportionmentCalculate: `/core/accounting/tax/ghana/vat/apportionments/calculate`,
      ghanaVatApportionmentPost: (id) => `/core/accounting/tax/ghana/vat/apportionments/${id}/post`,
      ghanaVatApportionmentVoid: (id) => `/core/accounting/tax/ghana/vat/apportionments/${id}/void`,
      ghanaImportedServices: (qs) => `/core/accounting/tax/ghana/imported-services?${cleanQueryString(qs)}`,
      ghanaImportedService: (id) => `/core/accounting/tax/ghana/imported-services/${id}`,
      ghanaImportedServicePost: (id) => `/core/accounting/tax/ghana/imported-services/${id}/post`,
      ghanaImportedServiceVoid: (id) => `/core/accounting/tax/ghana/imported-services/${id}/void`,
    },
    accruals: {
      rules: "/core/accounting/accruals",
      ruleDetail: (id) => `/core/accounting/accruals/${id}`,
      createRule: "/core/accounting/accruals",
      runDue: "/core/accounting/accruals/run/due",
      runReversals: "/core/accounting/accruals/run/reversals",
      runPeriodEnd: "/core/accounting/accruals/run/period-end",
      runs: (qs) =>
        `/core/accounting/accruals/runs?${cleanQueryString(qs)}`,
      runDetail: (runId) => `/core/accounting/accruals/runs/${runId}`,
    },
  };
