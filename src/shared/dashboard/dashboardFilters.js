function iso(d){return d.toISOString().slice(0,10);}
export function resolveDashboardFilters(filters={}) {
  if(filters.fromDate||filters.toDate)return {fromDate:filters.fromDate||undefined,toDate:filters.toDate||undefined};
  const now=new Date();const preset=filters.preset||'this_month';let from=new Date(now),to=new Date(now);
  if(preset==='today'){/* current */}
  else if(preset==='this_quarter'){const q=Math.floor(now.getMonth()/3)*3;from=new Date(now.getFullYear(),q,1);to=new Date(now.getFullYear(),q+3,0);}
  else if(preset==='this_year'||preset==='this_financial_year'){from=new Date(now.getFullYear(),0,1);to=new Date(now.getFullYear(),11,31);}
  else if(preset==='rolling_12_months'){from=new Date(now.getFullYear(),now.getMonth()-11,1);to=new Date(now.getFullYear(),now.getMonth()+1,0);}
  else {from=new Date(now.getFullYear(),now.getMonth(),1);to=new Date(now.getFullYear(),now.getMonth()+1,0);}
  return {fromDate:iso(from),toDate:iso(to)};
}
export const DASHBOARD_FILTER_PRESETS=[
  {value:'today',label:'Today'},
  {value:'this_month',label:'This month'},
  {value:'this_quarter',label:'This quarter'},
  {value:'this_year',label:'This year'},
  {value:'rolling_12_months',label:'Rolling 12 months'},
];
