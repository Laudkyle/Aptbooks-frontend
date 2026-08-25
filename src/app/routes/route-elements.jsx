import React, { Suspense } from "react";
import { PermissionGate } from "./route-guards.jsx";
import Forbidden from "../../pages/Forbidden.jsx";
import { Loader } from "./lazy-pages.jsx";
import { TaxWorkspaceLayout } from "../../features/accounting/tax/components/TaxWorkspaceLayout.jsx";
import { AssetsWorkspaceLayout } from "../../features/assets/components/AssetsWorkspaceLayout.jsx";
import { InventoryWorkspaceLayout } from "../../features/inventory/components/InventoryWorkspaceLayout.jsx";

export function Lazy({ children }) {
  return <Suspense fallback={<Loader />}>{children}</Suspense>;
}

export function RequirePermission({ any, all, children }) {
  return (
    <PermissionGate any={any} all={all} fallback={<Forbidden />}>
      {children}
    </PermissionGate>
  );
}

export { TaxWorkspaceLayout, AssetsWorkspaceLayout, InventoryWorkspaceLayout };
