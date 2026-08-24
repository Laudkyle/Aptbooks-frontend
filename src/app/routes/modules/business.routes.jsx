import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  Customers,
  PartnerCreate,
  PartnerDetail,
  PaymentConfig,
  Vendors
} from "../lazy-pages.jsx";

// Phase 5 — Business
export const businessRoutes = [
  {
    path: ROUTES.businessCustomers,
    element: (
      <RequirePermission
        any={[PERMISSIONS.partnersRead, PERMISSIONS.partnersManage]}
      >
        <Lazy>
          <Customers />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.businessVendors,
    element: (
      <RequirePermission
        any={[PERMISSIONS.partnersRead, PERMISSIONS.partnersManage]}
      >
        <Lazy>
          <Vendors />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.businessPartnerNew,
    element: (
      <RequirePermission any={[PERMISSIONS.partnersManage]}>
        <Lazy>
          <PartnerCreate />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.businessPartnerDetail(),
    element: (
      <RequirePermission
        any={[PERMISSIONS.partnersRead, PERMISSIONS.partnersManage]}
      >
        <Lazy>
          <PartnerDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.businessPaymentConfig,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.paymentConfigManage,
          PERMISSIONS.partnersRead,
        ]}
      >
        <Lazy>
          <PaymentConfig />
        </Lazy>
      </RequirePermission>
    ),
  },
];
