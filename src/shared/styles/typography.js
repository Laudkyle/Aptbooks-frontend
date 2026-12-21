// Shared font options for the app-wide Appearance setting and Dashboard Studio.
// Stacks use fonts that ship with Windows/macOS so nothing has to be downloaded.

export const FONT_FAMILIES = [
  { value: 'system', label: 'System default', stack: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"' },
  { value: 'segoe', label: 'Segoe UI', stack: '"Segoe UI", "Segoe UI Variable", system-ui, sans-serif' },
  { value: 'arial', label: 'Arial', stack: 'Arial, "Helvetica Neue", Helvetica, sans-serif' },
  { value: 'calibri', label: 'Calibri', stack: 'Calibri, Carlito, "Segoe UI", sans-serif' },
  { value: 'verdana', label: 'Verdana', stack: 'Verdana, Geneva, sans-serif' },
  { value: 'tahoma', label: 'Tahoma', stack: 'Tahoma, Geneva, sans-serif' },
  { value: 'trebuchet', label: 'Trebuchet MS', stack: '"Trebuchet MS", "Lucida Grande", sans-serif' },
  { value: 'georgia', label: 'Georgia (serif)', stack: 'Georgia, "Times New Roman", serif' },
  { value: 'times', label: 'Times New Roman (serif)', stack: '"Times New Roman", Times, serif' },
  { value: 'mono', label: 'Monospace', stack: 'ui-monospace, Consolas, "Cascadia Mono", Menlo, monospace' },
];

export const APP_FONT_SCALES = [
  { value: 0.875, label: 'Small (87.5%)' },
  { value: 0.9375, label: 'Compact (93.75%)' },
  { value: 1, label: 'Default (100%)' },
  { value: 1.0625, label: 'Comfortable (106%)' },
  { value: 1.125, label: 'Large (112.5%)' },
  { value: 1.25, label: 'Extra large (125%)' },
];

export const DASHBOARD_FONT_SCALES = [
  { value: 0.875, label: 'Small (87.5%)' },
  { value: 1, label: 'Default (100%)' },
  { value: 1.125, label: 'Large (112.5%)' },
  { value: 1.25, label: 'Extra large (125%)' },
  { value: 1.5, label: 'Presentation (150%)' },
];

export const WIDGET_TEXT_SCALES = [
  { value: 0.75, label: 'Smaller (75%)' },
  { value: 0.875, label: 'Small (87.5%)' },
  { value: 1, label: 'Default (100%)' },
  { value: 1.25, label: 'Large (125%)' },
  { value: 1.5, label: 'Larger (150%)' },
  { value: 2, label: 'Huge (200%)' },
];

export const DEFAULT_FONT_FAMILY = 'system';

export function fontStack(key) {
  return (FONT_FAMILIES.find((f) => f.value === key) || FONT_FAMILIES[0]).stack;
}

export function isKnownFont(key) {
  return FONT_FAMILIES.some((f) => f.value === key);
}

export function clampScale(value, min = 0.75, max = 2, fallback = 1) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Inline style for a dashboard wrapper; pair with the `dash-typography` class from index.css. */
export function dashboardTypographyStyle(typography = {}) {
  const style = { '--dash-font-scale': String(clampScale(typography?.fontScale, 0.75, 1.5)) };
  if (typography?.fontFamily && isKnownFont(typography.fontFamily)) {
    style.fontFamily = fontStack(typography.fontFamily);
  }
  return style;
}

/** Turns a numeric scale list into Select options (Select values are strings). */
export function scaleOptions(list) {
  return list.map((o) => ({ value: String(o.value), label: o.label }));
}
