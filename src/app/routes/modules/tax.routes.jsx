import { Navigate, useParams } from 'react-router-dom';

import { ROUTES } from '../../constants/routes.js';
import { PERMISSIONS } from '../../constants/permissions.js';
import { Lazy, RequirePermission, TaxWorkspaceLayout } from '../route-elements.jsx';
import {
  GhanaCapitalAllowances,
  GhanaCit,
  GhanaCitComputation,
  GhanaEvatDevices,
  GhanaEvatDocumentDetail,
  GhanaEvatDocuments,
  GhanaEvatLogs,
  GhanaEvatOverview,
  GhanaEvatQueue,
  GhanaEvatSettings,
  GhanaImportedServiceDetail,
  GhanaImportedServices,
  GhanaIndustryProfiles,
  GhanaPartnerTaxProfiles,
  GhanaTaxCatalogProfiles,
  GhanaVatApportionment,
  GhanaVatOverview,
  GhanaVatReconciliation,
  GhanaVatReturn,
  GhanaWithholdingCertificates,
  GhanaWithholdingEvents,
  GhanaWithholdingReconciliation,
  GhanaWithholdingRemittances,
  GhanaWithholdingReturnDetail,
  GhanaWithholdingReturns,
  TaxAdmin,
  TaxHub,
  TaxReports,
  WithholdingWorkspace,
} from '../lazy-pages.jsx';

function LegacyDetailRedirect({ build }) {
  const params = useParams();
  return <Navigate to={build(params)} replace />;
}

function guarded(element, any) {
  return (
    <RequirePermission any={any}>
      <Lazy>{element}</Lazy>
    </RequirePermission>
  );
}

// Tax is a nested workspace so its navigation/layout remains mounted while the
// user moves between VAT, withholding, CIT, E-VAT, reports and setup.
export const taxRoutes = [
  {
    path: ROUTES.accountingTax,
    element: (
      <RequirePermission any={[PERMISSIONS.taxRead, PERMISSIONS.taxGhanaReadinessRead]}>
        <TaxWorkspaceLayout />
      </RequirePermission>
    ),
    children: [
      { index: true, element: guarded(<TaxHub />, [PERMISSIONS.taxRead, PERMISSIONS.taxGhanaReadinessRead]) },
      { path: ROUTES.accountingTaxReports, element: guarded(<TaxReports />, [PERMISSIONS.taxRead, PERMISSIONS.reportingTaxRead]) },

      { path: ROUTES.accountingTaxVat, element: guarded(<GhanaVatOverview />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxVatReturn, element: guarded(<GhanaVatReturn />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxVatApportionment, element: guarded(<GhanaVatApportionment />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxImportedServices, element: guarded(<GhanaImportedServices />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxImportedServiceDetail(), element: guarded(<GhanaImportedServiceDetail />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxVatReconciliation, element: guarded(<GhanaVatReconciliation />, [PERMISSIONS.taxRead]) },

      { path: ROUTES.accountingTaxWithholding, element: guarded(<WithholdingWorkspace />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxWithholdingEvents, element: guarded(<GhanaWithholdingEvents />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxWithholdingCertificates, element: guarded(<GhanaWithholdingCertificates />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxWithholdingReturns, element: guarded(<GhanaWithholdingReturns />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxWithholdingReturnDetail(), element: guarded(<GhanaWithholdingReturnDetail />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxWithholdingRemittances, element: guarded(<GhanaWithholdingRemittances />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxWithholdingReconciliation, element: guarded(<GhanaWithholdingReconciliation />, [PERMISSIONS.taxRead]) },
      // The former generic withholding workflow is retained only as URL compatibility.
      // Canonical withholding uses the Ghana statutory event/certificate/remittance lifecycle.
      { path: ROUTES.accountingTaxWithholdingOpenItemDetail(), element: <Navigate to={ROUTES.accountingTaxWithholdingEvents} replace /> },
      { path: ROUTES.accountingTaxWithholdingRemittanceNew, element: <Navigate to={ROUTES.accountingTaxWithholdingRemittances} replace /> },
      { path: ROUTES.accountingTaxWithholdingRemittanceDetail(), element: <Navigate to={ROUTES.accountingTaxWithholdingRemittances} replace /> },
      { path: ROUTES.accountingTaxWithholdingCertificateNew, element: <Navigate to={ROUTES.accountingTaxWithholdingCertificates} replace /> },
      { path: ROUTES.accountingTaxWithholdingCertificateDetail(), element: <Navigate to={ROUTES.accountingTaxWithholdingCertificates} replace /> },

      { path: ROUTES.accountingTaxCorporate, element: guarded(<GhanaCit />, [PERMISSIONS.taxGhanaCitRead]) },
      { path: ROUTES.accountingTaxCorporateComputation(), element: guarded(<GhanaCitComputation />, [PERMISSIONS.taxGhanaCitRead]) },
      { path: ROUTES.accountingTaxCapitalAllowances, element: guarded(<GhanaCapitalAllowances />, [PERMISSIONS.taxGhanaCitRead]) },
      { path: ROUTES.accountingTaxIndustryProfile, element: guarded(<GhanaIndustryProfiles />, [PERMISSIONS.taxRead]) },

      { path: ROUTES.accountingTaxEvat, element: guarded(<GhanaEvatOverview />, [PERMISSIONS.fiscalizationRead]) },
      { path: ROUTES.accountingTaxEvatDocuments, element: guarded(<GhanaEvatDocuments />, [PERMISSIONS.fiscalizationRead]) },
      { path: ROUTES.accountingTaxEvatDocumentDetail(), element: guarded(<GhanaEvatDocumentDetail />, [PERMISSIONS.fiscalizationRead]) },
      { path: ROUTES.accountingTaxEvatQueue, element: guarded(<GhanaEvatQueue />, [PERMISSIONS.fiscalizationRead]) },
      { path: ROUTES.accountingTaxEvatDevices, element: guarded(<GhanaEvatDevices />, [PERMISSIONS.fiscalizationRead]) },
      { path: ROUTES.accountingTaxEvatLogs, element: guarded(<GhanaEvatLogs />, [PERMISSIONS.fiscalizationRead]) },
      { path: ROUTES.accountingTaxEvatSettings, element: guarded(<GhanaEvatSettings />, [PERMISSIONS.fiscalizationManage]) },

      { path: ROUTES.accountingTaxConfiguration, element: guarded(<TaxAdmin />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxCatalogProfiles, element: guarded(<GhanaTaxCatalogProfiles />, [PERMISSIONS.taxRead]) },
      { path: ROUTES.accountingTaxPartnerProfiles, element: guarded(<GhanaPartnerTaxProfiles />, [PERMISSIONS.taxRead]) },

      // Legacy tax URLs remain valid only as redirects. They are not navigation
      // destinations, which keeps the UI and route model free of duplicates.
      { path: '/accounting/tax/configuration', element: <Navigate to={ROUTES.accountingTaxConfiguration} replace /> },
      { path: '/accounting/tax/ghana', element: <Navigate to={ROUTES.accountingTax} replace /> },
      { path: '/accounting/tax/ghana/ledger', element: <Navigate to={ROUTES.accountingTaxReports} replace /> },
      { path: '/accounting/tax/ghana/catalog-profiles', element: <Navigate to={ROUTES.accountingTaxCatalogProfiles} replace /> },
      { path: '/accounting/tax/ghana/partner-profiles', element: <Navigate to={ROUTES.accountingTaxPartnerProfiles} replace /> },
      { path: '/accounting/tax/ghana/vat', element: <Navigate to={ROUTES.accountingTaxVat} replace /> },
      { path: '/accounting/tax/ghana/vat/return', element: <Navigate to={ROUTES.accountingTaxVatReturn} replace /> },
      { path: '/accounting/tax/ghana/vat/apportionment', element: <Navigate to={ROUTES.accountingTaxVatApportionment} replace /> },
      { path: '/accounting/tax/ghana/vat/imported-services', element: <Navigate to={ROUTES.accountingTaxImportedServices} replace /> },
      { path: '/accounting/tax/ghana/vat/imported-services/:id', element: <LegacyDetailRedirect build={({ id }) => ROUTES.accountingTaxImportedServiceDetail(id)} /> },
      { path: '/accounting/tax/ghana/vat/reconciliation', element: <Navigate to={ROUTES.accountingTaxVatReconciliation} replace /> },
      { path: '/accounting/tax/ghana/withholding', element: <Navigate to={ROUTES.accountingTaxWithholding} replace /> },
      { path: '/accounting/tax/ghana/withholding/events', element: <Navigate to={ROUTES.accountingTaxWithholdingEvents} replace /> },
      { path: '/accounting/tax/ghana/withholding/certificates', element: <Navigate to={ROUTES.accountingTaxWithholdingCertificates} replace /> },
      { path: '/accounting/tax/ghana/withholding/returns', element: <Navigate to={ROUTES.accountingTaxWithholdingReturns} replace /> },
      { path: '/accounting/tax/ghana/withholding/returns/:id', element: <LegacyDetailRedirect build={({ id }) => ROUTES.accountingTaxWithholdingReturnDetail(id)} /> },
      { path: '/accounting/tax/ghana/withholding/remittances', element: <Navigate to={ROUTES.accountingTaxWithholdingRemittances} replace /> },
      { path: '/accounting/tax/ghana/withholding/reconciliation', element: <Navigate to={ROUTES.accountingTaxWithholdingReconciliation} replace /> },
      { path: '/accounting/tax/ghana/evat', element: <Navigate to={ROUTES.accountingTaxEvat} replace /> },
      { path: '/accounting/tax/ghana/evat/documents', element: <Navigate to={ROUTES.accountingTaxEvatDocuments} replace /> },
      { path: '/accounting/tax/ghana/evat/documents/:id', element: <LegacyDetailRedirect build={({ id }) => ROUTES.accountingTaxEvatDocumentDetail(id)} /> },
      { path: '/accounting/tax/ghana/evat/queue', element: <Navigate to={ROUTES.accountingTaxEvatQueue} replace /> },
      { path: '/accounting/tax/ghana/evat/devices', element: <Navigate to={ROUTES.accountingTaxEvatDevices} replace /> },
      { path: '/accounting/tax/ghana/evat/logs', element: <Navigate to={ROUTES.accountingTaxEvatLogs} replace /> },
      { path: '/accounting/tax/ghana/evat/settings', element: <Navigate to={ROUTES.accountingTaxEvatSettings} replace /> },
      { path: '/accounting/tax/ghana/cit', element: <Navigate to={ROUTES.accountingTaxCorporate} replace /> },
      { path: '/accounting/tax/ghana/cit/computations/:id', element: <LegacyDetailRedirect build={({ id }) => ROUTES.accountingTaxCorporateComputation(id)} /> },
      { path: '/accounting/tax/ghana/capital-allowances', element: <Navigate to={ROUTES.accountingTaxCapitalAllowances} replace /> },
      { path: '/accounting/tax/ghana/industry-profile', element: <Navigate to={ROUTES.accountingTaxIndustryProfile} replace /> },
    ],
  },
];
