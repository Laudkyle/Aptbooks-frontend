/** Selling price of each item. The server lists the default price list first, so the first price wins. */
export function priceByItem(prices) {
  const map = new Map();
  for (const price of prices) if (!map.has(price.itemId)) map.set(price.itemId, price.unitPrice);
  return map;
}

/** Adds up in whole pesewas or cents, so the payment equals the sale total exactly. */
export function cartTotal(cart) {
  const minor = cart.reduce((sum, line) => sum + Math.round(Number(line.quantity || 0) * Number(line.unitPrice || 0) * 100), 0);
  return minor / 100;
}

export const lineWithoutPrice = (cart) => cart.find((line) => !(Number(line.unitPrice) > 0));
