import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { customers, get, id, isoDay, methods, now, post, practice, warehouses } from '../sampleData.js';
import { button, field, inRow, row, sideLink, tab, within } from '../tutorialEngine.js';

// The shop's server replies use { data: rows } for lists and camelCase names.
const SHOP = '/modules/commerce';
const [warehouse] = warehouses;
const listOf = (rows) => () => ({ data: rows() });

export const setUpShopTutorial = {
  id: 'set-up-shop',
  title: 'Set up a shop',
  summary: 'Add a store, a register and the device your cashier uses.',
  permissions: [PERMISSIONS.commerceSetupRead, PERMISSIONS.commerceSetupManage],
  createPractice() {
    const lists = { stores: [], registers: [], devices: [], providers: [] };
    const add = (name, extra = () => ({})) => (body) => {
      const saved = { ...body, ...extra(), id: id(`shop-${name}`), status: body.status ?? 'active' };
      lists[name] = [saved];
      return saved;
    };
    const register = () => ({ registerName: lists.registers[0]?.name });
    return practice([
      get(`${SHOP}/pos/stores`, listOf(() => lists.stores)),
      get(`${SHOP}/pos/registers`, listOf(() => lists.registers)),
      get(`${SHOP}/pos/devices`, listOf(() => lists.devices)),
      get(`${SHOP}/payment-providers`, listOf(() => lists.providers)),
      get(`${SHOP}/pos/shifts`, () => ({ data: [] })),
      post(`${SHOP}/pos/stores`, add('stores')),
      post(`${SHOP}/pos/registers`, add('registers', () => ({ storeName: lists.stores[0]?.name }))),
      post(`${SHOP}/pos/devices/register`, add('devices', () => ({ ...register(), lastSeenAt: now() })))
    ]);
  },
  tryIt: { label: 'Set up your real shop', to: ROUTES.commerceSetup },
  doneMessage: 'You have seen how to set up a shop. Your cashier can now open a shift and start selling.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.commerceSetup), caption: 'Open POS Setup from the side menu.' },
    { do: 'type', find: within('Stores', field('Code')), value: 'ACC', caption: 'Give the store a short code.' },
    { do: 'type', find: within('Stores', field('Name')), value: 'Accra Shop', caption: 'Enter the name of the store.' },
    { do: 'choose', find: within('Stores', field('Warehouse')), value: warehouse.id, caption: 'Choose the warehouse its goods come from.' },
    { do: 'click', find: button('Add store'), caption: 'Click Add store.' },
    { do: 'point', find: row('Accra Shop'), caption: 'The store is saved.' },
    { do: 'choose', find: within('Registers', field('Store')), value: id('shop-stores'), caption: 'Now add a till. Choose the store it is in.' },
    { do: 'type', find: within('Registers', field('Code')), value: 'T1', caption: 'Give the till a code.' },
    { do: 'type', find: within('Registers', field('Name')), value: 'Till 1', caption: 'Give it a name.' },
    { do: 'click', find: button('Add register'), caption: 'Click Add register.' },
    { do: 'point', find: row('Till 1'), caption: 'The till is saved.' },
    { do: 'choose', find: within('Devices & payments', field('Register')), value: id('shop-registers'), caption: 'If you use a tablet or terminal, choose the till it belongs to.' },
    { do: 'type', find: field('Device name'), value: 'Counter tablet', caption: 'Enter a name for the device.' },
    { do: 'type', find: field('Device code'), value: 'TAB-01', caption: 'Enter its code.' },
    { do: 'click', find: button('Register device'), caption: 'Click Register device.' },
    { do: 'point', find: row('TAB-01'), caption: 'The shop is ready to open.' }
  ]
};

export const shopReturnTutorial = {
  id: 'shop-return',
  title: 'Handle a shop return or refund',
  summary: 'Take goods back from a customer, then give the money back.',
  permissions: [PERMISSIONS.commerceReturnsRead, PERMISSIONS.commerceReturnsManage],
  createPractice() {
    const sale = { id: id('sale'), saleNo: 'POS-0001', saleDate: isoDay(-1), totalAmount: '500.00', status: 'completed' };
    let returned = null;
    let refund = null;
    const moveReturn = (status) => () => { returned = { ...returned, status }; return returned; };
    const moveRefund = (status) => () => { refund = { ...refund, status }; return refund; };
    return practice([
      get(`${SHOP}/pos/sales`, () => ({ data: [sale] })),
      get(`${SHOP}/returns`, listOf(() => (returned ? [returned] : []))),
      get(`${SHOP}/refunds`, listOf(() => (refund ? [refund] : []))),
      post(`${SHOP}/returns`, (body) => {
        returned = { id: id('shop-return'), returnNo: 'RTN-00000001', saleNo: sale.saleNo, reason: body.reason, status: 'draft', createdAt: now() };
        return returned;
      }),
      post(`${SHOP}/returns/${id('shop-return')}/approve`, moveReturn('approved')),
      post(`${SHOP}/returns/${id('shop-return')}/receive`, () => { moveReturn('received')(); return { returnId: returned.id, status: 'received', saleStatus: 'returned' }; }),
      post(`${SHOP}/refunds`, (body) => {
        refund = { id: id('shop-refund'), refundNo: 'RFD-00000001', saleNo: sale.saleNo, amount: body.amount, status: 'draft' };
        return refund;
      }),
      post(`${SHOP}/refunds/${id('shop-refund')}/approve`, moveRefund('approved')),
      post(`${SHOP}/refunds/${id('shop-refund')}/post`, moveRefund('posted'))
    ]);
  },
  tryIt: { label: 'Open returns and refunds', to: ROUTES.commerceReturns },
  doneMessage: 'You have seen both halves: the return brings the goods back, and the refund gives the money back.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.commerceReturns), caption: 'Open Returns & Refunds from the side menu.' },
    { do: 'choose', find: field('Original sale'), value: id('sale'), caption: 'Choose the sale the goods came from.' },
    { do: 'choose', find: field('What happens to the goods'), value: 'restock', caption: 'Say what happens to the goods. Restock puts them back on the shelf.' },
    { do: 'type', find: field('Reason'), value: 'Wrong colour', caption: 'Write why the customer brought them back.' },
    { do: 'click', find: button('Create'), caption: 'Click Create.' },
    { do: 'click', find: inRow('RTN-00000001', button('Approve')), caption: 'Approve the return.' },
    { do: 'click', find: inRow('RTN-00000001', button('Receive')), caption: 'When you have the goods in hand, click Receive. The stock goes back up.' },
    { do: 'click', find: tab('Refunds'), caption: 'To give the money back, open Refunds.' },
    { do: 'choose', find: within('New refund', field('Original sale')), value: id('sale'), caption: 'Choose the same sale.' },
    { do: 'type', find: field('Amount'), value: 500, caption: 'Enter how much to pay back.' },
    { do: 'type', find: field('Reason'), value: 'Goods returned', caption: 'Write the reason for the refund.' },
    { do: 'click', find: button('Create'), caption: 'Create the refund.' },
    { do: 'click', find: inRow('RFD-00000001', button('Approve')), caption: 'Approve the refund.' },
    { do: 'click', find: inRow('RFD-00000001', button('Post')), caption: 'Click Post once the customer has the money.' },
    { do: 'point', find: row('RFD-00000001'), caption: 'The refund is in your books.' }
  ]
};

export const onlineOrderTutorial = {
  id: 'online-order',
  title: 'Fulfil an online order',
  summary: 'Mark an order as paid, then hand over the goods and record the sale.',
  permissions: [PERMISSIONS.commerceOrdersRead, PERMISSIONS.commerceOrdersManage, PERMISSIONS.commercePosRead],
  createPractice() {
    const orderId = id('online-order');
    let order = { id: orderId, orderNo: 'WEB-0007', channelCode: 'web', customerName: customers[0].name, totalAmount: '500.00', status: 'pending_payment', createdAt: now() };
    return practice([
      get(`${SHOP}/orders`, () => ({ data: [order] })),
      get(`${SHOP}/pos/shifts`, () => ({ data: [{ id: id('shift'), storeName: 'Accra Shop', registerName: 'Till 1', status: 'open', openedAt: now() }] })),
      get(`${SHOP}/payment-methods`, () => ({ data: methods })),
      post(`${SHOP}/orders/${orderId}/pay`, () => { order = { ...order, status: 'paid' }; return order; }),
      post(`${SHOP}/orders/${orderId}/fulfill`, () => { order = { ...order, status: 'fulfilled' }; return { orderId, saleId: id('sale'), status: 'fulfilled' }; })
    ]);
  },
  tryIt: { label: 'See your real orders', to: ROUTES.commerceOrders },
  doneMessage: 'You have seen how to fulfil an online order. The sale also appears with your shop sales.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.commerceOrders), caption: 'Open Online Orders from the side menu.' },
    { do: 'point', find: row('WEB-0007'), caption: 'New orders wait here until the customer pays.' },
    { do: 'click', find: inRow('WEB-0007', button('Mark paid')), caption: 'When the money arrives, click Mark paid.' },
    { do: 'click', find: inRow('WEB-0007', button('Fulfil')), caption: 'When the goods are ready to go, click Fulfil.' },
    { do: 'choose', find: field('Open shift'), value: id('shift'), caption: 'Choose the open shift. The goods come out of that shop’s stock.' },
    { do: 'choose', find: field('How the customer paid'), value: methods[0].id, caption: 'Choose how the customer paid.' },
    { do: 'click', find: button('Confirm fulfilment'), caption: 'Confirm to record the sale.' },
    { do: 'point', find: row('WEB-0007'), caption: 'The order is fulfilled.' }
  ]
};

export const promotionTutorial = {
  id: 'promotion',
  title: 'Create a promotion or coupon',
  summary: 'Set up a discount and a code that customers can use.',
  permissions: [PERMISSIONS.commercePromotionsRead, PERMISSIONS.commercePromotionsManage],
  createPractice() {
    let promotions = [];
    let coupons = [];
    return practice([
      get(`${SHOP}/promotions`, listOf(() => promotions)),
      get(`${SHOP}/coupons`, listOf(() => coupons)),
      post(`${SHOP}/promotions`, (body) => { promotions = [{ ...body, id: id('promotion') }]; return promotions[0]; }),
      post(`${SHOP}/coupons`, (body) => { coupons = [{ ...body, id: id('coupon'), usedCount: 0 }]; return coupons[0]; })
    ]);
  },
  tryIt: { label: 'Create a real promotion', to: ROUTES.commercePromotions },
  doneMessage: 'You have seen how to create a promotion and a coupon. Set the promotion to Inactive to stop it early.',
  steps: [
    { do: 'click', find: sideLink(ROUTES.commercePromotions), caption: 'Open Promotions from the side menu.' },
    { do: 'type', find: within('New promotion', field('Code')), value: 'NEWYEAR', caption: 'Give the promotion a short code.' },
    { do: 'type', find: within('New promotion', field('Name')), value: 'New year sale', caption: 'Enter the name.' },
    { do: 'choose', find: field('Type'), value: 'percentage', caption: 'Choose the kind of discount.' },
    { do: 'type', find: field('Value'), value: 10, caption: 'Enter 10 for ten percent off.' },
    { do: 'type', find: field('Starts'), value: isoDay(), caption: 'Enter the first day.' },
    { do: 'type', find: field('Ends'), value: isoDay(14), caption: 'Enter the last day.' },
    { do: 'click', find: button('Create promotion'), caption: 'Click Create promotion.' },
    { do: 'point', find: row('New year sale'), caption: 'The promotion is active.' },
    { do: 'type', find: within('New coupon', field('Code')), value: 'SAVE10', caption: 'For a coupon, enter the code customers will give.' },
    { do: 'choose', find: within('New coupon', field('Promotion')), value: id('promotion'), caption: 'Choose the promotion it gives.' },
    { do: 'type', find: field('Max redemptions'), value: 100, caption: 'Limit how many times it can be used.' },
    { do: 'click', find: button('Create coupon'), caption: 'Click Create coupon.' },
    { do: 'point', find: row('SAVE10'), caption: 'Customers can now use the code.' }
  ]
};
