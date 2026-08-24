export const documentsEndpoints = {
    types: {
      list: "/workflow/documents/types",
      create: "/workflow/documents/types",
      getLadder: (typeId) =>
        `/workflow/documents/types/${typeId}/approval-levels`,
      setApprovalLevels: (typeId) =>
        `/workflow/documents/types/${typeId}/approval-levels`,
    },
    approvalLevels: {
      list: "/workflow/documents/approval-levels",
      create: "/workflow/documents/approval-levels",
      global: "/workflow/documents/approval-levels/global",
      getUsers: (levelId) =>
        `/workflow/documents/approval-levels/${levelId}/users`,
      setUsers: (levelId) =>
        `/workflow/documents/approval-levels/${levelId}/users`,
    },
  };
