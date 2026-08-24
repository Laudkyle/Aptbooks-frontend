export const complianceEndpoints = {
    health: "/compliance/health",
    ifrs16: {
      settings: {
        get: "/compliance/ifrs16/settings",
        put: "/compliance/ifrs16/settings",
      },
      leases: {
        list: (qs) =>
          `/compliance/ifrs16/leases?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/compliance/ifrs16/leases",
        detail: (leaseId) => `/compliance/ifrs16/leases/${leaseId}`,
        update: (leaseId) => `/compliance/ifrs16/leases/${leaseId}`,
        delete: (leaseId) => `/compliance/ifrs16/leases/${leaseId}`,
        status: (leaseId) => `/compliance/ifrs16/leases/${leaseId}/status`,
        submit: (leaseId) => `/compliance/ifrs16/leases/${leaseId}/submit`,
        approve: (leaseId) => `/compliance/ifrs16/leases/${leaseId}/approve`,
        reject: (leaseId) => `/compliance/ifrs16/leases/${leaseId}/reject`,
        contract: (leaseId) => `/compliance/ifrs16/leases/${leaseId}/contract`,
        assets: (leaseId) => `/compliance/ifrs16/leases/${leaseId}/assets`,
        assetDetail: (leaseId, assetId) => `/compliance/ifrs16/leases/${leaseId}/assets/${assetId}`,
        payments: (leaseId, qs) => {
          const query = new URLSearchParams(qs ?? {}).toString();
          return `/compliance/ifrs16/leases/${leaseId}/payments${query ? `?${query}` : ''}`;
        },
        paymentDetail: (leaseId, paymentId) => `/compliance/ifrs16/leases/${leaseId}/payments/${paymentId}`,
        modifications: (leaseId) => `/compliance/ifrs16/leases/${leaseId}/modifications`,
        modificationDetail: (leaseId, modificationId) => `/compliance/ifrs16/leases/${leaseId}/modifications/${modificationId}`,
        modificationSubmit: (leaseId, modificationId) => `/compliance/ifrs16/leases/${leaseId}/modifications/${modificationId}/submit`,
        modificationApprove: (leaseId, modificationId) => `/compliance/ifrs16/leases/${leaseId}/modifications/${modificationId}/approve`,
        modificationReject: (leaseId, modificationId) => `/compliance/ifrs16/leases/${leaseId}/modifications/${modificationId}/reject`,
        modificationApply: (leaseId, modificationId) => `/compliance/ifrs16/leases/${leaseId}/modifications/${modificationId}/apply`,
        events: (leaseId, qs) => {
          const query = new URLSearchParams(qs ?? {}).toString();
          return `/compliance/ifrs16/leases/${leaseId}/events${query ? `?${query}` : ''}`;
        },
        postingLedger: (leaseId) => `/compliance/ifrs16/leases/${leaseId}/posting-ledger`,
        scheduleGenerate: (leaseId) =>
          `/compliance/ifrs16/leases/${leaseId}/schedule/generate`,
        schedule: (leaseId) => `/compliance/ifrs16/leases/${leaseId}/schedule`,
        post: (leaseId) => `/compliance/ifrs16/leases/${leaseId}/post`,
        initialRecognitionPost: (leaseId) =>
          `/compliance/ifrs16/leases/${leaseId}/initial-recognition/post`,
      },
      reports: {
        dashboard: (qs) => `/compliance/ifrs16/reports/dashboard?${new URLSearchParams(qs ?? {}).toString()}`,
        disclosures: (qs) => `/compliance/ifrs16/reports/disclosures?${new URLSearchParams(qs ?? {}).toString()}`,
      },
    },
    ifrs15: {
      settings: {
        get: "/compliance/ifrs15/settings",
        put: "/compliance/ifrs15/settings",
      },
      contracts: {
        list: (qs) =>
          `/compliance/ifrs15/contracts?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/compliance/ifrs15/contracts",
        detail: (contractId) => `/compliance/ifrs15/contracts/${contractId}`,
        update: (contractId) => `/compliance/ifrs15/contracts/${contractId}`,
        remove: (contractId) => `/compliance/ifrs15/contracts/${contractId}`,
        lifecycle: (contractId) => `/compliance/ifrs15/contracts/${contractId}/lifecycle`,
        submitForApproval: (contractId) => `/compliance/ifrs15/contracts/${contractId}/submit-for-approval`,
        approve: (contractId) => `/compliance/ifrs15/contracts/${contractId}/approve`,
        reject: (contractId) => `/compliance/ifrs15/contracts/${contractId}/reject`,
        activate: (contractId) =>
          `/compliance/ifrs15/contracts/${contractId}/activate`,
        obligations: (contractId) =>
          `/compliance/ifrs15/contracts/${contractId}/obligations`,
        obligation: (contractId, obligationId) =>
          `/compliance/ifrs15/contracts/${contractId}/obligations/${obligationId}`,
        scheduleGenerate: (contractId) =>
          `/compliance/ifrs15/contracts/${contractId}/schedule/generate`,
        schedule: (contractId) =>
          `/compliance/ifrs15/contracts/${contractId}/schedule`,
        post: (contractId) => `/compliance/ifrs15/contracts/${contractId}/post`,
        modifications: (contractId) => `/compliance/ifrs15/contracts/${contractId}/modifications`,
        modification: (contractId, modificationId) => `/compliance/ifrs15/contracts/${contractId}/modifications/${modificationId}`,
        submitModification: (contractId, modificationId) => `/compliance/ifrs15/contracts/${contractId}/modifications/${modificationId}/submit-for-approval`,
        approveModification: (contractId, modificationId) => `/compliance/ifrs15/contracts/${contractId}/modifications/${modificationId}/approve`,
        rejectModification: (contractId, modificationId) => `/compliance/ifrs15/contracts/${contractId}/modifications/${modificationId}/reject`,
        applyModification: (contractId, modificationId) =>
          `/compliance/ifrs15/contracts/${contractId}/modifications/${modificationId}/apply`,
        variableConsideration: (contractId) =>
          `/compliance/ifrs15/contracts/${contractId}/variable-consideration`,
        variableConsiderationItem: (contractId, variableConsiderationId) =>
          `/compliance/ifrs15/contracts/${contractId}/variable-consideration/${variableConsiderationId}`,
        reviewVariableConsideration: (contractId, variableConsiderationId) =>
          `/compliance/ifrs15/contracts/${contractId}/variable-consideration/${variableConsiderationId}/review`,
        approveVariableConsideration: (contractId, variableConsiderationId) =>
          `/compliance/ifrs15/contracts/${contractId}/variable-consideration/${variableConsiderationId}/approve`,
        applyVariableConsideration: (contractId) =>
          `/compliance/ifrs15/contracts/${contractId}/variable-consideration/apply`,
        financingTerms: (contractId) =>
          `/compliance/ifrs15/contracts/${contractId}/financing-terms`,
        financingPost: (contractId) => `/compliance/ifrs15/contracts/${contractId}/financing/post`,
        costs: (contractId) =>
          `/compliance/ifrs15/contracts/${contractId}/costs`,
        cost: (contractId, costId) =>
          `/compliance/ifrs15/contracts/${contractId}/costs/${costId}`,
        costScheduleGenerate: (contractId, costId) =>
          `/compliance/ifrs15/contracts/${contractId}/costs/${costId}/schedule/generate`,
        costSchedule: (contractId, costId) =>
          `/compliance/ifrs15/contracts/${contractId}/costs/${costId}/schedule`,
        costPost: (contractId, costId) =>
          `/compliance/ifrs15/contracts/${contractId}/costs/${costId}/post`,
        postingLedger: (contractId) => `/compliance/ifrs15/contracts/${contractId}/posting-ledger`,
        events: (contractId) => `/compliance/ifrs15/contracts/${contractId}/events`,
      },
      reports: {
        contractRollforward: (qs) => `/compliance/ifrs15/reports/contract-rollforward?${new URLSearchParams(qs ?? {}).toString()}`,
        rpo: (qs) => `/compliance/ifrs15/reports/remaining-performance-obligations?${new URLSearchParams(qs ?? {}).toString()}`,
        revenueDisaggregation: (qs) => `/compliance/ifrs15/reports/revenue-disaggregation?${new URLSearchParams(qs ?? {}).toString()}`,
        judgements: (qs) => `/compliance/ifrs15/reports/judgements?${new URLSearchParams(qs ?? {}).toString()}`,
      },
    },
    ias12: {
      health: "/compliance/ias12/health",
      settings: {
        get: "/compliance/ias12/settings",
        put: "/compliance/ias12/settings",
      },
      authorities: {
        list: "/compliance/ias12/authorities",
        create: "/compliance/ias12/authorities",
        update: (authorityId) => `/compliance/ias12/authorities/${authorityId}`,
      },
      rateSets: {
        list: "/compliance/ias12/rate-sets",
        create: "/compliance/ias12/rate-sets",
        lines: (rateSetId) => `/compliance/ias12/rate-sets/${rateSetId}/lines`,
        addLine: (rateSetId) =>
          `/compliance/ias12/rate-sets/${rateSetId}/lines`,
      },
      tempDiffCategories: {
        list: "/compliance/ias12/temp-difference-categories",
        create: "/compliance/ias12/temp-difference-categories",
      },
      tempDifferences: {
        list: (qs) =>
          `/compliance/ias12/temp-differences?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/compliance/ias12/temp-differences",
        update: (id) => `/compliance/ias12/temp-differences/${id}`,
        remove: (id) => `/compliance/ias12/temp-differences/${id}`,
        import: "/compliance/ias12/temp-differences/import",
        copyForward: "/compliance/ias12/temp-differences/copy-forward",
      },
      deferredTax: {
        compute: "/compliance/ias12/deferred-tax/compute",
        runs: (qs) =>
          `/compliance/ias12/deferred-tax/runs?${new URLSearchParams(qs ?? {}).toString()}`,
        runDetail: (runId) => `/compliance/ias12/deferred-tax/runs/${runId}`,
        finalize: (runId) =>
          `/compliance/ias12/deferred-tax/runs/${runId}/finalize`,
        post: "/compliance/ias12/deferred-tax/post",
        reverse: "/compliance/ias12/deferred-tax/reverse",
      },
      reports: {
        rollForward: (qs) =>
          `/compliance/ias12/reports/roll-forward?${new URLSearchParams(qs ?? {}).toString()}`,
        byCategory: (qs) =>
          `/compliance/ias12/reports/by-category?${new URLSearchParams(qs ?? {}).toString()}`,
        unrecognised: (qs) =>
          `/compliance/ias12/reports/unrecognised?${new URLSearchParams(qs ?? {}).toString()}`,
      },
    },
    ifrs9: {
      settings: {
        get: "/compliance/ifrs9/settings",
        put: "/compliance/ifrs9/settings",
      },
      models: {
        list: "/compliance/ifrs9/ecl-models",
        create: "/compliance/ifrs9/ecl-models",
        addBucket: (modelId) =>
          `/compliance/ifrs9/ecl-models/${modelId}/buckets`,
        addParameter: (modelId) =>
          `/compliance/ifrs9/ecl-models/${modelId}/parameters`,
      },
      counterparties: {
        upsertProfile: "/compliance/ifrs9/counterparties/profile",
        profile: (businessPartnerId) =>
          `/compliance/ifrs9/counterparties/${businessPartnerId}/profile`,
      },
      ecl: {
        compute: "/compliance/ifrs9/ecl/compute",
        runs: (qs) =>
          `/compliance/ifrs9/ecl/runs?${new URLSearchParams(qs ?? {}).toString()}`,
        runDetail: (runId) => `/compliance/ifrs9/ecl/runs/${runId}`,
        finalize: (runId) => `/compliance/ifrs9/ecl/runs/${runId}/finalize`,
        post: "/compliance/ifrs9/ecl/post",
        reverse: "/compliance/ifrs9/ecl/reverse",
      },
      reports: {
        allowanceMovement: (qs) =>
          `/compliance/ifrs9/reports/allowance-movement?${new URLSearchParams(qs ?? {}).toString()}`,
        disclosures: (qs) =>
          `/compliance/ifrs9/reports/disclosures?${new URLSearchParams(qs ?? {}).toString()}`,
      },

      macroScenarios: {
        list: "/compliance/ifrs9/macro-scenarios",
        create: "/compliance/ifrs9/macro-scenarios",
        addOverlay: (scenarioId) => `/compliance/ifrs9/macro-scenarios/${scenarioId}/overlays`,
      },
      sicrTriggers: {
        list: "/compliance/ifrs9/sicr-triggers",
        create: "/compliance/ifrs9/sicr-triggers",
      },
      analytics: {
        behavioral: "/compliance/ifrs9/analytics/behavioral",
      },
      modelChanges: {
        list: (qs) => `/compliance/ifrs9/model-changes?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/compliance/ifrs9/model-changes",
        submit: (changeId) => `/compliance/ifrs9/model-changes/${changeId}/submit`,
        approve: (changeId) => `/compliance/ifrs9/model-changes/${changeId}/approve`,
        reject: (changeId) => `/compliance/ifrs9/model-changes/${changeId}/reject`,
        apply: (changeId) => `/compliance/ifrs9/model-changes/${changeId}/apply`,
      },
    },
  };
