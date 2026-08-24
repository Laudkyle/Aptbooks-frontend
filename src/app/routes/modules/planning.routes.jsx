import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  Allocations,
  BudgetDetail,
  Budgets,
  Centers,
  Dashboards,
  ForecastDetail,
  Forecasts,
  InventoryBinNew,
  InventoryCategoryNew,
  InventoryItemNew,
  InventoryReservationNew,
  InventoryStockCountNew,
  InventoryTransactionNew,
  InventoryTransferNew,
  InventoryUnitNew,
  InventoryWarehouseNew,
  KPIs,
  ManagementReports,
  ProjectDetail,
  Projects,
  SavedReports
} from "../lazy-pages.jsx";

// Phase 7 — Reporting & Planning
export const planningRoutes = [
  {
    path: ROUTES.planningCenters("cost"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingCentersRead,
          PERMISSIONS.reportingCentersManage,
        ]}
      >
        <Lazy>
          <Centers />
        </Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.inventoryCategoriesNew,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryCategoriesManage]}>
        <Lazy>
          <InventoryCategoryNew />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryUnitsNew,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryUnitsManage]}>
        <Lazy>
          <InventoryUnitNew />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryItemsNew,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryItemsManage]}>
        <Lazy>
          <InventoryItemNew />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryWarehousesNew,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryWarehousesManage]}>
        <Lazy>
          <InventoryWarehouseNew />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryTransactionsNew,
    element: (
      <RequirePermission
        any={[PERMISSIONS.inventoryTransactionsManage]}
      >
        <Lazy>
          <InventoryTransactionNew />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryStockCountsNew,
    element: (
      <RequirePermission
        any={[PERMISSIONS.inventoryTransactionsManage]}
      >
        <Lazy>
          <InventoryStockCountNew />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryBinsNew,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryWarehousesManage]}>
        <Lazy><InventoryBinNew /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryReservationsNew,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryReservationsManage]}>
        <Lazy><InventoryReservationNew /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryTransfersNew,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryTransfersManage]}>
        <Lazy><InventoryTransferNew /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningCenters("profit"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingCentersRead,
          PERMISSIONS.reportingCentersManage,
        ]}
      >
        <Lazy>
          <Centers />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningCenters("investment"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingCentersRead,
          PERMISSIONS.reportingCentersManage,
        ]}
      >
        <Lazy>
          <Centers />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningProjects,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingProjectsRead,
          PERMISSIONS.reportingProjectsManage,
        ]}
      >
        <Lazy>
          <Projects />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningProjectDetail(":id"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingProjectsRead,
          PERMISSIONS.reportingProjectsManage,
        ]}
      >
        <Lazy>
          <ProjectDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningBudgets,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingBudgetsRead,
          PERMISSIONS.reportingBudgetsManage,
        ]}
      >
        <Lazy>
          <Budgets />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningBudgetDetail(":id"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingBudgetsRead,
          PERMISSIONS.reportingBudgetsManage,
        ]}
      >
        <Lazy>
          <BudgetDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningForecasts,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingForecastsRead,
          PERMISSIONS.reportingForecastsManage,
        ]}
      >
        <Lazy>
          <Forecasts />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningForecastDetail(":id"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingForecastsRead,
          PERMISSIONS.reportingForecastsManage,
        ]}
      >
        <Lazy>
          <ForecastDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningAllocations,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingAllocationsRead,
          PERMISSIONS.reportingAllocationsManage,
        ]}
      >
        <Lazy>
          <Allocations />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningKpis,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingKpisRead,
          PERMISSIONS.reportingKpisManage,
        ]}
      >
        <Lazy>
          <KPIs />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningDashboards,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingDashboardsRead,
          PERMISSIONS.reportingDashboardsManage,
        ]}
      >
        <Lazy>
          <Dashboards />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningSavedReports,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.reportingReportsRead,
          PERMISSIONS.reportingReportsManage,
        ]}
      >
        <Lazy>
          <SavedReports />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.planningManagement,
    element: (
      <RequirePermission any={[PERMISSIONS.reportingManagementRead]}>
        <Lazy>
          <ManagementReports />
        </Lazy>
      </RequirePermission>
    ),
  },
];
