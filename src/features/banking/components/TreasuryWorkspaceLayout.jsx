import React,{useMemo} from 'react';
import {WalletCards} from 'lucide-react';
import {useLocation} from 'react-router-dom';
import {DomainWorkspaceShell} from '../../../shared/components/layout/DomainWorkspaceShell.jsx';
import {usePermissions} from '../../../shared/hooks/usePermissions.js';
import {TREASURY_PRIMARY_NAV,treasurySectionForPath} from '../treasury.navigation.js';
export function TreasuryWorkspaceLayout(){const loc=useLocation();const p=usePermissions();const primary=useMemo(()=>TREASURY_PRIMARY_NAV.filter(i=>!i.any?.length||p.hasAny(i.any)),[p]);const key=treasurySectionForPath(loc.pathname);const label=primary.find(i=>i.key===key)?.label||'Treasury';return <DomainWorkspaceShell title="Treasury" badge="Cash & liquidity control" subtitle="Payments, approvals, transfers, cheque lifecycle and currency-aware liquidity management." icon={WalletCards} primary={primary} sectionLabel={label}/>;}
