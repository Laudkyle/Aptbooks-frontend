import { endpoints } from '../../../shared/api/endpoints.js';

export function makeReportingConfigApi(http) {
  const { config } = endpoints.reporting;
  return {
    bucketSets: async () => (await http.get(config.agingBucketSets)).data?.data ?? [],
    createBucketSet: async (body) => (await http.post(config.agingBucketSets, body)).data?.data,
    updateBucketSet: async (id, body) => (await http.patch(config.agingBucketSet(id), body)).data?.data,
    deleteBucketSet: async (id) => (await http.delete(config.agingBucketSet(id))).data?.data,
    buckets: async (id) => (await http.get(config.agingBuckets(id))).data?.data ?? [],
    replaceBuckets: async (id, buckets) => (await http.put(config.agingBuckets(id), { buckets })).data?.data,
    cashFlow: async () => (await http.get(config.cashFlow)).data?.data,
    updateCashFlowAccount: async (id, body) => (await http.put(config.cashFlowAccount(id), body)).data?.data,
    createCashFlowCategory: async (body) => (await http.post(config.cashFlowCategories, body)).data?.data,
    deleteCashFlowCategory: async (id) => (await http.delete(config.cashFlowCategory(id))).data?.data
  };
}
