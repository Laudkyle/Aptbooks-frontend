import { formatDate } from '../../../../../../shared/utils/formatDate.js';
import React, { useMemo } from 'react';
import { useApi } from '../../../../../../shared/hooks/useApi.js';
import { makeGhanaAdvancedApi } from '../../../api/ghanaAdvanced.api.js';
import { GhanaComplianceShell } from '../../../components/GhanaComplianceShell.jsx';
import { GhanaEvatNav } from '../../../components/GhanaEvatNav.jsx';
import { formatMoney } from '../../../../../../shared/utils/formatMoney.js';

export function useGhanaAdvancedApi() { const { http } = useApi(); return useMemo(() => makeGhanaAdvancedApi(http), [http]); }
export const money = (value) => formatMoney(value || 0);
export function dateText(value) { return value ? formatDate(String(value).slice(0, 10)) : '—'; }
export function titleCase(value) { return String(value??'—').replaceAll('_',' ').replace(/\b\w/g,(c)=>c.toUpperCase()); }
export function EvatShell({ title, subtitle, actions, children }) { return <GhanaComplianceShell title={title} subtitle={subtitle} actions={actions}><GhanaEvatNav />{children}</GhanaComplianceShell>; }
