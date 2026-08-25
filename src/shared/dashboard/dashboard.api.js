import { ensureIdempotencyKey } from '../api/idempotency.js';
function idem(options={}){return{...options,headers:ensureIdempotencyKey(options.headers||{})};}
export function makeDashboardApi(http){const base='/reporting/dashboards';const unwrap=(p)=>p.then(r=>r.data?.data??r.data);return{
  list:(params={})=>unwrap(http.get(base,{params})),get:(id)=>unwrap(http.get(`${base}/${id}`)),create:(b,o={})=>unwrap(http.post(base,b,idem(o))),saveDesign:(id,b,o={})=>unwrap(http.put(`${base}/${id}/design`,b,idem(o))),archive:(id,o={})=>unwrap(http.post(`${base}/${id}/archive`,{},idem(o))),
  metrics:{list:()=>unwrap(http.get(`${base}/metrics`)),execute:(b)=>unwrap(http.post(`${base}/metrics/execute-one`,b)),executeBatch:(requests)=>unwrap(http.post(`${base}/metrics/execute`,{requests}))},
  templates:{list:(params={})=>unwrap(http.get(`${base}/templates`,{params})),get:(id)=>unwrap(http.get(`${base}/templates/${id}`)),create:(b,o={})=>unwrap(http.post(`${base}/templates`,b,idem(o))),update:(id,b,o={})=>unwrap(http.put(`${base}/templates/${id}`,b,idem(o))),instantiate:(id,b={},o={})=>unwrap(http.post(`${base}/templates/${id}/instantiate`,b,idem(o))),archive:(id,o={})=>unwrap(http.post(`${base}/templates/${id}/archive`,{},idem(o)))},
  placements:{list:(id)=>unwrap(http.get(`${base}/${id}/placements`)),save:(id,placements,o={})=>unwrap(http.put(`${base}/${id}/placements`,{placements},idem(o))),forLocation:(key)=>unwrap(http.get(`${base}/location/${key}`))},
  revisions:(id)=>unwrap(http.get(`${base}/${id}/revisions`)),snapshots:{list:(id)=>unwrap(http.get(`${base}/${id}/snapshots`)),create:(id,b={},o={})=>unwrap(http.post(`${base}/${id}/snapshots`,b,idem(o)))}
};}
