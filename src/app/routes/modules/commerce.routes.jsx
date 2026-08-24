import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  CommerceOrders,
  CommercePromotions,
  CommerceReports,
  CommerceReturns,
  POSRegister,
  POSSetup
} from "../lazy-pages.jsx";

// Phase 12 — Commerce / POS
export const commerceRoutes = [
  {
    path: ROUTES.commercePos,
    element: (
      <RequirePermission any={[PERMISSIONS.commercePosRead, PERMISSIONS.commercePosSell, PERMISSIONS.commercePosPost]}>
        <Lazy><POSRegister /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.commerceSetup,
    element: (
      <RequirePermission any={[PERMISSIONS.commerceSetupRead, PERMISSIONS.commerceSetupManage]}>
        <Lazy><POSSetup /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.commerceOrders,
    element: (
      <RequirePermission any={[PERMISSIONS.commerceOrdersRead, PERMISSIONS.commerceOrdersManage]}>
        <Lazy><CommerceOrders /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.commerceReturns,
    element: (
      <RequirePermission any={[PERMISSIONS.commerceReturnsRead, PERMISSIONS.commerceReturnsManage]}>
        <Lazy><CommerceReturns /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.commercePromotions,
    element: (
      <RequirePermission any={[PERMISSIONS.commercePromotionsRead, PERMISSIONS.commercePromotionsManage]}>
        <Lazy><CommercePromotions /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.commerceReports,
    element: (
      <RequirePermission any={[PERMISSIONS.commerceReportsRead]}>
        <Lazy><CommerceReports /></Lazy>
      </RequirePermission>
    ),
  },
];
