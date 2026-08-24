import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  PrintAssignmentsPage,
  PrintPreviewPage,
  TemplatesPage
} from "../lazy-pages.jsx";

// Phase 10 — Printing
export const printingRoutes = [
  {
    path: ROUTES.printingTemplates,
    element: (
      <RequirePermission any={[PERMISSIONS.printingTemplatesRead, PERMISSIONS.printingTemplatesManage]}>
        <Lazy>
          <TemplatesPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.printingAssignments,
    element: (
      <RequirePermission any={[PERMISSIONS.printingAssignmentsManage, PERMISSIONS.printingTemplatesManage]}>
        <Lazy>
          <PrintAssignmentsPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.printingPreview(),
    element: (
      <RequirePermission any={[PERMISSIONS.printingRender, PERMISSIONS.printingTemplatesRead, PERMISSIONS.printingTemplatesManage]}>
        <Lazy>
          <PrintPreviewPage />
        </Lazy>
      </RequirePermission>
    ),
  },
];
