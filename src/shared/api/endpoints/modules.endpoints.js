export const modulesEndpoints = {
    business: {
      partners: {
        list: (qs) =>
          `/modules/business/partners?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/modules/business/partners",
        detail: (id) => `/modules/business/partners/${id}`,
        update: (id) => `/modules/business/partners/${id}`,
        taxProfile: (id) => `/modules/business/partners/${id}/tax-profile`,
        creditPolicy: (id) => `/modules/business/partners/${id}/credit-policy`,
        contacts: (id) => `/modules/business/partners/${id}/contacts`,
        contact: (id, contactId) =>
          `/modules/business/partners/${id}/contacts/${contactId}`,
        addresses: (id) => `/modules/business/partners/${id}/addresses`,
        address: (id, addressId) =>
          `/modules/business/partners/${id}/addresses/${addressId}`,
      },
      paymentConfig: {
        paymentTerms: "/modules/business/payment-config/payment-terms",
        paymentTerm: (id) =>
          `/modules/business/payment-config/payment-terms/${id}`,
        paymentMethods: "/modules/business/payment-config/payment-methods",
        paymentMethod: (id) => `/modules/business/payment-config/payment-methods/${id}`,
        paymentSettings: "/modules/business/payment-config/payment-settings",
      },
    },
    transactions: {
      invoices: {
        list: (qs) =>
          `/modules/transactions/invoices?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/modules/transactions/invoices",
        detail: (id) => `/modules/transactions/invoices/${id}`,
        update: (id) => `/modules/transactions/invoices/${id}`,
        submitForApproval: (id) =>
          `/modules/transactions/invoices/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/invoices/${id}/approve`,
        reject: (id) => `/modules/transactions/invoices/${id}/reject`,
        issue: (id) => `/modules/transactions/invoices/${id}/issue`,
        void: (id) => `/modules/transactions/invoices/${id}/void`,
        determineTaxes: (id = 'preview') => `/modules/transactions/invoices/${id}/determine-taxes`,
        einvoicePreview: (id) => `/modules/transactions/invoices/${id}/einvoice-preview`,
        filingStatus: (id) => `/modules/transactions/invoices/${id}/filing-status`,
      },
      bills: {
        list: (qs) =>
          `/modules/transactions/bills?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/modules/transactions/bills",
        detail: (id) => `/modules/transactions/bills/${id}`,
        update: (id) => `/modules/transactions/bills/${id}`,
        submitForApproval: (id) =>
          `/modules/transactions/bills/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/bills/${id}/approve`,
        reject: (id) => `/modules/transactions/bills/${id}/reject`,
        issue: (id) => `/modules/transactions/bills/${id}/issue`,
        void: (id) => `/modules/transactions/bills/${id}/void`,
        determineTaxes: (id = 'preview') => `/modules/transactions/bills/${id}/determine-taxes`,
      },
      customerReceipts: {
        list: (qs) =>
          `/modules/transactions/customer-receipts?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/modules/transactions/customer-receipts",
        detail: (id) => `/modules/transactions/customer-receipts/${id}`,
        update: (id) => `/modules/transactions/customer-receipts/${id}`,
        submitForApproval: (id) =>
          `/modules/transactions/customer-receipts/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/customer-receipts/${id}/approve`,
        reject: (id) => `/modules/transactions/customer-receipts/${id}/reject`,
        autoAllocate: (id) =>
          `/modules/transactions/customer-receipts/${id}/auto-allocate`,
        reallocate: (id) =>
          `/modules/transactions/customer-receipts/${id}/reallocate`,
        post: (id) => `/modules/transactions/customer-receipts/${id}/post`,
        void: (id) => `/modules/transactions/customer-receipts/${id}/void`,
      },
      vendorPayments: {
        list: (qs) =>
          `/modules/transactions/vendor-payments?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/modules/transactions/vendor-payments",
        detail: (id) => `/modules/transactions/vendor-payments/${id}`,
        update: (id) => `/modules/transactions/vendor-payments/${id}`,
        submitForApproval: (id) =>
          `/modules/transactions/vendor-payments/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/vendor-payments/${id}/approve`,
        reject: (id) => `/modules/transactions/vendor-payments/${id}/reject`,
        autoAllocate: (id) =>
          `/modules/transactions/vendor-payments/${id}/auto-allocate`,
        reallocate: (id) =>
          `/modules/transactions/vendor-payments/${id}/reallocate`,
        post: (id) => `/modules/transactions/vendor-payments/${id}/post`,
        void: (id) => `/modules/transactions/vendor-payments/${id}/void`,
      },
      creditNotes: {
        list: (qs) =>
          `/modules/transactions/credit-notes?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/modules/transactions/credit-notes",
        detail: (id) => `/modules/transactions/credit-notes/${id}`,
        update: (id) => `/modules/transactions/credit-notes/${id}`,
        submitForApproval: (id) =>
          `/modules/transactions/credit-notes/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/credit-notes/${id}/approve`,
        reject: (id) => `/modules/transactions/credit-notes/${id}/reject`,
        issue: (id) => `/modules/transactions/credit-notes/${id}/issue`,
        apply: (id) => `/modules/transactions/credit-notes/${id}/apply`,
        void: (id) => `/modules/transactions/credit-notes/${id}/void`,
      },
      debitNotes: {
        list: (qs) =>
          `/modules/transactions/debit-notes?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/modules/transactions/debit-notes",
        detail: (id) => `/modules/transactions/debit-notes/${id}`,
        update: (id) => `/modules/transactions/debit-notes/${id}`,
        submitForApproval: (id) =>
          `/modules/transactions/debit-notes/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/debit-notes/${id}/approve`,
        reject: (id) => `/modules/transactions/debit-notes/${id}/reject`,
        issue: (id) => `/modules/transactions/debit-notes/${id}/issue`,
        apply: (id) => `/modules/transactions/debit-notes/${id}/apply`,
        void: (id) => `/modules/transactions/debit-notes/${id}/void`,
      },
      quotations: {
        list: (qs) => `/modules/transactions/quotations?${new URLSearchParams(qs ?? {}).toString()}`,
        create: '/modules/transactions/quotations',
        detail: (id) => `/modules/transactions/quotations/${id}`,
        update: (id) => `/modules/transactions/quotations/${id}`,
        submitForApproval: (id) => `/modules/transactions/quotations/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/quotations/${id}/approve`,
        reject: (id) => `/modules/transactions/quotations/${id}/reject`,
        issue: (id) => `/modules/transactions/quotations/${id}/issue`,
        void: (id) => `/modules/transactions/quotations/${id}/void`,
      },
      salesOrders: {
        list: (qs) => `/modules/transactions/sales-orders?${new URLSearchParams(qs ?? {}).toString()}`,
        create: '/modules/transactions/sales-orders',
        detail: (id) => `/modules/transactions/sales-orders/${id}`,
        update: (id) => `/modules/transactions/sales-orders/${id}`,
        submitForApproval: (id) => `/modules/transactions/sales-orders/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/sales-orders/${id}/approve`,
        reject: (id) => `/modules/transactions/sales-orders/${id}/reject`,
        issue: (id) => `/modules/transactions/sales-orders/${id}/issue`,
        void: (id) => `/modules/transactions/sales-orders/${id}/void`,
      },
      purchaseRequisitions: {
        list: (qs) => `/modules/transactions/purchase-requisitions?${new URLSearchParams(qs ?? {}).toString()}`,
        create: '/modules/transactions/purchase-requisitions',
        detail: (id) => `/modules/transactions/purchase-requisitions/${id}`,
        update: (id) => `/modules/transactions/purchase-requisitions/${id}`,
        submitForApproval: (id) => `/modules/transactions/purchase-requisitions/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/purchase-requisitions/${id}/approve`,
        reject: (id) => `/modules/transactions/purchase-requisitions/${id}/reject`,
        issue: (id) => `/modules/transactions/purchase-requisitions/${id}/issue`,
        void: (id) => `/modules/transactions/purchase-requisitions/${id}/void`,
      },
      purchaseOrders: {
        list: (qs) => `/modules/transactions/purchase-orders?${new URLSearchParams(qs ?? {}).toString()}`,
        create: '/modules/transactions/purchase-orders',
        detail: (id) => `/modules/transactions/purchase-orders/${id}`,
        update: (id) => `/modules/transactions/purchase-orders/${id}`,
        submitForApproval: (id) => `/modules/transactions/purchase-orders/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/purchase-orders/${id}/approve`,
        reject: (id) => `/modules/transactions/purchase-orders/${id}/reject`,
        issue: (id) => `/modules/transactions/purchase-orders/${id}/issue`,
        void: (id) => `/modules/transactions/purchase-orders/${id}/void`,
      },
      goodsReceipts: {
        list: (qs) => `/modules/transactions/goods-receipts?${new URLSearchParams(qs ?? {}).toString()}`,
        create: '/modules/transactions/goods-receipts',
        detail: (id) => `/modules/transactions/goods-receipts/${id}`,
        update: (id) => `/modules/transactions/goods-receipts/${id}`,
        submitForApproval: (id) => `/modules/transactions/goods-receipts/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/goods-receipts/${id}/approve`,
        reject: (id) => `/modules/transactions/goods-receipts/${id}/reject`,
        post: (id) => `/modules/transactions/goods-receipts/${id}/post`,
        void: (id) => `/modules/transactions/goods-receipts/${id}/void`,
      },
      expenses: {
        list: (qs) => `/modules/transactions/expenses?${new URLSearchParams(qs ?? {}).toString()}`,
        create: '/modules/transactions/expenses',
        detail: (id) => `/modules/transactions/expenses/${id}`,
        update: (id) => `/modules/transactions/expenses/${id}`,
        submitForApproval: (id) => `/modules/transactions/expenses/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/expenses/${id}/approve`,
        reject: (id) => `/modules/transactions/expenses/${id}/reject`,
        post: (id) => `/modules/transactions/expenses/${id}/post`,
        void: (id) => `/modules/transactions/expenses/${id}/void`,
      },
      pettyCash: {
        list: (qs) => `/modules/transactions/petty-cash?${new URLSearchParams(qs ?? {}).toString()}`,
        create: '/modules/transactions/petty-cash',
        detail: (id) => `/modules/transactions/petty-cash/${id}`,
        update: (id) => `/modules/transactions/petty-cash/${id}`,
        submitForApproval: (id) => `/modules/transactions/petty-cash/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/petty-cash/${id}/approve`,
        reject: (id) => `/modules/transactions/petty-cash/${id}/reject`,
        post: (id) => `/modules/transactions/petty-cash/${id}/post`,
        void: (id) => `/modules/transactions/petty-cash/${id}/void`,
      },
      advances: {
        list: (qs) => `/modules/transactions/advances?${new URLSearchParams(qs ?? {}).toString()}`,
        create: '/modules/transactions/advances',
        detail: (id) => `/modules/transactions/advances/${id}`,
        update: (id) => `/modules/transactions/advances/${id}`,
        submitForApproval: (id) => `/modules/transactions/advances/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/advances/${id}/approve`,
        reject: (id) => `/modules/transactions/advances/${id}/reject`,
        post: (id) => `/modules/transactions/advances/${id}/post`,
        void: (id) => `/modules/transactions/advances/${id}/void`,
      },
      returns: {
        list: (qs) => `/modules/transactions/returns?${new URLSearchParams(qs ?? {}).toString()}`,
        create: '/modules/transactions/returns',
        detail: (id) => `/modules/transactions/returns/${id}`,
        update: (id) => `/modules/transactions/returns/${id}`,
        submitForApproval: (id) => `/modules/transactions/returns/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/returns/${id}/approve`,
        reject: (id) => `/modules/transactions/returns/${id}/reject`,
        post: (id) => `/modules/transactions/returns/${id}/post`,
        void: (id) => `/modules/transactions/returns/${id}/void`,
      },
      refunds: {
        list: (qs) => `/modules/transactions/refunds?${new URLSearchParams(qs ?? {}).toString()}`,
        create: '/modules/transactions/refunds',
        detail: (id) => `/modules/transactions/refunds/${id}`,
        update: (id) => `/modules/transactions/refunds/${id}`,
        submitForApproval: (id) => `/modules/transactions/refunds/${id}/submit-for-approval`,
        approve: (id) => `/modules/transactions/refunds/${id}/approve`,
        reject: (id) => `/modules/transactions/refunds/${id}/reject`,
        post: (id) => `/modules/transactions/refunds/${id}/post`,
        void: (id) => `/modules/transactions/refunds/${id}/void`,
      },
    },


    printing: {
      documentTemplates: {
        list: (qs) =>
          `/modules/printing/templates?${new URLSearchParams(qs ?? {}).toString()}`,
        create: "/modules/printing/templates/",
        detail: (id) => `/modules/printing/templates/${id}`,
        update: (id) => `/modules/printing/templates/${id}`,
        publish: (id) => `/modules/printing/templates/${id}/publish`,
        previewSample: (documentType, templateId) =>
          `/modules/printing/render/sample/${documentType}?${new URLSearchParams(templateId ? { templateId } : {}).toString()}`,
      },
      assignments: {
        list: (qs) =>
          `/modules/printing/templates/assignments?${new URLSearchParams(qs ?? {}).toString()}`,
        upsert: "/modules/printing/templates/assignments",
      },
      render: {
        document: (documentType, documentId, qs) =>
          `/modules/printing/render/${documentType}/${documentId}?${new URLSearchParams(qs ?? {}).toString()}`,
      },
    },
    ar: {
      collections: {
        queue: (qs) =>
          `/modules/ar/collections/queue?${new URLSearchParams(qs ?? {}).toString()}`,
        queuePartner: (partnerId, qs) =>
          `/modules/ar/collections/queue/${partnerId}?${new URLSearchParams(qs ?? {}).toString()}`,
        dunningTemplates: "/modules/ar/collections/dunning/templates",
        dunningTemplate: (id) =>
          `/modules/ar/collections/dunning/templates/${id}`,
        dunningRules: "/modules/ar/collections/dunning/rules",
        dunningRule: (id) => `/modules/ar/collections/dunning/rules/${id}`,
        cases: (qs) =>
          `/modules/ar/collections/cases?${new URLSearchParams(qs ?? {}).toString()}`,
        case: (id) => `/modules/ar/collections/cases/${id}`,
        caseActions: (id) => `/modules/ar/collections/cases/${id}/actions`,
        dunningRuns: "/modules/ar/collections/dunning/runs",
        dunningRun: (id) => `/modules/ar/collections/dunning/runs/${id}`,
      },
      disputes: {
        reasonCodes: "/modules/ar/disputes/reason-codes",
        reasonCode: (code) => `/modules/ar/disputes/reason-codes/${code}`,
        list: (qs) =>
          `/modules/ar/disputes?${new URLSearchParams(qs ?? {}).toString()}`,
        detail: (id) => `/modules/ar/disputes/${id}`,
        create: "/modules/ar/disputes",
        actions: (id) => `/modules/ar/disputes/${id}/actions`,
        resolve: (id) => `/modules/ar/disputes/${id}/resolve`,
        void: (id) => `/modules/ar/disputes/${id}/void`,
      },
      writeoffs: {
        reasonCodes: "/modules/ar/writeoffs/reason-codes",
        reasonCode: (code) => `/modules/ar/writeoffs/reason-codes/${code}`,
        settings: "/modules/ar/writeoffs/settings",
        list: (qs) =>
          `/modules/ar/writeoffs?${new URLSearchParams(qs ?? {}).toString()}`,
        detail: (id) => `/modules/ar/writeoffs/${id}`,
        create: "/modules/ar/writeoffs",
        submit: (id) => `/modules/ar/writeoffs/${id}/submit`,
        approve: (id) => `/modules/ar/writeoffs/${id}/approve`,
        reject: (id) => `/modules/ar/writeoffs/${id}/reject`,
        post: (id) => `/modules/ar/writeoffs/${id}/post`,
        void: (id) => `/modules/ar/writeoffs/${id}/void`,
      },
      paymentPlans: {
        list: (qs) =>
          `/modules/ar/payment-plans?${new URLSearchParams(qs ?? {}).toString()}`,
        detail: (id) => `/modules/ar/payment-plans/${id}`,
        create: "/modules/ar/payment-plans",
        cancel: (id) => `/modules/ar/payment-plans/${id}/cancel`,
        markInstallmentPaid: (id, installmentId) =>
          `/modules/ar/payment-plans/${id}/installments/${installmentId}/mark-paid`,
      },
    },
  };
