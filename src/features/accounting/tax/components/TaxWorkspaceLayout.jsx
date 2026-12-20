import React, { useMemo } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronRight, ReceiptText } from 'lucide-react';
import clsx from 'clsx';

import { Badge } from '../../../../shared/components/ui/Badge.jsx';
import { usePermissions } from '../../../../shared/hooks/usePermissions.js';
import {
  TAX_PRIMARY_NAV,
  TAX_SECONDARY_NAV,
  TAX_SECTION_META,
  taxSectionForPath,
} from '../tax.navigation.js';

function allowed(item, ability) {
  if (item.all?.length && !item.all.every((permission) => ability.can(permission))) return false;
  if (item.any?.length && !ability.hasAny(item.any)) return false;
  return true;
}

function PrimaryNavigation({ items }) {
  return (
    <nav aria-label="Tax workspace" className="flex gap-2 overflow-x-auto p-1 xl:flex-col xl:overflow-visible">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.key}
            to={item.to}
            end={item.end}
            className={({ isActive }) => clsx(
              'group flex min-w-max items-center gap-3 rounded-xl px-3 py-2.5 transition xl:min-w-0',
              isActive
                ? 'bg-slate-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
            )}
          >
            {({ isActive }) => (
              <>
                <span className={clsx(
                  'grid h-8 w-8 shrink-0 place-items-center rounded-lg transition',
                  isActive ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-white',
                )}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 xl:flex-1">
                  <span className="block text-sm font-semibold">{item.label}</span>
                  <span className={clsx('hidden truncate text-xs xl:block', isActive ? 'text-slate-300' : 'text-slate-400')}>
                    {item.description}
                  </span>
                </span>
                <ChevronRight className={clsx('hidden h-4 w-4 xl:block', isActive ? 'text-slate-400' : 'text-slate-300')} />
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

function SecondaryNavigation({ items = [] }) {
  if (!items.length) return null;
  return (
    <div className="mb-5 overflow-x-auto border-b border-slate-200">
      <nav aria-label="Tax section" className="flex min-w-max gap-6">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => clsx(
              '-mb-px inline-flex items-center gap-1.5 border-b-2 px-0.5 pb-3 pt-1 text-sm font-semibold transition',
              isActive
                ? 'border-brand-primary text-brand-deep'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900',
            )}
          >
            {item.icon ? <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function TaxWorkspaceLayout() {
  const location = useLocation();
  const ability = usePermissions();
  const section = taxSectionForPath(location.pathname);
  const sectionMeta = TAX_SECTION_META[section] ?? TAX_SECTION_META.overview;
  const primary = useMemo(() => TAX_PRIMARY_NAV.filter((item) => allowed(item, ability)), [ability]);
  const secondary = useMemo(() => (TAX_SECONDARY_NAV[section] ?? []).filter((item) => allowed(item, ability)), [section, ability]);

  return (
    <div className="space-y-5 pb-8">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 lg:flex-row lg:items-center lg:justify-between lg:px-6">
          <div className="flex min-w-0 items-start gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-primary/10 text-brand-deep ring-1 ring-brand-primary/15">
              <ReceiptText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-950">Taxes</h1>
                <Badge tone="muted">Ghana · GRA</Badge>
              </div>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                One workspace for tax operations, statutory compliance, fiscalization, reconciliation and configuration.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Taxes</span>
            <ChevronRight className="h-4 w-4 text-slate-300" />
            <span className="font-semibold text-slate-900">{sectionMeta.label}</span>
          </div>
        </div>

        <div className="grid xl:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="border-b border-slate-100 bg-slate-50/70 p-3 xl:border-b-0 xl:border-r xl:p-4">
            <PrimaryNavigation items={primary} />
          </aside>

          <main className="min-w-0 p-4 sm:p-5 lg:p-6">
            <SecondaryNavigation items={secondary} />
            <Outlet />
          </main>
        </div>
      </section>
    </div>
  );
}
