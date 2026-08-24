export const approvalMappingsEndpoints = {
    list: (qs) =>
      `/workflow/documents/approval-mappings?${new URLSearchParams(qs ?? {}).toString()}`,
    get: (documentTypeId) =>
      `/workflow/documents/approval-mappings/${documentTypeId}`,
    update: (documentTypeId) =>
      `/workflow/documents/approval-mappings/${documentTypeId}`,
  };
