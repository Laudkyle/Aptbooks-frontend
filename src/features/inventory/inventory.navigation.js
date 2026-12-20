import { ArrowLeftRight, BarChart3, BookmarkCheck, Boxes, ClipboardCheck, ClipboardList, FolderTree, Grid3x3, LayoutDashboard, Package, RefreshCcw, Ruler, ScanLine, Settings2, Truck, Warehouse } from 'lucide-react';
import { ROUTES } from '../../app/constants/routes.js';
import { PERMISSIONS } from '../../app/constants/permissions.js';
export const INVENTORY_PRIMARY_NAV = [
  {key:'overview',label:'Overview',description:'Stock health, value and exceptions',to:ROUTES.inventoryHome,icon:LayoutDashboard,end:true,any:[PERMISSIONS.inventoryItemsRead,PERMISSIONS.inventoryTransactionsRead]},
  {key:'items',label:'Items',description:'SKUs, categories and units',to:ROUTES.inventoryItems,icon:Package,any:[PERMISSIONS.inventoryItemsRead,PERMISSIONS.inventoryItemsManage]},
  {key:'stock',label:'Stock operations',description:'Receipts, issues and adjustments',to:ROUTES.inventoryTransactions,icon:ArrowLeftRight,any:[PERMISSIONS.inventoryTransactionsRead,PERMISSIONS.inventoryTransactionsManage,PERMISSIONS.inventoryTransactionsApprove,PERMISSIONS.inventoryTransactionsPost]},
  {key:'warehousing',label:'Warehousing',description:'Warehouses, bins and transfers',to:ROUTES.inventoryWarehouses,icon:Warehouse,any:[PERMISSIONS.inventoryWarehousesRead,PERMISSIONS.inventoryTransfersRead]},
  {key:'controls',label:'Stock control',description:'Counts, reservations and reorder',to:ROUTES.inventoryStockCounts,icon:ClipboardCheck,any:[PERMISSIONS.inventoryTransactionsRead,PERMISSIONS.inventoryReservationsRead,PERMISSIONS.inventoryReorderRead]},
  {key:'traceability',label:'Traceability',description:'Batch and serial lineage',to:ROUTES.inventoryTraceability,icon:ScanLine,any:[PERMISSIONS.inventoryTraceabilityRead,PERMISSIONS.inventoryTraceabilityManage]},
  {key:'reports',label:'Reports',description:'Valuation and movement analysis',to:ROUTES.inventoryReports,icon:BarChart3,any:[PERMISSIONS.inventoryTransactionsRead]},
  {key:'setup',label:'Setup',description:'Categories, units and inventory master data',to:ROUTES.inventoryCategories,icon:Settings2,any:[PERMISSIONS.inventoryCategoriesRead,PERMISSIONS.inventoryUnitsRead]},
];
export const INVENTORY_SECONDARY_NAV={
  items:[{label:'Items',to:ROUTES.inventoryItems,end:true,icon:Package}],
  stock:[{label:'Transactions',to:ROUTES.inventoryTransactions,end:true,icon:ArrowLeftRight}],
  warehousing:[{label:'Warehouses',to:ROUTES.inventoryWarehouses,end:true,icon:Warehouse},{label:'Bins',to:ROUTES.inventoryBins,icon:Grid3x3},{label:'Transfers',to:ROUTES.inventoryTransfers,icon:Truck}],
  controls:[{label:'Stock counts',to:ROUTES.inventoryStockCounts,end:true,icon:ClipboardList},{label:'Reservations',to:ROUTES.inventoryReservations,icon:BookmarkCheck},{label:'Reorder',to:ROUTES.inventoryReorder,icon:RefreshCcw}],
  setup:[{label:'Categories',to:ROUTES.inventoryCategories,end:true,icon:FolderTree},{label:'Units',to:ROUTES.inventoryUnits,icon:Ruler}],
};
export const INVENTORY_SECTION_META={overview:{label:'Inventory overview',icon:Boxes},items:{label:'Items',icon:Package},stock:{label:'Stock operations',icon:ArrowLeftRight},warehousing:{label:'Warehousing',icon:Warehouse},controls:{label:'Stock control',icon:ClipboardCheck},traceability:{label:'Traceability',icon:ScanLine},reports:{label:'Reports',icon:BarChart3},setup:{label:'Setup',icon:Settings2}};
export function inventorySectionForPath(path=''){
 if(path.startsWith('/inventory/transactions')) return 'stock';
 if(path.startsWith('/inventory/warehouses')||path.startsWith('/inventory/bins')||path.startsWith('/inventory/transfers')) return 'warehousing';
 if(path.startsWith('/inventory/stock-counts')||path.startsWith('/inventory/reservations')||path.startsWith('/inventory/reorder')) return 'controls';
 if(path.startsWith('/inventory/traceability')) return 'traceability';
 if(path.startsWith('/inventory/reports')) return 'reports';
 if(path.startsWith('/inventory/categories')||path.startsWith('/inventory/units')) return 'setup';
 if(path.startsWith('/inventory/items')) return 'items';
 return 'overview';
}
