import { cleanQueryString } from "../query-string.js";

export const approvalMappingsEndpoints = {
    list: (qs) =>
      `/workflow/documents/approval-mappings?${cleanQueryString(qs)}`,
    get: (documentTypeId) =>
      `/workflow/documents/approval-mappings/${documentTypeId}`,
    update: (documentTypeId) =>
      `/workflow/documents/approval-mappings/${documentTypeId}`,
  };
