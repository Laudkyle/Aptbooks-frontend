import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  ComplianceOverview,
  IAS12TaxPage,
  IFRS15ContractDetailPage,
  IFRS15ContractsPage,
  IFRS16LeaseDetailPage,
  IFRS16LeasesPage,
  IFRS9EclPage
} from "../lazy-pages.jsx";

// Phase 8 — Compliance
export const complianceRoutes = [
  {
    path: ROUTES.compliance,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.complianceIfrs16Read,
          PERMISSIONS.complianceIfrs15Read,
          PERMISSIONS.complianceIfrs9Read,
          PERMISSIONS.complianceIas12Read,
        ]}
      >
        <Lazy>
          <ComplianceOverview />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.complianceIFRS16,
    element: (
      <RequirePermission any={[PERMISSIONS.complianceIfrs16Read]}>
        <Lazy>
          <IFRS16LeasesPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.complianceIFRS16LeaseDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.complianceIfrs16Read]}>
        <Lazy>
          <IFRS16LeaseDetailPage />
        </Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.complianceIFRS15,
    element: (
      <RequirePermission any={[PERMISSIONS.complianceIfrs15Read]}>
        <Lazy>
          <IFRS15ContractsPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.complianceIFRS15ContractDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.complianceIfrs15Read]}>
        <Lazy>
          <IFRS15ContractDetailPage />
        </Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.complianceIFRS9,
    element: (
      <RequirePermission any={[PERMISSIONS.complianceIfrs9Read]}>
        <Lazy>
          <IFRS9EclPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.complianceIAS12,
    element: (
      <RequirePermission any={[PERMISSIONS.complianceIas12Read]}>
        <Lazy>
          <IAS12TaxPage />
        </Lazy>
      </RequirePermission>
    ),
  },
];
