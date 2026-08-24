export const approvalLevelsEndpoints = {
    list: (qs) =>
      `/workflow/documents/approval-levels?${new URLSearchParams(qs ?? {}).toString()}`,
    create: "/workflow/documents/approval-levels",
    get: (id) => `/workflow/documents/approval-levels/${id}`,
    update: (id) => `/workflow/documents/approval-levels/${id}`,
    delete: (id) => `/workflow/documents/approval-levels/${id}`,
    reorder: "/workflow/documents/approval-levels/reorder",
  };
