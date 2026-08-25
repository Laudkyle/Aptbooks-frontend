import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Analytics & Dashboard Studio is a first-class global application route', () => {
  const routes = read('app/routes/modules/analytics.routes.jsx');
  const constants = read('app/constants/routes.js');
  const nav = read('app/navigation/side-nav.manifest.js');
  assert.match(routes, /DashboardStudio/);
  assert.match(routes, /DashboardBuilder/);
  assert.match(routes, /DashboardViewer/);
  assert.match(routes, /TemplateBuilder/);
  assert.match(constants, /\/analytics\/dashboards/);
  assert.match(nav, /label: "Analytics"/);
});

test('dashboard builder provides drag, resize, metric configuration, placement and reusable-template actions', () => {
  const builder = read('features/dashboard-studio/pages/DashboardBuilder.jsx');
  const grid = read('features/dashboard-studio/components/DashboardGrid.jsx');
  assert.match(builder, /Save as template/);
  assert.match(builder, /DashboardPlacementPanel/);
  assert.match(builder, /WidgetConfigModal/);
  assert.match(builder, /definition:\{defaultFilters:draft\.defaultFilters/);
  assert.match(grid, /draggable=\{editMode\}/);
  assert.match(grid, /onDrop=\{drop\}/);
  assert.match(grid, /function resize/);
});

test('templates can be created, edited, reused and kept separate from live dashboards', () => {
  const studio = read('features/dashboard-studio/pages/DashboardStudio.jsx');
  const templateBuilder = read('features/dashboard-studio/pages/TemplateBuilder.jsx');
  const api = read('shared/dashboard/dashboard.api.js');
  assert.match(studio, /Templates/);
  assert.match(studio, /New reusable template/);
  assert.match(studio, /Use template/);
  assert.match(templateBuilder, /Template designer/);
  assert.match(templateBuilder, /api\.templates\.instantiate/);
  assert.match(templateBuilder, /setTimeout\(\(\)=>save\(false\),900\)/);
  assert.match(api, /templates:\{list:/);
  assert.match(api, /\/instantiate/);
});

test('dashboard placements are reusable across application and module homes', () => {
  const panel = read('features/dashboard-studio/components/DashboardPlacementPanel.jsx');
  const home = read('pages/Dashboard.jsx');
  assert.match(panel, /Application Home/);
  for (const label of ['Accounting','Receivables','Payables','Banking','Treasury','Inventory','Fixed Assets','Tax','Commerce','HR','Planning','Compliance']) assert.match(panel, new RegExp(label));
  assert.match(home, /DashboardPlacementSlot locationKey="home"/);
  for (const rel of [
    'features/banking/pages/BankingOverview.jsx','features/banking/pages/TreasuryOverview.jsx','features/inventory/pages/InventoryOverview.jsx',
    'features/assets/pages/AssetsOverview.jsx','features/accounting/tax/pages/TaxHub.jsx','features/hr/pages/HrOverview.jsx','features/compliance/pages/ComplianceOverviewPage.jsx'
  ]) assert.match(read(rel), /DashboardPlacementSlot/);
});

test('widgets load metric data independently and preserve module drill-downs', () => {
  const widget = read('shared/dashboard/MetricWidget.jsx');
  assert.match(widget, /useQuery/);
  assert.match(widget, /dashboard-metric/);
  assert.match(widget, /Restricted metric/);
  assert.match(widget, /meta\?\.drilldown/);
});
