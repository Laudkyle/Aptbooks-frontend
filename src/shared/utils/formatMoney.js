import { getBaseCurrency } from './baseCurrency.js';
import { APP_LOCALE } from './formatDate.js';
import { formatScaledInteger, toScaledInteger } from '../finance/fixedPoint.js';

function currencyScale(currency, locale) {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  } catch (_) {
    return 2;
  }
}

function currencyPartsFormatter(currency, locale, scale) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: scale,
    maximumFractionDigits: scale,
  });
}

/**
 * Format a decimal money value without converting it to a JavaScript Number.
 *
 * Financial values from the API are decimal strings. Converting those strings
 * to Number can silently lose cents for sufficiently large balances, so this
 * function keeps the amount as a scaled BigInt all the way to the presentation
 * boundary and only uses Intl for grouping/currency placement.
 */
export function formatMoney(amount, currency = undefined, locale = APP_LOCALE) {
  if (amount === null || amount === undefined || amount === '') return '';

  const code = String(currency || getBaseCurrency()).toUpperCase();
  const scale = currencyScale(code, locale);

  let units;
  try {
    units = toScaledInteger(amount, scale);
  } catch (_) {
    return String(amount);
  }

  try {
    const negative = units < 0n;
    const absolute = negative ? -units : units;
    const base = 10n ** BigInt(scale);
    const whole = scale === 0 ? absolute : absolute / base;
    const fraction = scale === 0 ? '' : String(absolute % base).padStart(scale, '0');
    const formatter = currencyPartsFormatter(code, locale, scale);
    const parts = formatter.formatToParts(whole);

    let rendered = '';
    for (const part of parts) {
      if (part.type === 'minusSign') continue;
      if (part.type === 'fraction') rendered += fraction;
      else rendered += part.value;
    }

    if (negative) {
      const minus = formatter.formatToParts(-1n).find((part) => part.type === 'minusSign')?.value || '-';
      rendered = `${minus}${rendered}`;
    }
    return rendered;
  } catch (_) {
    // Keep the fallback exact too; never go through Number/toFixed here.
    const decimal = formatScaledInteger(units, scale);
    return `${code} ${decimal}`;
  }
}

/** Same as formatMoney, with a dash for a missing amount (table cells and summaries). */
export function formatMoneyOrDash(amount, currency, locale) {
  return formatMoney(amount, currency, locale) || '—';
}

/** Grouped amount without a currency sign, for places that show the currency separately. */
export function formatAmount(amount) {
  if (amount === null || amount === undefined || amount === '') return '—';
  let units;
  try {
    units = toScaledInteger(amount, 2);
  } catch (_) {
    return String(amount);
  }
  const absolute = units < 0n ? -units : units;
  const whole = (absolute / 100n).toLocaleString(APP_LOCALE);
  return `${units < 0n ? '-' : ''}${whole}.${String(absolute % 100n).padStart(2, '0')}`;
}
