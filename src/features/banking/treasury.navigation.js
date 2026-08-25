import { ArrowLeftRight, BadgeCheck, Banknote, FileStack, Gauge, LineChart, Receipt, ShieldCheck } from 'lucide-react';
import { ROUTES } from '../../app/constants/routes.js';
import { PERMISSIONS } from '../../app/constants/permissions.js';
export const TREASURY_PRIMARY_NAV=[
 {key:'overview',label:'Overview',description:'Liquidity, approvals and exceptions',to:ROUTES.treasury,icon:Gauge,end:true,any:[PERMISSIONS.bankingTreasuryRead]},
 {key:'payments',label:'Payments',description:'Controlled payment runs',to:ROUTES.paymentRuns,icon:Banknote,any:[PERMISSIONS.bankingTreasuryRead]},
 {key:'transfers',label:'Transfers',description:'Same-currency bank movements',to:ROUTES.bankTransfers,icon:ArrowLeftRight,any:[PERMISSIONS.bankingTreasuryRead]},
 {key:'approvals',label:'Approvals',description:'Maker-checker approval batches',to:ROUTES.paymentApprovalBatches,icon:FileStack,any:[PERMISSIONS.bankingTreasuryRead]},
 {key:'cheques',label:'Cheques',description:'Issue, clear, void and bounce controls',to:ROUTES.cheques,icon:Receipt,any:[PERMISSIONS.bankingTreasuryRead]},
 {key:'forecast',label:'Cash forecast',description:'Currency-aware liquidity outlook',to:ROUTES.cashForecast,icon:LineChart,any:[PERMISSIONS.bankingTreasuryRead]},
 {key:'controls',label:'Controls',description:'Segregation of duties and tolerances',to:ROUTES.treasuryControls,icon:ShieldCheck,any:[PERMISSIONS.bankingTreasuryManage]},
];
export function treasurySectionForPath(path=''){if(path.startsWith(ROUTES.paymentRuns))return'payments';if(path.startsWith(ROUTES.bankTransfers))return'transfers';if(path.startsWith(ROUTES.paymentApprovalBatches))return'approvals';if(path.startsWith(ROUTES.cheques))return'cheques';if(path.startsWith(ROUTES.cashForecast))return'forecast';if(path.startsWith(ROUTES.treasuryControls))return'controls';return'overview';}
