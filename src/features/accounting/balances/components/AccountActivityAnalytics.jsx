import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { FitText } from '../../../../shared/components/ui/FitText.jsx';
import { ROUTES } from '../../../../app/constants/routes.js';
import { APP_LOCALE, formatDate } from '../../../../shared/utils/formatDate.js';
import { formatMoney } from '../../../../shared/utils/formatMoney.js';

// Checked for contrast and colour-blind separation on the light and the dark surface.
const DEBIT = '#0088C3';
const CREDIT = '#b45309';
const PERIOD = { day: 'day', week: 'week', month: 'month', year: 'year' };

function Stat({ label, value, helper }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <FitText className="mt-1 font-semibold text-slate-900" size="xl">{value}</FitText>
      <div className="mt-1 text-xs text-slate-500">{helper}</div>
    </div>
  );
}

/** A round number at or above the largest bar, so the axis reads 0, half, full. */
function axisTop(max) {
  if (!(max > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 6, 8, 10].map((step) => step * power).find((step) => step >= max) ?? max;
}

function Swatch({ color, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
      <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} />{children}
    </span>
  );
}

function MovementChart({ series }) {
  const [active, setActive] = useState(null);
  const top = axisTop(Math.max(0, ...series.flatMap((point) => [Number(point.debit), Number(point.credit)])));
  const compact = new Intl.NumberFormat(APP_LOCALE, { notation: 'compact', maximumFractionDigits: 1 });
  const shown = active === null ? null : series[active];
  const onLeft = active < series.length / 2;
  const everyNth = Math.ceil(series.length / 8);
  const bar = (value, color) => (
    <span className="w-2/5 max-w-5 rounded-t" style={{ height: `${(Number(value) / top) * 100}%`, minHeight: Number(value) ? 2 : 0, backgroundColor: color }} />
  );

  return (
    <div className="flex gap-2">
      <div className="relative h-56 w-10 shrink-0 text-right text-[11px] tabular-nums text-slate-500" aria-hidden="true">
        {[1, 0.5, 0].map((part) => <span key={part} className="absolute right-0 translate-y-1/2" style={{ bottom: `${part * 100}%` }}>{compact.format(top * part)}</span>)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-56">
          {[1, 0.5, 0].map((part) => <span key={part} className="absolute inset-x-0 border-t border-slate-200" style={{ bottom: `${part * 100}%` }} />)}
          <div className="relative flex h-full">
            {series.map((point, index) => (
              <div
                key={point.start}
                role="img"
                tabIndex={0}
                aria-label={`${point.title}: debits ${formatMoney(point.debit)}, credits ${formatMoney(point.credit)}`}
                className="relative flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 rounded outline-none hover:bg-slate-900/5 focus-visible:bg-slate-900/5"
                onMouseEnter={() => setActive(index)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
              >
                {bar(point.debit, DEBIT)}{bar(point.credit, CREDIT)}
              </div>
            ))}
          </div>
          {shown ? (
            <div
              className="pointer-events-none absolute top-0 z-20 whitespace-nowrap rounded-xl bg-slate-900 px-3 py-2 text-xs text-white shadow-lg ring-1 ring-white/20"
              style={{ [onLeft ? 'left' : 'right']: `clamp(0px, calc(${((onLeft ? active + 1 : series.length - active) / series.length) * 100}% + 4px), calc(100% - 13rem))` }}
            >
              <div className="mb-1 opacity-80">{shown.title}</div>
              {[['Debits', shown.debit, DEBIT], ['Credits', shown.credit, CREDIT]].map(([name, value, color]) => (
                <div key={name} className="flex items-center gap-2">
                  <span className="h-0.5 w-3" style={{ backgroundColor: color }} />
                  <span className="font-semibold">{formatMoney(value)}</span><span className="opacity-80">{name}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div className="mt-2 flex h-4" aria-hidden="true">
          {series.map((point, index) => (
            <span key={point.start} className="relative min-w-0 flex-1 text-[11px] text-slate-500">
              {index % everyNth === 0 ? <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{point.label}</span> : null}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AccountActivityAnalytics({ analytics }) {
  const { debit, credit, net, netSide, lineCount, journalCount, grain, series, largest } = analytics;
  return (
    <section aria-label="Analytics" className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total debits" value={formatMoney(debit)} helper="Added on the debit side" />
        <Stat label="Total credits" value={formatMoney(credit)} helper="Added on the credit side" />
        <Stat label="Net movement" value={formatMoney(net)} helper={netSide ? `More ${netSide}s than ${netSide === 'debit' ? 'credits' : 'debits'}` : 'Debits and credits are equal'} />
        <Stat label="Lines" value={lineCount.toLocaleString(APP_LOCALE)} helper={`From ${journalCount.toLocaleString(APP_LOCALE)} ${journalCount === 1 ? 'journal' : 'journals'}`} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <ContentCard title={`Debits and credits by ${PERIOD[grain]}`} className="min-w-0" actions={<><Swatch color={DEBIT}>Debits</Swatch><Swatch color={CREDIT}>Credits</Swatch></>}>
          <MovementChart series={series} />
        </ContentCard>
        <ContentCard title="Largest amounts" className="min-w-0">
          <ul className="divide-y divide-slate-100">
            {largest.map((line) => {
              const side = Number(line.debit) ? 'Debit' : 'Credit';
              const text = line.description || `Entry ${line.entryNo}`;
              return (
                <li key={line.key} className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    {line.journalId
                      ? <Link className="block truncate text-brand-primary hover:underline" title={text} to={ROUTES.accountingJournalDetail(line.journalId)}>{text}</Link>
                      : <span className="block truncate text-slate-900">{text}</span>}
                    <span className="text-xs text-slate-500">{formatDate(line.day)}</span>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-medium tabular-nums text-slate-900">{formatMoney(side === 'Debit' ? line.debit : line.credit)}</div>
                    <div className="text-xs text-slate-500">{side}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </ContentCard>
      </div>
    </section>
  );
}
