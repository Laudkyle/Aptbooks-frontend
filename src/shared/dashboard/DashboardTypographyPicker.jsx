import React from 'react';
import { Check } from 'lucide-react';
import { DASHBOARD_FONT_SCALES, FONT_FAMILIES } from '../styles/typography.js';

/**
 * Button-based font and text size picker for dashboards. Every option is visible
 * (no native dropdown), and each font button is drawn in its own typeface.
 * value: { fontFamily?, fontScale? }; onChange receives the next value object.
 */
export function DashboardTypographyPicker({ value = {}, onChange, columns = 2 }) {
  const fontFamily = value?.fontFamily || '';
  const fontScale = Number(value?.fontScale || 1);
  const fonts = [{ value: '', label: 'Same as app', stack: undefined }, ...FONT_FAMILIES];
  function update(patch) {
    const next = { ...(value || {}), ...patch };
    if (!next.fontFamily) delete next.fontFamily;
    if (!next.fontScale || Number(next.fontScale) === 1) delete next.fontScale;
    onChange?.(next);
  }
  return (
    <div className="space-y-3">
      <div>
        <span className="mb-1.5 block text-xs font-medium text-slate-600">Font</span>
        <div className={`grid gap-1.5 ${columns === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'}`} role="radiogroup" aria-label="Dashboard font">
          {fonts.map((f) => {
            const active = fontFamily === f.value;
            return (
              <button
                key={f.value || 'inherit'}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => update({ fontFamily: f.value })}
                className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-left text-xs transition ${active ? 'border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary/30' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                style={f.stack ? { fontFamily: f.stack } : undefined}
              >
                <span className="truncate text-slate-800">{f.label}</span>
                {active ? <Check className="h-3.5 w-3.5 shrink-0 text-brand-primary" /> : null}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-medium text-slate-600">Text size</span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Dashboard text size">
          {DASHBOARD_FONT_SCALES.map((o) => {
            const active = fontScale === o.value;
            return (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => update({ fontScale: o.value })}
                className={`rounded-lg border px-2 py-1 text-xs transition ${active ? 'border-brand-primary bg-brand-primary text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}`}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
