import { endpoints } from '../../../../shared/api/endpoints.js';

export function makeIntegrationsApi(http) {
  const { webhooks, connections, taxForms } = endpoints.modules.integrationAdmin;
  const data = (response) => response.data?.data ?? response.data;
  return {
    webhooks: async () => data(await http.get(webhooks.list)),
    createWebhook: async (body) => data(await http.post(webhooks.list, body)),
    disableWebhook: async (id) => data(await http.post(webhooks.disable(id), {})),
    rotateWebhookSecret: async (id) => data(await http.post(webhooks.rotateSecret(id), {})),

    connections: async () => data(await http.get(connections.list)),
    createConnection: async (body) => data(await http.post(connections.list, body)),
    updateConnection: async (id, body) => data(await http.put(connections.detail(id), body)),
    testConnection: async (id) => data(await http.post(connections.test(id), {})),
    deleteConnection: async (id) => data(await http.delete(connections.detail(id))),

    vendorTaxProfile: async (vendorId) => {
      try {
        return data(await http.get(taxForms.vendorProfile(vendorId)));
      } catch (error) {
        // A vendor without saved details is normal, not a failure.
        if (error?.status === 404 || error?.response?.status === 404) return null;
        throw error;
      }
    },
    saveVendorTaxProfile: async (vendorId, body) => data(await http.put(taxForms.vendorProfile(vendorId), body)),
    taxFormRuns: async () => data(await http.get(taxForms.runs)),
    createTaxFormRun: async (body) => data(await http.post(taxForms.runs, body)),
    generateTaxFormRun: async (id) => data(await http.post(taxForms.generate(id), {})),
    taxForms: async (id) => data(await http.get(taxForms.forms(id))),
    exportTaxForms: async (id) => http.get(taxForms.exportCsv(id), { responseType: 'blob' })
  };
}
