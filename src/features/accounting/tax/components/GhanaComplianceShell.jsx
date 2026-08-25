import React from 'react';
import { useLocation } from 'react-router-dom';

import { PageHeader } from '../../../../shared/components/layout/PageHeader.jsx';
import { TAX_SECTION_META, taxSectionForPath } from '../tax.navigation.js';

// Compatibility wrapper for existing Ghana tax pages. Workspace navigation is
// owned by TaxWorkspaceLayout, so pages render only their local title/actions.
export function GhanaComplianceShell({ title, subtitle, actions, children }) {
  const location = useLocation();
  const section = taxSectionForPath(location.pathname);
  const Icon = TAX_SECTION_META[section]?.icon;
  return (
    <div className="space-y-5">
      <PageHeader title={title} subtitle={subtitle} icon={Icon} actions={actions} />
      {children}
    </div>
  );
}
