import React from 'react';
import { ChevronRight } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import clsx from 'clsx';
import { Badge } from '../ui/Badge.jsx';

export function DomainWorkspaceShell({ title, subtitle, icon: WorkspaceIcon, badge, primary, secondary, sectionLabel }) {
  return (
    <div className="space-y-5 pb-8">
      <section className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
        <header className="relative overflow-hidden border-b border-slate-100 px-5 py-6 lg:px-7">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brand-primary/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-slate-950 text-white shadow-sm"><WorkspaceIcon className="h-5 w-5" /></div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight text-slate-950">{title}</h1>{badge ? <Badge tone="muted">{badge}</Badge> : null}</div>
                <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">{subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500"><span>{title}</span><ChevronRight className="h-4 w-4 text-slate-300"/><span className="font-semibold text-slate-950">{sectionLabel}</span></div>
          </div>
        </header>
        <div className="grid xl:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="border-b border-slate-100 bg-slate-50/80 p-3 xl:border-b-0 xl:border-r xl:p-4">
            <nav className="flex gap-2 overflow-x-auto p-1 xl:flex-col xl:overflow-visible" aria-label={`${title} workspace`}>
              {primary.map((item)=>{const Icon=item.icon;return <NavLink key={item.key} to={item.to} end={item.end} className={({isActive})=>clsx('group flex min-w-max items-center gap-3 rounded-xl px-3 py-2.5 transition xl:min-w-0',isActive?'bg-slate-950 text-white shadow-sm':'text-slate-600 hover:bg-white hover:text-slate-950')}>{({isActive})=><><span className={clsx('grid h-8 w-8 shrink-0 place-items-center rounded-lg',isActive?'bg-white/10':'bg-slate-100 text-slate-500 group-hover:bg-slate-50')}><Icon className="h-4 w-4"/></span><span className="min-w-0 xl:flex-1"><span className="block text-sm font-semibold">{item.label}</span><span className={clsx('hidden truncate text-xs xl:block',isActive?'text-slate-300':'text-slate-400')}>{item.description}</span></span><ChevronRight className="hidden h-4 w-4 text-slate-300 xl:block"/></>}</NavLink>})}
            </nav>
          </aside>
          <main className="min-w-0 p-4 sm:p-5 lg:p-6">
            {secondary?.length ? <div className="mb-5 overflow-x-auto border-b border-slate-200"><nav className="flex min-w-max gap-6">{secondary.map((item)=><NavLink key={item.to} to={item.to} end={item.end} className={({isActive})=>clsx('-mb-px inline-flex items-center gap-1.5 border-b-2 px-0.5 pb-3 pt-1 text-sm font-semibold transition',isActive?'border-brand-primary text-brand-deep':'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900')}>{item.icon?<item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />:null}{item.label}</NavLink>)}</nav></div>:null}
            <Outlet />
          </main>
        </div>
      </section>
    </div>
  );
}
