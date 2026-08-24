import React, { Suspense } from "react";
import { PermissionGate } from "./route-guards.jsx";
import Forbidden from "../../pages/Forbidden.jsx";
import { Loader } from "./lazy-pages.jsx";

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
