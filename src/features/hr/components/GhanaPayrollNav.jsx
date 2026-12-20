import React from 'react';
import { NavLink } from 'react-router-dom';
import clsx from 'clsx';
import { FileText, PiggyBank, Send, UserMinus, Wallet } from 'lucide-react';
import { ROUTES } from '../../../app/constants/routes.js';

const tabs = [
  { to: ROUTES.hrPayrollGhana, label: 'Ghana Payroll', end: true, icon: Wallet },
  { to: ROUTES.hrPayrollGhanaReturns, label: 'PAYE Returns', icon: FileText },
  { to: ROUTES.hrPayrollGhanaPensions, label: 'SSNIT / Tier 2', icon: PiggyBank },
  { to: ROUTES.hrPayrollGhanaDisengaged, label: 'Disengaged Employees', icon: UserMinus },
  { to: ROUTES.hrPayrollGhanaRemittances, label: 'Remittances', icon: Send },
];

export function GhanaPayrollNav() {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border-subtle bg-white/80 p-1 shadow-sm">
      <nav className="flex min-w-max gap-1" aria-label="Ghana payroll sections">
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end} className={({ isActive }) => clsx(
            'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition',
            isActive ? 'bg-brand-primary/10 text-brand-deep ring-1 ring-brand-primary/20' : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900',
          )}><tab.icon className="h-4 w-4 shrink-0" aria-hidden="true" />{tab.label}</NavLink>
        ))}
      </nav>
    </div>
  );
}
