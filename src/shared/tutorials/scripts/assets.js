import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { accounts, currentPeriodId, get, id, isoDay, lastPeriodId, periods, post, practice } from '../sampleData.js';
import { button, field, inRow, pageLink, row, sideLink, textOf } from '../tutorialEngine.js';

const ASSETS = '/modules/assets';
const assetId = id('asset');
const category = {
  id: id('asset-category'), code: 'VEH', name: 'Vehicles', status: 'active', default_depreciation_method: 'straight_line', default_useful_life_months: 60,
  default_depreciation_convention: 'full_month'
};
const locations = [{ id: id('location-1'), code: 'ACC', name: 'Accra Office' }, { id: id('location-2'), code: 'KSI', name: 'Kumasi Office' }];
const van = (changes = {}) => ({
  id: assetId, code: 'VAN-01', name: 'Delivery Van', category_id: category.id, category_name: category.name, category_code: category.code, status: 'active',
  acquisition_date: isoDay(-400), in_service_date: isoDay(-400), cost: '120000.00', salvage_value: '20000.00', impairment_total: '0.00',
  location_code: locations[0].code, location_name: locations[0].name, ...changes
});
const detailOf = (asset, carryingAmount) => ({
  asset, accumulatedDepreciation: 20000, book: { grossBookValue: asset.cost, accumulatedDepreciation: '20000.00', carryingAmount, impairmentTotal: asset.impairment_total },
  schedules: [], events: [], documents: []
});
const lists = (asset) => [
  get(`${ASSETS}/categories`, () => [category]),
  get(`${ASSETS}/fixed-assets/overview`, () => ({ totals: {}, readiness: {}, recentEvents: [] })),
  get(`${ASSETS}/fixed-assets/dimension-options`, () => ({ data: { locations, departments: [], costCenters: [] } })),
  get(`${ASSETS}/fixed-assets`, () => (asset() ? [asset()] : []))
];
const openAssets = { do: 'click', find: sideLink(ROUTES.assetsHome), caption: 'Open Assets from the side menu.' };
const openRegister = { do: 'click', find: pageLink(ROUTES.assetsRegister), caption: 'Choose Asset register.' };
const manage = [PERMISSIONS.assetsFixedAssetsRead, PERMISSIONS.assetsFixedAssetsManage];

export const assetCategoryTutorial = {
  id: 'asset-category',
  title: 'Set up asset categories',
  summary: 'Create a group of assets and choose the accounts they use.',
  page: ROUTES.assetsCategories,
  permissions: [PERMISSIONS.assetsCategoriesRead, PERMISSIONS.assetsCategoriesManage],
  createPractice() {
    let categories = [];
    return practice([
      get(`${ASSETS}/categories`, () => categories),
      post(`${ASSETS}/categories`, (body) => { categories = [{ id: id('asset-category'), code: body.code, name: body.name, status: 'active' }]; return categories[0]; }),
      ...lists(() => null)
    ]);
  },
  tryIt: { label: 'Create a real category', to: ROUTES.assetsCategoriesNew },
  doneMessage: 'You have seen how to set up an asset category. Every asset you register picks up its accounts from here.',
  steps: [
    openAssets,
    { do: 'click', find: pageLink(ROUTES.assetsCategories), caption: 'Choose Categories.' },
    { do: 'click', find: button('New category'), caption: 'Click New category.' },
    { do: 'type', find: field('Code'), value: 'VEH', caption: 'Enter a short code.' },
    { do: 'type', find: field('Name'), value: 'Vehicles', caption: 'Enter the name of the group.' },
    { do: 'choose', find: field('Asset account'), value: accounts.equipment.id, caption: 'Choose the account that holds what these assets cost.' },
    { do: 'choose', find: field('Accumulated depreciation account'), value: accounts.accumulatedDepreciation.id, caption: 'Choose the account that adds up the wear over the years.' },
    { do: 'choose', find: field('Depreciation expense account'), value: accounts.depreciation.id, caption: 'Choose the expense account for each month’s depreciation.' },
    { do: 'choose', find: field('Disposal gain account'), value: accounts.disposalGain.id, caption: 'Choose the account for a gain when you sell one.' },
    { do: 'choose', find: field('Disposal loss account'), value: accounts.disposalLoss.id, caption: 'Choose the account for a loss.' },
    { do: 'click', find: button('Create category'), caption: 'Click Create category.' },
    { do: 'point', find: row('Vehicles'), caption: 'The category is ready to use.' }
  ]
};

export const registerAssetTutorial = {
  id: 'register-asset',
  title: 'Register and acquire an asset',
  summary: 'Add something your business owns, put it in your books and set up its depreciation.',
  page: ROUTES.assetsRegister,
  permissions: manage,
  createPractice() {
    let asset = null;
    return practice([
      ...lists(() => asset),
      get(`${ASSETS}/fixed-assets/${assetId}`, () => ({ ...detailOf({ ...asset, default_depreciation_method: 'straight_line', default_useful_life_months: 60, default_depreciation_convention: 'full_month' }, asset.cost) })),
      post(`${ASSETS}/fixed-assets`, (body) => {
        asset = van({ status: 'draft', code: body.code, name: body.name, cost: body.cost, salvage_value: body.salvageValue, acquisition_date: body.acquisitionDate, in_service_date: body.inServiceDate });
        return asset;
      }),
      post(`${ASSETS}/fixed-assets/${assetId}/acquire`, () => { asset = { ...asset, status: 'active' }; return { asset, journalId: id('acquisition-journal'), idempotent: false }; }),
      post(`${ASSETS}/depreciation/schedules`, (body) => ({ ...body, id: id('schedule') }))
    ]);
  },
  tryIt: { label: 'Register a real asset', to: ROUTES.assetsRegisterNew },
  doneMessage: 'You have seen how to register an asset. Depreciation is now worked out each time you run it for a period.',
  steps: [
    openAssets,
    openRegister,
    { do: 'click', find: button('Register asset'), caption: 'Click Register asset.' },
    { do: 'choose', find: field('Asset category'), value: category.id, caption: 'Choose its category.' },
    { do: 'type', find: field('Asset code'), value: 'VAN-01', caption: 'Give the asset its own code.' },
    { do: 'type', find: field('Asset name'), value: 'Delivery Van', caption: 'Enter what it is.' },
    { do: 'type', find: field('Acquisition date'), value: isoDay(-3), caption: 'Enter the day you bought it.' },
    { do: 'type', find: field('Historical cost'), value: 120000, caption: 'Enter what it cost.' },
    { do: 'type', find: field('Residual value'), value: 20000, caption: 'Enter what you expect to sell it for at the end.' },
    { do: 'click', find: button('Register asset'), caption: 'Save it. It starts as a draft.' },
    { do: 'click', find: button('Acquire'), caption: 'Click Acquire to put it in your books.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the accounting period.' },
    { do: 'type', find: field('Entry date'), value: isoDay(-3), caption: 'Enter the date to post it on.' },
    { do: 'choose', find: field('Funding account'), value: accounts.bank.id, caption: 'Choose the account that paid for it.' },
    { do: 'click', find: button('Submit'), caption: 'Click Submit. The asset is now in your books.' },
    { do: 'click', find: button('New depreciation schedule'), caption: 'Next, set how it loses value over time.' },
    { do: 'type', find: field('Useful life (months)'), value: 60, caption: 'Enter how long you will use it. Sixty months is five years.' },
    { do: 'click', find: button('Create schedule'), caption: 'Save the schedule.' },
    { do: 'point', find: textOf('Active'), caption: 'The van is active and ready for depreciation.' }
  ]
};

export const depreciationTutorial = {
  id: 'run-depreciation',
  title: 'Run depreciation',
  summary: 'Check this period’s depreciation, then post it.',
  page: ROUTES.assetsDepreciation,
  permissions: [PERMISSIONS.assetsFixedAssetsRead, PERMISSIONS.assetsDepreciationRun],
  createPractice() {
    let posted = false;
    const period = periods().find((entry) => entry.id === lastPeriodId);
    const posting = {
      scheduleId: id('schedule'), assetId, assetCode: 'VAN-01', assetName: 'Delivery Van', componentCode: null, method: 'straight_line', amount: '1666.67', basisAmount: '120000.00', residualValue: '20000.00'
    };
    return practice([
      ...lists(() => van()),
      get(`${ASSETS}/depreciation/schedules`, () => [{ id: posting.scheduleId, asset_id: assetId, asset_code: 'VAN-01', asset_name: 'Delivery Van', component_code: null, method: 'straight_line', depreciation_convention: 'full_month', useful_life_months: 60, basis_amount: '120000.00', status: 'active' }]),
      get(`${ASSETS}/depreciation/runs`, () => (posted ? [{ id: id('run'), period_id: period.id, period_code: period.code, status: 'posted', posting_count: 1, control_total: posting.amount }] : [])),
      get(`${ASSETS}/depreciation/preview`, () => ({ periodId: period.id, postings: posted ? [] : [posting], journalLines: [], totals: { debit: posting.amount, credit: posting.amount, balanced: true }, count: posted ? 0 : 1 })),
      post(`${ASSETS}/depreciation/run/period-end`, () => { posted = true; return { status: 'posted', runId: id('run'), journalId: id('depreciation-journal'), count: 1, total: posting.amount }; })
    ]);
  },
  tryIt: { label: 'Open depreciation', to: ROUTES.assetsDepreciation },
  doneMessage: 'You have seen how to run depreciation. Do it once for each period, before you close the period.',
  steps: [
    openAssets,
    { do: 'click', find: pageLink(ROUTES.assetsDepreciation), caption: 'Choose Depreciation.' },
    { do: 'choose', find: field('Open accounting period'), value: lastPeriodId, caption: 'Choose the period. The posting date fills in for you.' },
    { do: 'click', find: button('Preview'), caption: 'Click Preview to see the amounts. Nothing is posted yet.' },
    { do: 'point', find: textOf('VAN-01 · Delivery Van'), caption: 'Check what each asset will lose this period.' },
    { do: 'click', find: button('Post'), caption: 'When it looks right, click Post.' },
    { do: 'point', find: textOf('Posted'), caption: 'The run is in your books. If it was wrong, use Reverse.' }
  ]
};

export const disposeAssetTutorial = {
  id: 'dispose-asset',
  title: 'Sell or scrap an asset',
  summary: 'Take an asset out of your books and record what you got for it.',
  page: ROUTES.assetsRegister,
  permissions: manage,
  createPractice() {
    let asset = van();
    return practice([
      ...lists(() => asset),
      get(`${ASSETS}/fixed-assets/${assetId}`, () => detailOf(asset, asset.status === 'disposed' ? '0.00' : '100000.00')),
      post(`${ASSETS}/fixed-assets/${assetId}/dispose`, () => { asset = { ...asset, status: 'disposed' }; return { asset, journalId: id('disposal-journal'), idempotent: false }; })
    ]);
  },
  tryIt: { label: 'Open your real assets', to: ROUTES.assetsRegister },
  doneMessage: 'You have seen how to sell an asset. The app works out the gain or loss for you.',
  steps: [
    openAssets,
    openRegister,
    { do: 'click', find: inRow('VAN-01', button('Open')), caption: 'Open the asset.' },
    { do: 'click', find: button('Dispose'), caption: 'Click Dispose.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the accounting period.' },
    { do: 'type', find: field('Entry date'), value: isoDay(), caption: 'Enter the day it was sold.' },
    { do: 'type', find: field('Proceeds'), value: 105000, caption: 'Enter what you were paid. For something you scrap, enter 0.' },
    { do: 'choose', find: field('Proceeds account'), value: accounts.bank.id, caption: 'Choose the account the money went into.' },
    { do: 'click', find: button('Submit'), caption: 'Click Submit.' },
    { do: 'point', find: textOf('Disposed'), caption: 'The van is out of your books.' }
  ]
};

export const changeAssetTutorial = {
  id: 'change-asset',
  title: 'Transfer, revalue or impair an asset',
  summary: 'Move an asset to another office, and change its value when it is worth more or less.',
  page: ROUTES.assetsRegister,
  permissions: manage,
  createPractice() {
    let asset = van();
    let carrying = '100000.00';
    return practice([
      ...lists(() => asset),
      get(`${ASSETS}/fixed-assets/${assetId}`, () => detailOf(asset, carrying)),
      post(`${ASSETS}/fixed-assets/${assetId}/transfer`, () => { asset = { ...asset, location_code: locations[1].code, location_name: locations[1].name }; return asset; }),
      post(`${ASSETS}/fixed-assets/${assetId}/revalue`, () => { carrying = '110000.00'; return { asset, journalId: id('revalue-journal'), idempotent: false }; }),
      post(`${ASSETS}/fixed-assets/${assetId}/impair`, () => { carrying = '95000.00'; return { asset, journalId: id('impair-journal'), idempotent: false }; })
    ]);
  },
  tryIt: { label: 'See your real assets', to: ROUTES.assetsRegister },
  doneMessage: 'You have seen how to move an asset and change its value. Keep the valuation report as evidence for your auditor.',
  steps: [
    openAssets,
    openRegister,
    { do: 'click', find: inRow('VAN-01', button('Open')), caption: 'Open the asset.' },
    { do: 'click', find: button('Transfer'), caption: 'To move it, click Transfer.' },
    { do: 'type', find: field('Event date'), value: isoDay(), caption: 'Enter the day it moved.' },
    { do: 'choose', find: field('To location'), value: locations[1].id, caption: 'Choose where it is now.' },
    { do: 'click', find: button('Submit'), caption: 'Click Submit.' },
    { do: 'click', find: button('Revalue'), caption: 'If it is worth more than your books say, click Revalue.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the accounting period.' },
    { do: 'type', find: field('Entry date'), value: isoDay(), caption: 'Enter the date of the valuation.' },
    { do: 'type', find: field('New value'), value: 110000, caption: 'Enter the new value.' },
    { do: 'choose', find: field('Revaluation reserve account'), value: accounts.capital.id, caption: 'Choose the equity account that holds the increase.' },
    { do: 'click', find: button('Submit'), caption: 'Submit the new value.' },
    { do: 'click', find: button('Impair'), caption: 'If it is damaged or worth less, click Impair.' },
    { do: 'choose', find: field('Period'), value: currentPeriodId, caption: 'Choose the period again.' },
    { do: 'type', find: field('Entry date'), value: isoDay(), caption: 'Enter the date you found out.' },
    { do: 'type', find: field('Impairment amount'), value: 15000, caption: 'Enter how much value it lost.' },
    { do: 'choose', find: field('Impairment loss account'), value: accounts.disposalLoss.id, caption: 'Choose the expense account for the loss.' },
    { do: 'click', find: button('Submit'), caption: 'Submit the loss.' },
    { do: 'point', find: textOf('Value in the books'), caption: 'The value in your books is up to date.' }
  ]
};
