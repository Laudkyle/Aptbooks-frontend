import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, '..');
const read = (rel) => fs.readFileSync(path.join(SRC, rel), 'utf8');

test('assets and inventory use persistent workspace navigation rather than scaffold side-nav sprawl', () => {
  const assetRoutes = read('app/routes/modules/assets.routes.jsx');
  const inventoryRoutes = read('app/routes/modules/inventory.routes.jsx');
  const assetNav = read('features/assets/assets.navigation.js');
  const inventoryNav = read('features/inventory/inventory.navigation.js');

  assert.match(assetRoutes, /AssetsWorkspaceLayout/);
  assert.match(inventoryRoutes, /InventoryWorkspaceLayout/);
  assert.match(assetNav, /Overview/);
  assert.match(assetNav, /Depreciation/);
  assert.match(inventoryNav, /Stock operations/);
  assert.match(inventoryNav, /Stock control/);
  assert.match(inventoryNav, /Traceability/);
});

test('operational master dropdowns support permission-aware in-context creation', () => {
  const creatable = read('shared/components/forms/CreatableSelect.jsx');
  const inventory = read('features/inventory/components/InventoryMasterSelects.jsx');
  const assets = read('features/assets/components/AssetMasterSelects.jsx');
  const reorder = read('features/inventory/pages/Reorder.jsx');
  const transfer = read('features/inventory/pages/TransferCreate.jsx');
  const assetTransfer = read('features/assets/pages/AssetTransfer.jsx');

  assert.match(creatable, /＋/);
  assert.match(creatable, /Create & select|complete/);
  assert.match(inventory, /Create unit/);
  assert.match(inventory, /Create category/);
  assert.match(inventory, /Create warehouse/);
  assert.match(inventory, /Quick create item/);
  assert.match(assets, /Create asset category/);
  assert.match(assets, /createLabel=\{`Create \${type}/);
  assert.match(reorder, /InventoryWarehouseSelect/);
  assert.match(reorder, /InventoryItemSelect/);
  assert.match(transfer, /InventoryItemSelect/);
  assert.match(assetTransfer, /AssetDimensionSelect/);
});

test('asset creation preserves monetary values as decimal strings', () => {
  const create = read('features/assets/pages/FixedAssetCreate.jsx');
  assert.match(create, /cost: String\(/);
  assert.match(create, /salvageValue: String\(/);
  assert.doesNotMatch(create, /cost:\s*Number\(/);
  assert.doesNotMatch(create, /salvageValue:\s*Number\(/);
});
