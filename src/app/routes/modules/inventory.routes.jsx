import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  InventoryBins,
  InventoryCategories,
  InventoryItems,
  InventoryReorder,
  InventoryReports,
  InventoryReservations,
  InventoryStockCountDetail,
  InventoryStockCounts,
  InventoryTraceability,
  InventoryTransactionDetail,
  InventoryTransactions,
  InventoryTransferDetail,
  InventoryTransfers,
  InventoryUnits,
  InventoryWarehouses
} from "../lazy-pages.jsx";

// Phase 6 — Inventory
export const inventoryRoutes = [
  {
    path: ROUTES.inventoryItems,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.inventoryItemsRead,
          PERMISSIONS.inventoryItemsManage,
        ]}
      >
        <Lazy>
          <InventoryItems />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryWarehouses,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.inventoryWarehousesRead,
          PERMISSIONS.inventoryWarehousesManage,
        ]}
      >
        <Lazy>
          <InventoryWarehouses />
        </Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.inventoryCategories,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.inventoryCategoriesRead,
          PERMISSIONS.inventoryCategoriesManage,
        ]}
      >
        <Lazy>
          <InventoryCategories />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryUnits,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.inventoryUnitsRead,
          PERMISSIONS.inventoryUnitsManage,
        ]}
      >
        <Lazy>
          <InventoryUnits />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryTransactions,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.inventoryTransactionsRead,
          PERMISSIONS.inventoryTransactionsManage,
          PERMISSIONS.inventoryTransactionsApprove,
          PERMISSIONS.inventoryTransactionsPost,
        ]}
      >
        <Lazy>
          <InventoryTransactions />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryTransactionDetail(":id"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.inventoryTransactionsRead,
          PERMISSIONS.inventoryTransactionsManage,
          PERMISSIONS.inventoryTransactionsApprove,
          PERMISSIONS.inventoryTransactionsPost,
        ]}
      >
        <Lazy>
          <InventoryTransactionDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryStockCounts,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.inventoryTransactionsRead,
          PERMISSIONS.inventoryTransactionsManage,
          PERMISSIONS.inventoryTransactionsApprove,
          PERMISSIONS.inventoryTransactionsPost,
        ]}
      >
        <Lazy>
          <InventoryStockCounts />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryStockCountDetail(":id"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.inventoryTransactionsRead,
          PERMISSIONS.inventoryTransactionsManage,
          PERMISSIONS.inventoryTransactionsApprove,
          PERMISSIONS.inventoryTransactionsPost,
        ]}
      >
        <Lazy>
          <InventoryStockCountDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryReports,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.inventoryTransactionsRead,
          PERMISSIONS.inventoryTransactionsManage,
        ]}
      >
        <Lazy>
          <InventoryReports />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryBins,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryWarehousesRead, PERMISSIONS.inventoryWarehousesManage]}>
        <Lazy><InventoryBins /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryReservations,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryReservationsRead, PERMISSIONS.inventoryReservationsManage]}>
        <Lazy><InventoryReservations /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryTransfers,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryTransfersRead, PERMISSIONS.inventoryTransfersManage, PERMISSIONS.inventoryTransfersApprove, PERMISSIONS.inventoryTransfersPost]}>
        <Lazy><InventoryTransfers /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryTransferDetail(":id"),
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryTransfersRead, PERMISSIONS.inventoryTransfersManage, PERMISSIONS.inventoryTransfersApprove, PERMISSIONS.inventoryTransfersPost]}>
        <Lazy><InventoryTransferDetail /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryTraceability,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryTraceabilityRead, PERMISSIONS.inventoryTraceabilityManage]}>
        <Lazy><InventoryTraceability /></Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.inventoryReorder,
    element: (
      <RequirePermission any={[PERMISSIONS.inventoryReorderRead, PERMISSIONS.inventoryReorderManage]}>
        <Lazy><InventoryReorder /></Lazy>
      </RequirePermission>
    ),
  },
];
