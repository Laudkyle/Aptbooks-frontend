import { moneyStringFromUnits, moneyUnits } from '../../../shared/finance/money.js';

const units = (value) => moneyUnits(value === '' || value == null ? '0' : value);
const min = (a, b) => (a < b ? a : b);

export function allocatedUnitsOf(allocations = []) {
  return allocations.reduce((sum, allocation) => sum + units(allocation.amountApplied), 0n);
}

/** The payment total that matches what has been applied, or blank when nothing has. */
export function totalFromAllocations(allocations) {
  const total = allocatedUnitsOf(allocations);
  return total > 0n ? moneyStringFromUnits(total) : '';
}

/**
 * Amount to suggest for a newly chosen document: its open balance, but never
 * more than what is left of a total the user typed in.
 */
export function suggestAllocation({ openBalance, total, totalIsManual, otherAllocations = [] }) {
  const open = units(openBalance);
  const left = units(total) - allocatedUnitsOf(otherAllocations);
  const suggested = totalIsManual ? min(open, left) : open;
  return suggested > 0n ? moneyStringFromUnits(suggested) : '';
}

/**
 * Keeps a single allocation in step with the payment total, so recording a part
 * payment means changing one amount. An allocation the user set apart from the
 * total is left alone, and the open balance is never exceeded.
 */
export function allocationsAfterTotalChange({ allocations, previousTotal, nextTotal, openBalance }) {
  if (allocations.length !== 1 || openBalance == null) return allocations;
  const [only] = allocations;
  const open = units(openBalance);
  if (units(only.amountApplied) !== min(units(previousTotal), open)) return allocations;
  const next = min(units(nextTotal), open);
  return [{ ...only, amountApplied: next > 0n ? moneyStringFromUnits(next) : '' }];
}
