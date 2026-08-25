import React,{useMemo} from 'react';
import { Boxes } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { DomainWorkspaceShell } from '../../../shared/components/layout/DomainWorkspaceShell.jsx';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { INVENTORY_PRIMARY_NAV, INVENTORY_SECONDARY_NAV, INVENTORY_SECTION_META, inventorySectionForPath } from '../inventory.navigation.js';
function allowed(item,a){return !item.any?.length||a.hasAny(item.any);}
export function InventoryWorkspaceLayout(){const location=useLocation();const a=usePermissions();const section=inventorySectionForPath(location.pathname);const primary=useMemo(()=>INVENTORY_PRIMARY_NAV.filter(i=>allowed(i,a)),[a]);const secondary=useMemo(()=>(INVENTORY_SECONDARY_NAV[section]||[]).filter(i=>allowed(i,a)),[section,a]);return <DomainWorkspaceShell title="Inventory" badge="Perpetual inventory" subtitle="Stock, valuation, warehousing, replenishment and traceability with accounting controls built in." icon={Boxes} primary={primary} secondary={secondary} sectionLabel={INVENTORY_SECTION_META[section]?.label||'Inventory'} />;}
