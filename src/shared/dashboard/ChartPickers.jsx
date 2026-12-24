import React from 'react';
import { Check } from 'lucide-react';
import { CHART_PALETTES, chartTypeMeta } from './chartStyles.js';

function choiceClass(active) {
  return `rounded-lg border text-xs transition ${active ? 'border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary/30' : 'border-slate-200 bg-white hover:border-slate-300'}`;
}

/** Icon buttons for the chart types a metric allows. */
export function ChartTypePicker({ options = [], value, onChange, size = 'md' }) {
  if (!options.length) return null;
  return (
    <div className={`grid gap-1.5 ${size === 'sm' ? 'grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))]' : 'grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))]'}`} role="radiogroup" aria-label="Chart type">
      {options.map((opt) => {
        const meta = chartTypeMeta(opt);
        const Icon = meta.icon;
        const active = value === opt;
        return (
          <button key={opt} type="button" role="radio" aria-checked={active} onClick={() => onChange?.(opt)} className={`${choiceClass(active)} flex flex-col items-center gap-1 px-2 ${size === 'sm' ? 'py-1.5' : 'py-2'}`}>
            <Icon className={`h-4 w-4 ${active ? 'text-brand-primary' : 'text-slate-500'}`} />
            <span className={active ? 'font-semibold text-slate-900' : 'text-slate-600'}>{meta.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Colour set and value-label choices. value: { palette?, showValues? }.
 * With allowInherit, an empty choice means "use the dashboard's setting".
 */
export function ChartStylePicker({ value = {}, onChange, allowInherit = false }) {
  const palette = value?.palette || '';
  const showValues = value?.showValues;
  function update(patch) {
    const next = { ...(value || {}), ...patch };
    if (!next.palette) delete next.palette;
    if (next.showValues === undefined || next.showValues === null) delete next.showValues;
    onChange?.(next);
  }
  const palettes = allowInherit ? [{ value: '', label: 'Dashboard default', colors: [] }, ...CHART_PALETTES] : CHART_PALETTES;
  const valueChoices = allowInherit
    ? [{ v: undefined, label: 'Dashboard default' }, { v: true, label: 'Show' }, { v: false, label: 'Hide' }]
    : [{ v: true, label: 'Show' }, { v: false, label: 'Hide' }];
  const currentValues = allowInherit ? showValues : showValues !== false;
  return (
    <div className="space-y-3">
      <div>
        <span className="mb-1.5 block text-xs font-medium text-slate-600">Colours</span>
        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Chart colours">
          {palettes.map((p) => {
            const active = (allowInherit ? palette : palette || 'brand') === p.value;
            return (
              <button key={p.value || 'inherit'} type="button" role="radio" aria-checked={active} onClick={() => update({ palette: p.value })} className={`${choiceClass(active)} flex items-center justify-between gap-2 px-2 py-1.5`}>
                <span className="flex min-w-0 items-center gap-1.5">
                  {p.colors.length ? <span className="flex shrink-0">{p.colors.slice(0, 5).map((c) => <span key={c} className="-ml-0.5 h-3 w-3 rounded-full border border-white first:ml-0" style={{ background: c }} />)}</span> : null}
                  <span className="truncate text-slate-700">{p.label}</span>
                </span>
                {active ? <Check className="h-3.5 w-3.5 shrink-0 text-brand-primary" /> : null}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-medium text-slate-600">Value labels on charts</span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Value labels">
          {valueChoices.map((c) => {
            const active = currentValues === c.v;
            return (
              <button key={String(c.v)} type="button" role="radio" aria-checked={active} onClick={() => update({ showValues: c.v })} className={`${choiceClass(active)} px-2.5 py-1`}>
                {c.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
