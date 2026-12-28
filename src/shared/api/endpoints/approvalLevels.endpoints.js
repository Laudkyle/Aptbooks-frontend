import { cleanQueryString } from "../query-string.js";

export const approvalLevelsEndpoints = {
    list: (qs) =>
      `/workflow/documents/approval-levels?${cleanQueryString(qs)}`,
    create: "/workflow/documents/approval-levels",
    get: (id) => `/workflow/documents/approval-levels/${id}`,
    update: (id) => `/workflow/documents/approval-levels/${id}`,
    delete: (id) => `/workflow/documents/approval-levels/${id}`,
    reorder: "/workflow/documents/approval-levels/reorder",
  };
