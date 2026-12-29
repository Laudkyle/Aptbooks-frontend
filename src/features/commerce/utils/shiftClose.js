export const isCashAmount = (value) => /^\d+(\.\d{1,2})?$/.test(String(value).trim());

/** Says how the counted cash compares with what the sales say should be there. */
export function shiftCloseMessage(variance, money) {
  const difference = Number(variance ?? 0);
  if (!difference) return 'Shift closed. The cash matches.';
  return `Shift closed. The till is ${difference > 0 ? 'over' : 'short'} by ${money(Math.abs(difference))}.`;
}
