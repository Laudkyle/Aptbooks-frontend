import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  CollectionsHub,
  Disputes,
  PaymentPlans,
  Writeoffs
} from "../lazy-pages.jsx";

// Phase 5 — AR Ops
export const arOpsRoutes = [
  {
    path: ROUTES.arCollections,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.collectionsRead,
          PERMISSIONS.collectionsManage,
        ]}
      >
        <Lazy>
          <CollectionsHub />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.arDunning,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.collectionsRead,
          PERMISSIONS.collectionsManage,
        ]}
      >
        <Lazy>
          <CollectionsHub />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.arDisputes,
    element: (
      <RequirePermission
        any={[PERMISSIONS.disputesRead, PERMISSIONS.disputesManage]}
      >
        <Lazy>
          <Disputes />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.arWriteoffs,
    element: (
      <RequirePermission
        any={[PERMISSIONS.writeoffsRead, PERMISSIONS.writeoffsManage]}
      >
        <Lazy>
          <Writeoffs />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.arPaymentPlans,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.paymentPlansRead,
          PERMISSIONS.paymentPlansManage,
        ]}
      >
        <Lazy>
          <PaymentPlans />
        </Lazy>
      </RequirePermission>
    ),
  },
];
