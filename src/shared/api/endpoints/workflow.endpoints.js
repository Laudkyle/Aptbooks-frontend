import { cleanQueryString } from "../query-string.js";

export const workflowEndpoints = {
    approvalsInbox: (qs) => {
      const query = cleanQueryString(qs);
      return `/workflow/approvals/inbox${query ? `?${query}` : ''}`;
    },
  };
