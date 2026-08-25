import React,{useMemo} from 'react';
import {Landmark} from 'lucide-react';
import {useLocation} from 'react-router-dom';
import {DomainWorkspaceShell} from '../../../shared/components/layout/DomainWorkspaceShell.jsx';
import {usePermissions} from '../../../shared/hooks/usePermissions.js';
import {BANKING_PRIMARY_NAV,bankingSectionForPath} from '../banking.navigation.js';
export function BankingWorkspaceLayout(){const loc=useLocation();const p=usePermissions();const primary=useMemo(()=>BANKING_PRIMARY_NAV.filter(i=>!i.any?.length||p.hasAny(i.any)),[p]);const key=bankingSectionForPath(loc.pathname);const label=primary.find(i=>i.key===key)?.label||'Banking';return <DomainWorkspaceShell title="Banking" badge="Bank subledger" subtitle="Statements, matching, reconciliations and bank controls in one auditable workspace." icon={Landmark} primary={primary} sectionLabel={label}/>;}
