import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission, InventoryWorkspaceLayout } from "../route-elements.jsx";
import { InventoryOverview, InventoryBinNew, InventoryBins, InventoryCategories, InventoryCategoryNew, InventoryItemNew, InventoryItems, InventoryReorder, InventoryReports, InventoryReservationNew, InventoryReservations, InventoryStockCountDetail, InventoryStockCountNew, InventoryStockCounts, InventoryTraceability, InventoryTransactionDetail, InventoryTransactionNew, InventoryTransactions, InventoryTransferDetail, InventoryTransferNew, InventoryTransfers, InventoryUnitNew, InventoryUnits, InventoryWarehouseNew, InventoryWarehouses } from "../lazy-pages.jsx";
function guarded(element,any){return <RequirePermission any={any}><Lazy>{element}</Lazy></RequirePermission>}
const txAny=[PERMISSIONS.inventoryTransactionsRead,PERMISSIONS.inventoryTransactionsManage,PERMISSIONS.inventoryTransactionsApprove,PERMISSIONS.inventoryTransactionsPost];
export const inventoryRoutes=[{
 path:ROUTES.inventoryHome,
 element:<RequirePermission any={[PERMISSIONS.inventoryItemsRead,PERMISSIONS.inventoryItemsManage,PERMISSIONS.inventoryWarehousesRead,PERMISSIONS.inventoryTransactionsRead,PERMISSIONS.inventoryReservationsRead,PERMISSIONS.inventoryTransfersRead,PERMISSIONS.inventoryTraceabilityRead,PERMISSIONS.inventoryReorderRead]}><InventoryWorkspaceLayout/></RequirePermission>,
 children:[
  {index:true,element:guarded(<InventoryOverview/>,[PERMISSIONS.inventoryItemsRead,PERMISSIONS.inventoryTransactionsRead])},
  {path:ROUTES.inventoryItems,element:guarded(<InventoryItems/>,[PERMISSIONS.inventoryItemsRead,PERMISSIONS.inventoryItemsManage])},
  {path:ROUTES.inventoryItemsNew,element:guarded(<InventoryItemNew/>,[PERMISSIONS.inventoryItemsManage])},
  {path:ROUTES.inventoryItemEdit(),element:guarded(<InventoryItemNew/>,[PERMISSIONS.inventoryItemsManage])},
  {path:ROUTES.inventoryWarehouses,element:guarded(<InventoryWarehouses/>,[PERMISSIONS.inventoryWarehousesRead,PERMISSIONS.inventoryWarehousesManage])},
  {path:ROUTES.inventoryWarehousesNew,element:guarded(<InventoryWarehouseNew/>,[PERMISSIONS.inventoryWarehousesManage])},
  {path:ROUTES.inventoryCategories,element:guarded(<InventoryCategories/>,[PERMISSIONS.inventoryCategoriesRead,PERMISSIONS.inventoryCategoriesManage])},
  {path:ROUTES.inventoryCategoriesNew,element:guarded(<InventoryCategoryNew/>,[PERMISSIONS.inventoryCategoriesManage])},
  {path:ROUTES.inventoryUnits,element:guarded(<InventoryUnits/>,[PERMISSIONS.inventoryUnitsRead,PERMISSIONS.inventoryUnitsManage])},
  {path:ROUTES.inventoryUnitsNew,element:guarded(<InventoryUnitNew/>,[PERMISSIONS.inventoryUnitsManage])},
  {path:ROUTES.inventoryTransactions,element:guarded(<InventoryTransactions/>,txAny)},
  {path:ROUTES.inventoryTransactionsNew,element:guarded(<InventoryTransactionNew/>,[PERMISSIONS.inventoryTransactionsManage])},
  {path:ROUTES.inventoryTransactionDetail(":id"),element:guarded(<InventoryTransactionDetail/>,txAny)},
  {path:ROUTES.inventoryStockCounts,element:guarded(<InventoryStockCounts/>,txAny)},
  {path:ROUTES.inventoryStockCountsNew,element:guarded(<InventoryStockCountNew/>,[PERMISSIONS.inventoryTransactionsManage])},
  {path:ROUTES.inventoryStockCountDetail(":id"),element:guarded(<InventoryStockCountDetail/>,txAny)},
  {path:ROUTES.inventoryReports,element:guarded(<InventoryReports/>,[PERMISSIONS.inventoryTransactionsRead,PERMISSIONS.inventoryTransactionsManage])},
  {path:ROUTES.inventoryBins,element:guarded(<InventoryBins/>,[PERMISSIONS.inventoryWarehousesRead,PERMISSIONS.inventoryWarehousesManage])},
  {path:ROUTES.inventoryBinsNew,element:guarded(<InventoryBinNew/>,[PERMISSIONS.inventoryWarehousesManage])},
  {path:ROUTES.inventoryReservations,element:guarded(<InventoryReservations/>,[PERMISSIONS.inventoryReservationsRead,PERMISSIONS.inventoryReservationsManage])},
  {path:ROUTES.inventoryReservationsNew,element:guarded(<InventoryReservationNew/>,[PERMISSIONS.inventoryReservationsManage])},
  {path:ROUTES.inventoryTransfers,element:guarded(<InventoryTransfers/>,[PERMISSIONS.inventoryTransfersRead,PERMISSIONS.inventoryTransfersManage,PERMISSIONS.inventoryTransfersApprove,PERMISSIONS.inventoryTransfersPost])},
  {path:ROUTES.inventoryTransfersNew,element:guarded(<InventoryTransferNew/>,[PERMISSIONS.inventoryTransfersManage])},
  {path:ROUTES.inventoryTransferDetail(":id"),element:guarded(<InventoryTransferDetail/>,[PERMISSIONS.inventoryTransfersRead,PERMISSIONS.inventoryTransfersManage,PERMISSIONS.inventoryTransfersApprove,PERMISSIONS.inventoryTransfersPost])},
  {path:ROUTES.inventoryTraceability,element:guarded(<InventoryTraceability/>,[PERMISSIONS.inventoryTraceabilityRead,PERMISSIONS.inventoryTraceabilityManage])},
  {path:ROUTES.inventoryReorder,element:guarded(<InventoryReorder/>,[PERMISSIONS.inventoryReorderRead,PERMISSIONS.inventoryReorderManage])},
 ]
}];
