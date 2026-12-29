import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { operationalRoutes } from '../operationalSample.js';
import { accounts, byId, currentPeriodId, get, id, isoDay, items, post, practice, put, warehouses } from '../sampleData.js';
import { button, field, inRow, pageLink, row, sideLink, tab, textOf } from '../tutorialEngine.js';

const STOCK = '/modules/inventory';
const [main] = warehouses;
const branch = { id: id('warehouse-2'), code: 'KSI', name: 'Kumasi Store', status: 'active', is_active: true };
const [chair, desk] = items;
const openInventory = { do: 'click', find: sideLink(ROUTES.inventoryHome), caption: 'Open Inventory from the side menu.' };
const common = [get(`${STOCK}/overview`, () => ({})), get(`${STOCK}/warehouses`, () => [main, branch])];

export const setUpInventoryTutorial = {
  id: 'set-up-inventory',
  title: 'Set up inventory',
  summary: 'Add a category, a unit, a warehouse and a storage place inside it.',
  page: ROUTES.inventoryCategories,
  permissions: [
    PERMISSIONS.inventoryCategoriesRead, PERMISSIONS.inventoryCategoriesManage, PERMISSIONS.inventoryUnitsRead, PERMISSIONS.inventoryUnitsManage,
    PERMISSIONS.inventoryWarehousesRead, PERMISSIONS.inventoryWarehousesManage
  ],
  createPractice() {
    const lists = { categories: [], units: [], warehouses: [], bins: [] };
    const add = (name, extra = () => ({})) => (body) => {
      const saved = { ...body, ...extra(body), id: id(`new-${name}`), status: 'active' };
      lists[name] = [...lists[name], saved];
      return saved;
    };
    return practice([
      get(`${STOCK}/overview`, () => ({})),
      ...Object.keys(lists).map((name) => get(`${STOCK}/${name}`, () => lists[name])),
      post(`${STOCK}/categories`, add('categories')),
      post(`${STOCK}/units`, add('units')),
      post(`${STOCK}/warehouses`, add('warehouses')),
      post(`${STOCK}/bins`, add('bins', () => ({ warehouse_code: 'MAIN', warehouse_name: 'Main Warehouse' })))
    ]);
  },
  tryIt: { label: 'Add a real category', to: ROUTES.inventoryCategoriesNew },
  doneMessage: 'You have seen how to set up inventory. You can now add your items and bring stock in.',
  steps: [
    openInventory,
    { do: 'click', find: pageLink(ROUTES.inventoryCategories), caption: 'Choose Setup. It opens on your categories.' },
    { do: 'click', find: button('New category'), caption: 'Start a new category.' },
    { do: 'type', find: field('Code'), value: 'FURN', caption: 'Enter a short code.' },
    { do: 'type', find: field('Name'), value: 'Furniture', caption: 'Enter the name.' },
    { do: 'choose', find: field('Inventory account'), value: accounts.stock.id, caption: 'Choose the account that holds the value of this stock.' },
    { do: 'choose', find: field('COGS account'), value: accounts.costOfSales.id, caption: 'Choose the account for the cost of what you sell.' },
    { do: 'choose', find: field('Adjustment account'), value: accounts.supplies.id, caption: 'Choose the account for losses and count differences.' },
    { do: 'choose', find: field('Clearing account'), value: accounts.accrued.id, caption: 'Choose the account for goods you have received but not been billed for.' },
    { do: 'click', find: button('Create category'), caption: 'Save the category.' },
    { do: 'point', find: row('FURN'), caption: 'The category is saved.' },
    { do: 'click', find: pageLink(ROUTES.inventoryUnits), caption: 'Next, open Units.' },
    { do: 'click', find: button('New unit'), caption: 'Start a new unit.' },
    { do: 'type', find: field('Code'), value: 'EA', caption: 'Enter the code for how you count items.' },
    { do: 'type', find: field('Name'), value: 'Each', caption: 'Enter what the code stands for.' },
    { do: 'click', find: button('Create unit'), caption: 'Save the unit.' },
    { do: 'point', find: row('Each'), caption: 'The unit is saved.' },
    { do: 'click', find: pageLink(ROUTES.inventoryWarehouses), caption: 'Next, choose Warehousing.' },
    { do: 'click', find: button('New warehouse'), caption: 'Start a new warehouse.' },
    { do: 'type', find: field('Code'), value: 'MAIN', caption: 'Give the warehouse a short code.' },
    { do: 'type', find: field('Name'), value: 'Main Warehouse', caption: 'Give it a name.' },
    { do: 'click', find: button('Create warehouse'), caption: 'Save the warehouse.' },
    { do: 'point', find: row('Main Warehouse'), caption: 'The warehouse is saved.' },
    { do: 'click', find: pageLink(ROUTES.inventoryBins), caption: 'Open Bins to name the shelves inside a warehouse. This part is optional.' },
    { do: 'click', find: button('New Bin'), caption: 'Start a new bin.' },
    { do: 'choose', find: field('Warehouse'), value: id('new-warehouses'), caption: 'Choose the warehouse the shelf is in.' },
    { do: 'type', find: field('Code'), value: 'A1', caption: 'Enter the label on the shelf.' },
    { do: 'type', find: field('Name'), value: 'Aisle A, shelf 1', caption: 'Describe where it is.' },
    { do: 'click', find: button('Create'), caption: 'Save the bin.' },
    { do: 'point', find: row('A1'), caption: 'Your inventory is ready for items.' }
  ]
};

export const transferStockTutorial = {
  id: 'transfer-stock',
  title: 'Transfer stock between warehouses',
  summary: 'Ask for stock to be moved, get it approved and post the move.',
  page: ROUTES.inventoryTransfers,
  permissions: [PERMISSIONS.inventoryTransfersRead, PERMISSIONS.inventoryTransfersManage],
  createPractice() {
    const transferId = id('transfer-request');
    let header = null;
    let lines = [];
    const detail = () => ({ header, lines });
    const move = (status) => () => { header = { ...header, status }; return header; };
    return practice([
      ...common,
      get(`${STOCK}/transfers`, () => (header ? [header] : [])),
      get(`${STOCK}/transfers/${transferId}`, detail),
      post(`${STOCK}/transfers`, (body) => {
        header = {
          id: transferId, status: 'draft', request_date: body.requestDate, reference: body.reference, memo: body.memo, period_id: body.periodId,
          source_warehouse_id: main.id, source_warehouse_code: main.code, dest_warehouse_id: branch.id, dest_warehouse_code: branch.code
        };
        lines = body.lines.map((line, index) => ({ id: id(`transfer-line-${index}`), item_id: line.itemId, sku: byId(items, line.itemId)?.sku, name: byId(items, line.itemId)?.name, quantity: line.quantity, notes: line.notes }));
        return detail();
      }),
      post(`${STOCK}/transfers/${transferId}/submit`, move('submitted')),
      post(`${STOCK}/transfers/${transferId}/approve`, move('approved')),
      post(`${STOCK}/transfers/${transferId}/post`, () => ({ request: move('posted')(), inventoryTransactionId: id('transfer-movement') }))
    ]);
  },
  tryIt: { label: 'Make a real transfer', to: ROUTES.inventoryTransfersNew },
  doneMessage: 'You have seen how to move stock between warehouses. The total you own stays the same.',
  steps: [
    openInventory,
    { do: 'click', find: pageLink(ROUTES.inventoryWarehouses), caption: 'Choose Warehousing.' },
    { do: 'click', find: pageLink(ROUTES.inventoryTransfers), caption: 'Open Transfers.' },
    { do: 'click', find: button('New Transfer'), caption: 'Start a new transfer.' },
    { do: 'choose', find: field('Open Period'), value: currentPeriodId, caption: 'Choose the accounting period.' },
    { do: 'type', find: field('Request Date'), value: isoDay(), caption: 'Enter the date.' },
    { do: 'choose', find: field('Source Warehouse'), value: main.id, caption: 'Choose where the stock is now.' },
    { do: 'choose', find: field('Destination Warehouse'), value: branch.id, caption: 'Choose where it is going.' },
    { do: 'type', find: field('Reference'), value: 'TRF-012', caption: 'Enter your own number for the move.' },
    { do: 'choose', find: field('Item'), value: chair.id, caption: 'Choose the item.' },
    { do: 'type', find: field('Quantity'), value: 4, caption: 'Enter how many to move.' },
    { do: 'click', find: button('Create'), caption: 'Click Create to save a draft.' },
    { do: 'click', find: button('Submit'), caption: 'Check it, then submit it for approval.' },
    { do: 'click', find: button('Approve'), needs: PERMISSIONS.inventoryTransfersApprove, caption: 'The approver opens it and clicks Approve.' },
    { do: 'click', find: button('Post'), needs: PERMISSIONS.inventoryTransfersPost, caption: 'Once the goods have moved, click Post.' },
    { do: 'point', find: textOf('Posted'), caption: 'Both warehouses now show the right quantity.' }
  ]
};

export const countStockTutorial = {
  id: 'count-stock',
  title: 'Count your stock',
  summary: 'Record what is really on the shelf and correct the quantity in the system.',
  page: ROUTES.inventoryStockCounts,
  permissions: [PERMISSIONS.inventoryTransactionsRead, PERMISSIONS.inventoryTransactionsManage],
  createPractice() {
    const countId = id('stock-count');
    let count = null;
    const move = (status) => { count = { ...count, status }; return count; };
    return practice([
      ...common,
      get(`${STOCK}/stock-counts`, () => (count ? [count] : [])),
      get(`${STOCK}/stock-counts/${countId}`, () => count),
      post(`${STOCK}/stock-counts`, (body) => {
        count = { id: countId, warehouse_id: main.id, warehouse_code: main.code, warehouse_name: main.name, count_date: body.countDate, status: 'draft', reference: body.reference, memo: body.memo, lines: [] };
        return count;
      }),
      ...[post, put].map((method) => method(`${STOCK}/stock-counts/${countId}/lines`, (body) => {
        count = { ...count, lines: body.lines.map((line, index) => ({ id: id(`count-line-${index}`), item_id: line.itemId, sku: byId(items, line.itemId)?.sku, name: byId(items, line.itemId)?.name, counted_qty: line.countedQty, unit_cost: line.unitCost })) };
        return count;
      })),
      post(`${STOCK}/stock-counts/${countId}/submit`, () => ({ stockCount: move('submitted'), workflowDocument: null })),
      post(`${STOCK}/stock-counts/${countId}/approve`, () => ({ stockCount: move('approved'), workflowDocument: null })),
      post(`${STOCK}/stock-counts/${countId}/post`, () => move('posted'))
    ]);
  },
  tryIt: { label: 'Start a real count', to: ROUTES.inventoryStockCountsNew },
  doneMessage: 'You have seen how to count stock. Any difference is posted to the adjustment account of the item’s category.',
  steps: [
    openInventory,
    { do: 'click', find: pageLink(ROUTES.inventoryStockCounts), caption: 'Choose Stock control. It opens on your stock counts.' },
    { do: 'click', find: button('New'), caption: 'Start a new count.' },
    { do: 'choose', find: field('Warehouse'), value: main.id, caption: 'Choose the warehouse you are counting.' },
    { do: 'type', find: field('Count date'), value: isoDay(), caption: 'Enter the date of the count.' },
    { do: 'click', find: button('Create stock count'), caption: 'Create the count.' },
    { do: 'click', find: button('Record lines'), caption: 'Click Record lines to enter what you found.' },
    { do: 'choose', find: field('Item'), value: chair.id, caption: 'Choose the item you counted.' },
    { do: 'type', find: field('Counted qty'), value: 18, caption: 'Enter the number on the shelf, even if the system says something else.' },
    { do: 'click', find: button('Save lines'), caption: 'Save what you counted.' },
    { do: 'click', find: button('Submit'), caption: 'Submit the count for approval.' },
    { do: 'click', find: button('Approve'), needs: PERMISSIONS.inventoryTransactionsApprove, caption: 'The approver checks the numbers and approves.' },
    { do: 'click', find: button('Post'), needs: PERMISSIONS.inventoryTransactionsPost, caption: 'Click Post to correct the stock.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the accounting period for the difference.' },
    { do: 'type', find: field('Transaction date'), value: isoDay(), caption: 'Enter the date to post it on.' },
    { do: 'click', find: button('Post adjustments'), caption: 'Post the adjustments.' },
    { do: 'point', find: textOf('Posted'), caption: 'The system now matches the shelf.' }
  ]
};

export const reserveStockTutorial = {
  id: 'reserve-stock',
  title: 'Reserve stock',
  summary: 'Keep items aside for a customer so nobody else uses them.',
  page: ROUTES.inventoryReservations,
  permissions: [PERMISSIONS.inventoryReservationsRead, PERMISSIONS.inventoryReservationsManage],
  createPractice() {
    const reservationId = id('reservation');
    let reservation = null;
    return practice([
      ...common,
      get(`${STOCK}/reservations`, () => (reservation ? [reservation] : [])),
      get(`${STOCK}/reservations/availability`, () => ({ qtyOnHand: 18, qtyReserved: 0, qtyAvailable: 18 })),
      post(`${STOCK}/reservations`, (body) => {
        reservation = { id: reservationId, warehouse_code: main.code, sku: chair.sku, item_name: chair.name, qty_reserved: body.quantity, status: 'active', reference: body.reference };
        return { reservation, availabilityAfter: { qtyOnHand: 18, qtyReserved: 6, qtyAvailable: 12 } };
      }),
      post(`${STOCK}/reservations/${reservationId}/fulfill`, () => { reservation = { ...reservation, status: 'fulfilled' }; return reservation; })
    ]);
  },
  tryIt: { label: 'Make a real reservation', to: ROUTES.inventoryReservationsNew },
  doneMessage: 'You have seen how to reserve stock. If the customer changes their mind, use Release stock on the same row.',
  steps: [
    openInventory,
    { do: 'click', find: pageLink(ROUTES.inventoryStockCounts), caption: 'Choose Stock control.' },
    { do: 'click', find: pageLink(ROUTES.inventoryReservations), caption: 'Open Reservations.' },
    { do: 'click', find: button('New Reservation'), caption: 'Start a new reservation.' },
    { do: 'choose', find: field('Warehouse'), value: main.id, caption: 'Choose the warehouse that has the stock.' },
    { do: 'choose', find: field('Item'), value: chair.id, caption: 'Choose the item to keep aside.' },
    { do: 'type', find: field('Quantity'), value: 6, caption: 'Enter how many. The page shows what is still available.' },
    { do: 'type', find: field('Reference'), value: 'ORDER-88', caption: 'Write who or what it is for.' },
    { do: 'click', find: button('Create'), caption: 'Click Create.' },
    { do: 'point', find: row('ORDER-88'), caption: 'These chairs can no longer be promised to anyone else.' },
    { do: 'click', find: inRow('ORDER-88', button('Mark as used')), caption: 'When the goods leave, click Mark as used.' }
  ]
};

export const reorderStockTutorial = {
  id: 'reorder-stock',
  title: 'Reorder low stock',
  summary: 'Set reorder levels and turn the suggestions into a purchase requisition.',
  page: ROUTES.inventoryReorder,
  permissions: [PERMISSIONS.inventoryReorderRead, PERMISSIONS.inventoryReorderManage],
  createPractice() {
    let setting = null;
    return practice([
      ...common,
      ...operationalRoutes('purchaseRequisitions', {
        key: 'requisition', number: 'PR-0001',
        existing: { date: isoDay(), memo: 'Reorder of low stock', lines: [{ description: 'DSK-01 Office Desk', quantity: 10, unitPrice: 0 }] }
      }),
      get(`${STOCK}/reorder/settings`, () => (setting ? [setting] : [])),
      get(`${STOCK}/reorder/suggestions`, () => (setting ? [{ ...setting, qty_on_hand: 2, qty_available: 2, recommended_qty: 10 }] : [])),
      ...[post, put].map((method) => method(`${STOCK}/reorder/settings`, (body) => {
        setting = {
          id: id('reorder-setting'), warehouse_id: main.id, warehouse_code: main.code, item_id: desk.id, sku: desk.sku, item_name: desk.name,
          reorder_point: body.reorderPoint, reorder_quantity: body.reorderQuantity, safety_stock: body.safetyStock, lead_time_days: body.leadTimeDays
        };
        return setting;
      })),
      post(`${STOCK}/reorder/purchase-requisition`, () => ({ id: id('requisition') }))
    ]);
  },
  tryIt: { label: 'Check your real stock levels', to: ROUTES.inventoryReorder },
  doneMessage: 'You have seen how to reorder. Once the requisition is approved, turn it into a purchase order.',
  steps: [
    openInventory,
    { do: 'click', find: pageLink(ROUTES.inventoryStockCounts), caption: 'Choose Stock control.' },
    { do: 'click', find: pageLink(ROUTES.inventoryReorder), caption: 'Open Reorder.' },
    { do: 'choose', find: field('Warehouse'), value: main.id, caption: 'Choose the warehouse.' },
    { do: 'choose', find: field('Item'), value: desk.id, caption: 'Choose the item.' },
    { do: 'type', find: field('Reorder point'), value: 5, caption: 'Enter the level at which you want to order more.' },
    { do: 'type', find: field('Reorder quantity'), value: 10, caption: 'Enter how many to order each time.' },
    { do: 'type', find: field('Lead time (days)'), value: 7, caption: 'Enter how long the vendor takes to deliver.' },
    { do: 'click', find: button('Save setting'), caption: 'Save the setting.' },
    { do: 'point', find: row('Office Desk'), caption: 'Only two desks are left, so the app suggests ordering ten.' },
    { do: 'click', find: button('Create purchase requisition'), caption: 'Turn all the suggestions into one purchase requisition.' },
    { do: 'point', find: textOf('PR-0001'), caption: 'The requisition is ready to check and send for approval.' }
  ]
};

export const trackBatchesTutorial = {
  id: 'track-batches',
  title: 'Track batches and serial numbers',
  summary: 'Record batch numbers, expiry dates and serial numbers for goods you received.',
  page: ROUTES.inventoryTraceability,
  permissions: [PERMISSIONS.inventoryTraceabilityRead, PERMISSIONS.inventoryTraceabilityManage, PERMISSIONS.inventoryTransactionsRead],
  createPractice() {
    const receipt = { id: id('receipt'), txn_type: 'receipt', status2: 'posted', txn_date: isoDay(-2), reference: 'DEL-044', warehouse_code: main.code };
    const receiptLines = [
      { id: id('receipt-line-1'), item_id: chair.id, sku: chair.sku, name: chair.name, quantity: 10, direction: 'increase' },
      { id: id('receipt-line-2'), item_id: desk.id, sku: desk.sku, name: desk.name, quantity: 2, direction: 'increase' }
    ];
    let batches = [];
    let serials = [];
    return practice([
      ...common,
      get(`${STOCK}/transactions`, () => [receipt]),
      get(`${STOCK}/transactions/${receipt.id}`, () => ({ txn: receipt, lines: receiptLines })),
      get(`${STOCK}/traceability/batches`, () => batches),
      get(`${STOCK}/traceability/serials`, () => serials),
      post(`${STOCK}/traceability/batches/receive`, (body) => {
        batches = body.batches.map((batch, index) => ({ id: id(`batch-${index}`), warehouse_code: main.code, sku: chair.sku, item_name: chair.name, batch_no: batch.batchNo, qty_on_hand: batch.quantity, expiry_date: batch.expiryDate }));
        return batches;
      }),
      post(`${STOCK}/traceability/serials/receive`, (body) => {
        serials = body.serialNumbers.map((serial, index) => ({ id: id(`serial-${index}`), warehouse_code: main.code, sku: desk.sku, item_name: desk.name, serial_no: serial, status: 'available' }));
        return serials;
      })
    ]);
  },
  tryIt: { label: 'Record real batches', to: ROUTES.inventoryTraceability },
  doneMessage: 'You have seen how to track batches and serial numbers. Use them to find goods that are about to expire or have to be recalled.',
  steps: [
    openInventory,
    { do: 'click', find: pageLink(ROUTES.inventoryTraceability), caption: 'Choose Traceability.' },
    { do: 'choose', find: field('Stock receipt'), value: id('receipt'), caption: 'Choose the delivery the goods came in on.' },
    { do: 'choose', find: field('Item received'), value: id('receipt-line-1'), caption: 'Choose the item.' },
    { do: 'type', find: field('Batch number'), value: 'B-2207', caption: 'Enter the batch number on the packaging.' },
    { do: 'type', find: field('Batch quantity'), value: 10, caption: 'Enter how many belong to this batch.' },
    { do: 'type', find: field('Expiry date'), value: isoDay(365), caption: 'Enter the expiry date, if there is one.' },
    { do: 'click', find: button('Save batches'), caption: 'Save the batch.' },
    { do: 'point', find: row('B-2207'), caption: 'The batch is listed with what is left of it.' },
    { do: 'click', find: tab('Serials'), caption: 'For items with their own serial numbers, open Serials.' },
    { do: 'choose', find: field('Stock receipt'), value: id('receipt'), caption: 'Choose the delivery again.' },
    { do: 'choose', find: field('Item received'), value: id('receipt-line-2'), caption: 'Choose the item with serial numbers.' },
    { do: 'type', find: field('Serial numbers (one per line)'), value: 'SN-1001\nSN-1002', caption: 'Enter each serial number on its own line.' },
    { do: 'click', find: button('Save serial numbers'), caption: 'Save the serial numbers.' },
    { do: 'point', find: row('SN-1001'), caption: 'You can now trace each desk by its number.' }
  ]
};
