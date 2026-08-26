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
export function formatMoney(amount, currency = 'GHS', locale = undefined) {
  if (amount === null || amount === undefined || amount === '') return '';

  const code = String(currency || 'GHS').toUpperCase();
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
