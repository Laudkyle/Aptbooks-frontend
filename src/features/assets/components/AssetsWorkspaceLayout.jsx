import React,{useMemo} from 'react';
import { Landmark } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { DomainWorkspaceShell } from '../../../shared/components/layout/DomainWorkspaceShell.jsx';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { ASSETS_PRIMARY_NAV, ASSETS_SECTION_META, assetSectionForPath } from '../assets.navigation.js';
function allowed(item,a){return !item.any?.length||a.hasAny(item.any);}
export function AssetsWorkspaceLayout(){const location=useLocation();const a=usePermissions();const section=assetSectionForPath(location.pathname);const primary=useMemo(()=>ASSETS_PRIMARY_NAV.filter(i=>allowed(i,a)),[a]);return <DomainWorkspaceShell title="Assets" badge="Fixed asset subledger" subtitle="Lifecycle accounting, custody, valuation and auditable depreciation in one controlled workspace." icon={Landmark} primary={primary} sectionLabel={ASSETS_SECTION_META[section]?.label||'Assets'} />;}
