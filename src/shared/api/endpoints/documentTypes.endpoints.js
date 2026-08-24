export const documentTypesEndpoints = {
    list: (qs) =>
      `/workflow/documents/types?${new URLSearchParams(qs ?? {}).toString()}`,
    create: "/workflow/documents/types",
    get: (id) => `/workflow/documents/types/${id}`,
    update: (id) => `/workflow/documents/types/${id}`,
    delete: (id) => `/workflow/documents/types/${id}`,
    approvalLevels: (id) =>
      `/workflow/documents/types/${id}/approval-levels`,
    updateApprovalLevels: (id) =>
      `/workflow/documents/types/${id}/approval-levels`,
  };
