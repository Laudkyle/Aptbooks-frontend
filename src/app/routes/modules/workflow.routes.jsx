import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  ApprovalLevelsPage,
  DocumentCreatePage,
  DocumentDetailPage,
  DocumentTypesPage,
  DocumentsLibraryPage
} from "../lazy-pages.jsx";

// Phase 8 — Workflow Documents
export const workflowRoutes = [
  {
    path: ROUTES.documents,
    element: (
      <RequirePermission any={[PERMISSIONS.documentsRead]}>
        <Lazy>
          <DocumentsLibraryPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.documentCreate,
    element: (
      <RequirePermission any={[PERMISSIONS.documentsManage]}>
        <Lazy>
          <DocumentCreatePage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.documentDetail(),
    element: (
      <RequirePermission any={[PERMISSIONS.documentsRead]}>
        <Lazy>
          <DocumentDetailPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.documentTypes,
    element: (
      <RequirePermission any={[PERMISSIONS.documentsManage]}>
        <Lazy>
          <DocumentTypesPage />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.documentApprovalLevels,
    element: (
      <RequirePermission any={[PERMISSIONS.documentsManage]}>
        <Lazy>
          <ApprovalLevelsPage />
        </Lazy>
      </RequirePermission>
    ),
  },
];
