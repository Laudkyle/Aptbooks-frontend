import { BookOpen, CheckCircle2, Landmark, Scale, ScrollText, SlidersHorizontal } from 'lucide-react';
import { ROUTES } from '../../app/constants/routes.js';
import { PERMISSIONS } from '../../app/constants/permissions.js';
export const BANKING_PRIMARY_NAV=[
 {key:'overview',label:'Overview',description:'Bank controls and reconciliation health',to:ROUTES.banking,icon:Landmark,end:true,any:[PERMISSIONS.bankingAccountsRead,PERMISSIONS.bankingStatementsRead,PERMISSIONS.bankingReconciliationsRead]},
 {key:'accounts',label:'Bank accounts',description:'GL links, currencies and control limits',to:ROUTES.bankingAccounts,icon:Scale,any:[PERMISSIONS.bankingAccountsRead]},
 {key:'statements',label:'Statements',description:'Import, validate, match and lock',to:ROUTES.bankingStatements,icon:ScrollText,any:[PERMISSIONS.bankingStatementsRead]},
 {key:'reconciliation',label:'Reconciliation',description:'Bank-to-ledger period controls',to:ROUTES.bankingReconciliations,icon:CheckCircle2,any:[PERMISSIONS.bankingReconciliationsRead]},
 {key:'cashbook',label:'Cashbook',description:'Posted cash movements and balances',to:ROUTES.bankingCashbook,icon:BookOpen,any:[PERMISSIONS.bankingCashbookRead]},
 {key:'controls',label:'Matching controls',description:'Rules and matching tolerances',to:ROUTES.bankingMatchingRules,icon:SlidersHorizontal,any:[PERMISSIONS.bankingMatchingRulesManage]},
];
export function bankingSectionForPath(path=''){if(path.startsWith(ROUTES.bankingAccounts))return'accounts';if(path.startsWith(ROUTES.bankingStatements))return'statements';if(path.startsWith(ROUTES.bankingReconciliations))return'reconciliation';if(path.startsWith(ROUTES.bankingCashbook))return'cashbook';if(path.startsWith('/banking/matching'))return'controls';return'overview';}
