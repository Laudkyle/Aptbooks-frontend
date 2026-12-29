import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { byId, currentPeriodId, customers, get, id, isoDay, items, methods, now, post, practice, warehouses } from '../sampleData.js';
import { button, buttonWith, field, inRow, pageLink, row, sideLink, textOf, within } from '../tutorialEngine.js';

const STOCK = '/modules/inventory';
const SHOP = '/modules/commerce';
const categories = [{ id: id('category'), code: 'FURN', name: 'Furniture', status: 'active' }];
const units = [{ id: id('unit'), code: 'EA', name: 'Each', status: 'active' }];
const [warehouse] = warehouses;

export const addStockItemTutorial = {
  id: 'add-stock-item',
  title: 'Add a stock item',
  summary: 'Add something you buy and sell, and set when to reorder it.',
  page: ROUTES.inventoryItems,
  permissions: [PERMISSIONS.inventoryItemsRead, PERMISSIONS.inventoryItemsManage],
  createPractice() {
    let list = items;
    return practice([
      get(`${STOCK}/items`, () => list),
      get(`${STOCK}/categories`, () => categories),
      get(`${STOCK}/units`, () => units),
      get(`${STOCK}/overview`, () => ({})),
      post(`${STOCK}/items`, (body) => {
        list = [{ id: id('item-new'), sku: body.sku, name: body.name, category_name: categories[0].name, unit_code: units[0].code, reorder_point: body.reorderPoint, status: 'active', is_active: true }, ...list];
        return list[0];
      })
    ]);
  },
  tryIt: { label: 'Add a real item', to: ROUTES.inventoryItemsNew },
  doneMessage: 'You have seen how to add a stock item. It has no quantity yet. Record a receipt to bring stock in.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.inventoryHome), caption: 'Open Inventory from the side menu.' },
    { do: 'click', find: pageLink(ROUTES.inventoryItems), caption: 'Choose Items.' },
    { do: 'click', find: button('New item'), caption: 'Click New item.' },
    { do: 'type', find: field('SKU'), value: 'LMP-01', caption: 'Enter a short code for the item, called its SKU. Each item needs its own.' },
    { do: 'type', find: field('Item name'), value: 'Desk Lamp', caption: 'Enter the name.' },
    { do: 'choose', find: field('Category'), value: categories[0].id, caption: 'Choose its category. The category decides which accounts it uses.' },
    { do: 'choose', find: field('Unit of measure'), value: units[0].id, caption: 'Choose how you count it.' },
    { do: 'choose', find: field('Preferred warehouse'), value: warehouse.id, caption: 'Choose where it is usually kept.' },
    { do: 'type', find: field('Reorder point'), value: 5, caption: 'Set the level at which you want to reorder.' },
    { do: 'type', find: field('Reorder quantity'), value: 20, caption: 'Set how many you normally order.' },
    { do: 'click', find: button('Create item'), caption: 'Click Create item.' },
    { do: 'point', find: row('LMP-01'), caption: 'The item is in your list.' }
  ]
};

export const stockMovementTutorial = {
  id: 'stock-movement',
  title: 'Record a stock movement',
  summary: 'Bring stock into a warehouse, then get it approved and post it.',
  page: ROUTES.inventoryTransactions,
  permissions: [PERMISSIONS.inventoryTransactionsRead, PERMISSIONS.inventoryTransactionsManage],
  createPractice() {
    const movementId = id('movement');
    let movement = null;
    const move = (status) => () => { movement = { ...movement, status2: status }; return movement; };
    return practice([
      get(`${STOCK}/transactions`, () => (movement ? [movement] : [])),
      get(`${STOCK}/transactions/${movementId}`, () => ({ txn: movement, lines: movement.lines })),
      post(`${STOCK}/transactions`, (body) => {
        movement = {
          ...body, id: movementId, status2: 'draft', txn_type: body.txnType, txn_date: body.txnDate,
          lines: body.lines.map((line, index) => ({
            id: id(`line${index}`), sku: byId(items, line.itemId)?.sku, name: byId(items, line.itemId)?.name, quantity: line.quantity, unit_cost: line.unitCost, direction: 'increase'
          }))
        };
        return movement;
      }),
      post(`${STOCK}/transactions/${movementId}/submit`, move('submitted')),
      post(`${STOCK}/transactions/${movementId}/approve`, move('approved')),
      post(`${STOCK}/transactions/${movementId}/post`, move('posted'))
    ]);
  },
  tryIt: { label: 'Record a real movement', to: ROUTES.inventoryTransactionsNew },
  doneMessage: 'You have seen how to record stock coming in. Use Issue for stock going out, Transfer between warehouses, and Adjustment to correct a count.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.inventoryHome), caption: 'Open Inventory from the side menu.' },
    { do: 'click', find: pageLink(ROUTES.inventoryTransactions), caption: 'Choose Stock operations.' },
    { do: 'click', find: button('New'), caption: 'Start a new stock transaction.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the accounting period.' },
    { do: 'type', find: field('Transaction date'), value: isoDay(), caption: 'Enter the date the stock moved.' },
    { do: 'choose', find: field('Type'), value: 'receipt', caption: 'Choose the type. Receipt means stock is coming in.' },
    { do: 'choose', find: field('Destination warehouse'), value: warehouse.id, caption: 'Choose the warehouse that receives it.' },
    { do: 'type', find: field('Reference (optional)'), value: 'DEL-044', caption: 'Enter the number on the delivery note.' },
    { do: 'choose', find: field('Item'), value: items[0].id, caption: 'Choose the item.' },
    { do: 'type', find: field('Quantity'), value: 10, caption: 'Enter how many arrived.' },
    { do: 'type', find: field('Unit cost'), value: 180, caption: 'Enter what each one cost you.' },
    { do: 'click', find: button('Create transaction'), caption: 'Click Create transaction to save a draft.' },
    { do: 'click', find: inRow('DEL-044', button('Open')), caption: 'Open it from the list.' },
    { do: 'click', find: button('Submit for approval'), caption: 'Check the lines, then submit it for approval.' },
    { do: 'click', find: button('Approve'), needs: PERMISSIONS.inventoryTransactionsApprove, caption: 'The approver opens it and clicks Approve.' },
    { do: 'click', find: button('Post'), needs: PERMISSIONS.inventoryTransactionsPost, caption: 'Click Post. This changes the stock quantity and your books.' },
    { do: 'point', find: textOf('Posted'), caption: 'The stock is now counted in the warehouse.' }
  ]
};

const stores = [{ id: id('store'), code: 'ACC', name: 'Accra Shop', warehouseId: warehouse.id, status: 'active' }];
const registers = [{ id: id('register'), code: 'T1', name: 'Till 1', storeId: stores[0].id, storeName: stores[0].name, status: 'active' }];
const paymentMethods = [methods[1], methods[0]];
const products = items.map((item) => ({ id: item.id, sku: item.sku, name: item.name }));
const prices = [{ itemId: items[0].id, unitPrice: '250.00' }, { itemId: items[1].id, unitPrice: '900.00' }];

export const shopSaleTutorial = {
  id: 'shop-sale',
  title: 'Open a shift, make a sale and close the shift',
  summary: 'A full day at the till, from opening cash to the cash count at the end.',
  page: ROUTES.commercePos,
  permissions: [PERMISSIONS.commerceSetupRead, PERMISSIONS.commercePosRead, PERMISSIONS.commercePosSell, PERMISSIONS.commercePosShiftOpen],
  createPractice() {
    const shiftId = id('shift');
    const saleId = id('sale');
    let shift = null;
    let sale = null;
    return practice([
      get(`${SHOP}/pos/stores`, () => ({ data: stores })),
      get(`${SHOP}/pos/registers`, () => ({ data: registers })),
      get(`${SHOP}/payment-methods`, () => ({ data: paymentMethods })),
      get(`${SHOP}/catalog/products`, () => ({ data: products })),
      get(`${SHOP}/catalog/prices`, () => ({ data: prices })),
      get(`${SHOP}/pos/shifts`, (_, url) => ({ data: shift && (!url.includes('status=open') || shift.status === 'open') ? [shift] : [] })),
      post(`${SHOP}/pos/shifts/open`, (body) => {
        shift = { id: shiftId, registerId: body.registerId, registerName: registers[0].name, openingCashAmount: body.openingCashAmount, openedAt: now(), status: 'open' };
        return shift;
      }),
      post(`${SHOP}/pos/sales`, (body) => {
        const lines = body.lines.map((line) => ({ id: `${line.itemId}-line`, itemId: line.itemId, itemName: byId(items, line.itemId)?.name, quantity: line.quantity, totalAmount: Number(line.quantity) * Number(line.unitPrice) }));
        sale = { id: saleId, saleNo: 'POS-0001', status: 'completed', customerName: customers[0].name, lines, taxAmount: '0.00', totalAmount: body.payments[0].amount };
        return sale;
      }),
      post(`${SHOP}/pos/sales/${saleId}/complete`, () => sale),
      post(`${SHOP}/pos/sales/${saleId}/post`, () => ({ saleId })),
      get(`${SHOP}/pos/sales/${saleId}/receipt`, () => ({ organization: { name: 'Accra Shop (sample)' }, receipt: { title: 'Sales Receipt', receiptNo: sale.saleNo, printedAt: now() }, sale })),
      post(`${SHOP}/pos/shifts/${shiftId}/close`, () => { shift = { ...shift, status: 'closed' }; return { shift, summary: { expectedCash: '700.00', variance: '0.00' } }; })
    ]);
  },
  tryIt: { label: 'Open the POS register', to: ROUTES.commercePos },
  doneMessage: 'You have seen a full shop day: open a shift, sell, then count the cash and close.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.commerceSetup), caption: 'Start the day in POS Setup.' },
    { do: 'choose', find: within('Shifts', field('Register')), value: registers[0].id, caption: 'Under Shifts, choose your till.' },
    { do: 'type', find: within('Shifts', field('Opening cash')), value: '200.00', caption: 'Enter the cash already in the till.' },
    { do: 'click', find: button('Open shift'), caption: 'Click Open shift.' },
    { do: 'click', find: sideLink(ROUTES.commercePos), caption: 'Now go to POS Register to sell.' },
    { do: 'choose', find: within('Register context', field('Store')), value: stores[0].id, caption: 'Choose your store.' },
    { do: 'choose', find: within('Register context', field('Register')), value: registers[0].id, caption: 'Choose your till.' },
    { do: 'choose', find: field('Open shift'), value: id('shift'), caption: 'Choose the shift you just opened.' },
    { do: 'click', find: buttonWith('Office Chair'), caption: 'Click an item to put it in the cart. You can also search or scan a barcode.' },
    { do: 'click', find: button('One more'), caption: 'The customer wants two, so add one more.' },
    { do: 'point', find: within('Cart', field('Price')), caption: 'The price comes from your price list. Change it here if you agreed another price.' },
    { do: 'choose', find: field('Payment method'), value: paymentMethods[0].id, caption: 'Choose how the customer is paying.' },
    { do: 'type', find: field('Amount tendered'), value: '600', caption: 'Enter the cash they hand you.' },
    { do: 'point', find: textOf('Change due'), caption: 'The change to give back is worked out here.' },
    { do: 'click', find: button('Complete sale'), caption: 'Click Complete sale.' },
    { do: 'point', find: textOf('Last sale completed'), caption: 'The receipt appears below. Click Print to give the customer a copy.' },
    { do: 'click', find: within('Cart', button('Post')), needs: PERMISSIONS.commercePosPost, caption: 'Click Post to put the sale in your books.' },
    { do: 'click', find: button('Close shift'), needs: PERMISSIONS.commercePosShiftClose, caption: 'At the end of the day, click Close shift.' },
    { do: 'type', find: field('Cash counted'), value: '700.00', caption: 'Count all the cash in the till and enter it. Here it is the 200 you started with and 500 from sales.' },
    { do: 'click', find: button('Confirm close'), caption: 'Click Confirm close. The app tells you if the till is over or short.' }
  ]
};
