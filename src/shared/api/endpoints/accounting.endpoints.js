export const accountingEndpoints = {
    accounts: {
      list: (qs) =>
        `/core/accounting/accounts?${new URLSearchParams(qs ?? {}).toString()}`,
      create: "/core/accounting/accounts",
      detail: (id) => `/core/accounting/accounts/${id}`,
      report: (id, qs) => `/core/accounting/accounts/${id}/report?${new URLSearchParams(qs ?? {}).toString()}`,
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
        `/core/accounting/journals?${new URLSearchParams(qs ?? {}).toString()}`,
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
        `/core/accounting/balances/trial-balance?${new URLSearchParams(qs ?? {}).toString()}`,
      gl: (qs) =>
        `/core/accounting/balances/gl?${new URLSearchParams(qs ?? {}).toString()}`,
      accountActivity: (qs) =>
        `/core/accounting/balances/account-activity?${new URLSearchParams(qs ?? {}).toString()}`,
    },
    statements: {
      trialBalance: (qs) =>
        `/core/accounting/statements/trial-balance?${new URLSearchParams(qs ?? {}).toString()}`,
      incomeStatement: (qs) =>
        `/core/accounting/statements/income-statement?${new URLSearchParams(qs ?? {}).toString()}`,
      balanceSheet: (qs) =>
        `/core/accounting/statements/balance-sheet?${new URLSearchParams(qs ?? {}).toString()}`,
      cashFlow: (qs) =>
        `/core/accounting/statements/cash-flow?${new URLSearchParams(qs ?? {}).toString()}`,
      changesInEquity: (qs) =>
        `/core/accounting/statements/changes-in-equity?${new URLSearchParams(qs ?? {}).toString()}`,
    },
    exports: {
      trialBalance: (qs) =>
        `/core/accounting/exports/trial-balance?${new URLSearchParams(qs ?? {}).toString()}`,
      generalLedger: (qs) =>
        `/core/accounting/exports/general-ledger?${new URLSearchParams(qs ?? {}).toString()}`,
      accountActivity: (qs) =>
        `/core/accounting/exports/account-activity?${new URLSearchParams(qs ?? {}).toString()}`,
    },
    imports: {
      coa: (qs) =>
        `/core/accounting/imports/coa?${new URLSearchParams(qs ?? {}).toString()}`,
      journals: (qs) =>
        `/core/accounting/imports/journals?${new URLSearchParams(qs ?? {}).toString()}`,
    },
    fx: {
      rateTypes: "/core/accounting/fx/rate-types",
      createRateType: "/core/accounting/fx/rate-types",
      rates: (qs) =>
        `/core/accounting/fx/rates?${new URLSearchParams(qs ?? {}).toString()}`,
      upsertRate: "/core/accounting/fx/rates",
      effectiveRate: (qs) =>
        `/core/accounting/fx/rates/effective?${new URLSearchParams(qs ?? {}).toString()}`,
    },
    reconciliation: {
      period: (qs) =>
        `/core/accounting/reconciliation/period?${new URLSearchParams(qs ?? {}).toString()}`,

      discrepancyDetails: (qs) =>
        `/core/accounting/reconciliation/discrepancy-details?${new URLSearchParams(qs ?? {}).toString()}`,

      autoCorrect: "/core/accounting/reconciliation/auto-correct",
      rebuildBalances: "/core/accounting/reconciliation/rebuild-balances",
      history: (qs) =>
        `/core/accounting/reconciliation/history?${new URLSearchParams(qs ?? {}).toString()}`,
      policy: "/core/accounting/reconciliation/policy",
      export: (qs) =>
        `/core/accounting/reconciliation/export?${new URLSearchParams(qs ?? {}).toString()}`,
    },
    integrity: {
      run: "/core/accounting/integrity/run",
      latest: "/core/accounting/integrity/latest",
      runById: (id) => `/core/accounting/integrity/runs/${id}`,
    },
    policy: {
      effective: (qs) => `/core/accounting/policy/effective?${new URLSearchParams(qs ?? {}).toString()}`,
      versions: "/core/accounting/policy/versions",
    },
    tax: {
      workspace: "/core/accounting/tax/workspace",
      jurisdictions: "/core/accounting/tax/jurisdictions",
      jurisdictionUpdate: (id) => `/core/accounting/tax/jurisdictions/${id}`,
      jurisdictionDelete: (id) => `/core/accounting/tax/jurisdictions/${id}`,
      codes: (qs) =>
        `/core/accounting/tax/codes?${new URLSearchParams(qs ?? {}).toString()}`,
      codeUpdate: (id) => `/core/accounting/tax/codes/${id}`,
      codeDelete: (id) => `/core/accounting/tax/codes/${id}`,
      settingsGet: "/core/accounting/tax/settings",
      settingsPut: "/core/accounting/tax/settings",
      adjustments: (qs) => `/core/accounting/tax/adjustments?${new URLSearchParams(qs ?? {}).toString()}`,
      createAdjustment: "/core/accounting/tax/adjustments",
      postAdjustment: (id) => `/core/accounting/tax/adjustments/${id}/post`,
      voidAdjustment: (id) => `/core/accounting/tax/adjustments/${id}/void`,
      registrations: (qs) => `/core/accounting/tax/registrations?${new URLSearchParams(qs ?? {}).toString()}`,
      registrationCreate: `/core/accounting/tax/registrations`,
      registrationUpdate: (id) => `/core/accounting/tax/registrations/${id}`,
      rules: (qs) => `/core/accounting/tax/rules?${new URLSearchParams(qs ?? {}).toString()}`,
      ruleCreate: `/core/accounting/tax/rules`,
      ruleUpdate: (id) => `/core/accounting/tax/rules/${id}`,
      taxProfiles: (qs) => `/core/accounting/tax/partner-profiles?${new URLSearchParams(qs ?? {}).toString()}`,
      einvoicingSettings: `/core/accounting/tax/einvoicing/settings`,
      returnsConfig: (qs) => `/core/accounting/tax/returns/config?${new URLSearchParams(qs ?? {}).toString()}`,
      returnTemplates: (qs) => `/core/accounting/tax/returns/templates?${new URLSearchParams(qs ?? {}).toString()}`,
      countryPacks: (qs) => `/core/accounting/tax/country-packs?${new URLSearchParams(qs ?? {}).toString()}`,
      countryPackInstall: `/core/accounting/tax/country-packs/install`,
      ghanaSetupChecklist: `/core/accounting/tax/ghana/setup-checklist`,
      ghanaDiagnostics: `/core/accounting/tax/ghana/diagnostics`,
      ghanaCalculate: `/core/accounting/tax/ghana/calculate`,
      ghanaInstallWorkflows: `/core/accounting/tax/ghana/install-workflows`,
      automationRules: (qs) => `/core/accounting/tax/automation-rules?${new URLSearchParams(qs ?? {}).toString()}`,
      filingAdapters: (qs) => `/core/accounting/tax/filing-adapters?${new URLSearchParams(qs ?? {}).toString()}`,
      withholdingDashboard: (qs) => `/core/accounting/tax/withholding/dashboard?${new URLSearchParams(qs ?? {}).toString()}`,
      withholdingOpenItems: (qs) => `/core/accounting/tax/withholding/open-items?${new URLSearchParams(qs ?? {}).toString()}`,
      withholdingRemittances: (qs) => `/core/accounting/tax/withholding/remittances?${new URLSearchParams(qs ?? {}).toString()}`,
      withholdingRemittanceDetail: (id) => `/core/accounting/tax/withholding/remittances/${id}`,
      withholdingRemittanceSubmit: (id) => `/core/accounting/tax/withholding/remittances/${id}/submit`,
      withholdingRemittanceApprove: (id) => `/core/accounting/tax/withholding/remittances/${id}/approve`,
      withholdingRemittanceReject: (id) => `/core/accounting/tax/withholding/remittances/${id}/reject`,
      withholdingRemittancePost: (id) => `/core/accounting/tax/withholding/remittances/${id}/post`,
      withholdingRemittanceVoid: (id) => `/core/accounting/tax/withholding/remittances/${id}/void`,
      withholdingCertificates: (qs) => `/core/accounting/tax/withholding/certificates?${new URLSearchParams(qs ?? {}).toString()}`,
      withholdingCertificateDetail: (id) => `/core/accounting/tax/withholding/certificates/${id}`,
      withholdingCertificateSubmit: (id) => `/core/accounting/tax/withholding/certificates/${id}/submit`,
      withholdingCertificateApprove: (id) => `/core/accounting/tax/withholding/certificates/${id}/approve`,
      withholdingCertificateReject: (id) => `/core/accounting/tax/withholding/certificates/${id}/reject`,
      withholdingCertificatePost: (id) => `/core/accounting/tax/withholding/certificates/${id}/post`,
      withholdingCertificateVoid: (id) => `/core/accounting/tax/withholding/certificates/${id}/void`,

      // Ghana compliance centre — exact GRA 1–6 backend contracts
      catalogProfiles: (qs) => `/core/accounting/tax/catalog-profiles?${new URLSearchParams(qs ?? {}).toString()}`,
      catalogProfile: (id) => `/core/accounting/tax/catalog-profiles/${id}`,
      ledger: (qs) => `/core/accounting/tax/ledger?${new URLSearchParams(qs ?? {}).toString()}`,
      partnerProfiles: (qs) => `/core/accounting/tax/partner-profiles?${new URLSearchParams(qs ?? {}).toString()}`,
      partnerProfile: (id) => `/core/accounting/tax/partner-profiles/${id}`,
      ghanaReadiness: (qs) => `/core/accounting/tax/ghana/readiness?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaWithholdingRates: `/core/accounting/tax/ghana/withholding/rates`,
      ghanaWithholdingDashboard: (qs) => `/core/accounting/tax/ghana/withholding/dashboard?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaWithholdingReconciliation: (qs) => `/core/accounting/tax/ghana/withholding/reconciliation?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaWithholdingThresholdPosition: (qs) => `/core/accounting/tax/ghana/withholding/threshold-position?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaWithholdingPreview: `/core/accounting/tax/ghana/withholding/preview`,
      ghanaWithholdingEvents: (qs) => `/core/accounting/tax/ghana/withholding/events?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaWithholdingCertificates: (qs) => `/core/accounting/tax/ghana/withholding/certificates?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaWithholdingCertificateReceived: `/core/accounting/tax/ghana/withholding/certificates/received`,
      ghanaWithholdingReturns: (qs) => `/core/accounting/tax/ghana/withholding/returns?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaWithholdingReturn: (id) => `/core/accounting/tax/ghana/withholding/returns/${id}`,
      ghanaWithholdingReturnFinalize: (id) => `/core/accounting/tax/ghana/withholding/returns/${id}/finalize`,
      ghanaWithholdingReturnFiled: (id) => `/core/accounting/tax/ghana/withholding/returns/${id}/filed`,
      ghanaWithholdingRemittances: (qs) => `/core/accounting/tax/ghana/withholding/remittances?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaWithholdingRemittancePost: (id) => `/core/accounting/tax/ghana/withholding/remittances/${id}/post`,
      ghanaWithholdingRemittanceVoid: (id) => `/core/accounting/tax/ghana/withholding/remittances/${id}/void`,
      ghanaVatRegistrationMonitor: (qs) => `/core/accounting/tax/ghana/vat/registration-monitor?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaVatApportionments: (qs) => `/core/accounting/tax/ghana/vat/apportionments?${new URLSearchParams(qs ?? {}).toString()}`,
      ghanaVatApportionmentCalculate: `/core/accounting/tax/ghana/vat/apportionments/calculate`,
      ghanaVatApportionmentPost: (id) => `/core/accounting/tax/ghana/vat/apportionments/${id}/post`,
      ghanaVatApportionmentVoid: (id) => `/core/accounting/tax/ghana/vat/apportionments/${id}/void`,
      ghanaImportedServices: (qs) => `/core/accounting/tax/ghana/imported-services?${new URLSearchParams(qs ?? {}).toString()}`,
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
        `/core/accounting/accruals/runs?${new URLSearchParams(qs ?? {}).toString()}`,
      runDetail: (runId) => `/core/accounting/accruals/runs/${runId}`,
    },
  };
