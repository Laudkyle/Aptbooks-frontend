import React from 'react';
import { Check, RotateCcw, Type } from 'lucide-react';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { uiStore } from '../../../../app/store/ui.store.js';
import { APP_FONT_SCALES, FONT_FAMILIES, fontStack } from '../../../../shared/styles/typography.js';

/** Settings > Appearance: app-wide font family and text size (saved per device, like the theme). */
export function TypographySettingsCard({ toast }) {
  const fontFamily = uiStore((s) => s.fontFamily);
  const fontScale = uiStore((s) => s.fontScale);
  const setFontFamily = uiStore((s) => s.setFontFamily);
  const setFontScale = uiStore((s) => s.setFontScale);
  const resetTypography = uiStore((s) => s.resetTypography);
  const isDefaultTypography = fontFamily === 'system' && Number(fontScale) === 1;

  return (
    <ContentCard
      title="Font and text size"
      subtitle="Set the typeface and text size used across the whole application."
      actions={
        <Button
          variant="outline"
          size="sm"
          leftIcon={RotateCcw}
          disabled={isDefaultTypography}
          onClick={() => { resetTypography(); toast?.success?.('Font settings reset to default.'); }}
        >
          Reset to default
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <div>
            <span className="mb-2 block text-sm font-medium text-slate-700">Font</span>
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Font">
              {FONT_FAMILIES.map((f) => {
                const active = fontFamily === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setFontFamily(f.value)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition ${active ? 'border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary/20' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                    style={{ fontFamily: f.stack }}
                  >
                    <span className="truncate text-slate-800">{f.label}</span>
                    {active ? <Check className="h-4 w-4 shrink-0 text-brand-primary" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <span className="mb-2 block text-sm font-medium text-slate-700">Text size</span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Text size">
              {APP_FONT_SCALES.map((o) => {
                const active = Number(fontScale) === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setFontScale(o.value)}
                    className={`rounded-xl border px-3 py-1.5 text-sm transition ${active ? 'border-brand-primary bg-brand-primary text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Changes apply instantly and are remembered on this device. Dashboards in Analytics can set their own font on top of this.
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface-2 p-5" style={{ fontFamily: fontStack(fontFamily) }}>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Type className="h-4 w-4 text-brand-primary" />
            Preview
          </div>
          <div className="text-2xl font-semibold tracking-tight text-brand-deep">GHS 128,450.00</div>
          <div className="mt-1 text-sm text-slate-700">Revenue for this month, up 12% on last month.</div>
          <div className="mt-1 text-xs text-slate-500">Invoice INV-00231 · Due 31 Dec 2026</div>
        </div>
      </div>
    </ContentCard>
  );
}
