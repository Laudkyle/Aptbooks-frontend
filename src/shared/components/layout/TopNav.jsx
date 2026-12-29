import React, { Suspense, lazy } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Search, Menu, Moon, Sun } from 'lucide-react';
import { ROUTES } from '../../../app/constants/routes.js';
import { uiStore } from '../../../app/store/ui.store.js';
import { useAuth } from '../../hooks/useAuth.js';
import { Button } from '../ui/Button.jsx';
import { OrgSwitcher } from '../../../features/foundation/organizations/components/OrgSwitcher.jsx';
import { TopSearch } from './TopSearch.jsx';

const PageTutorialButton = lazy(() => import('../../tutorials/PageTutorialButton.jsx'));

export function TopNav() {
  const { user, logout } = useAuth();
  const toggleSidebar = uiStore((s) => s.toggleSidebar);
  const theme = uiStore((s) => s.theme);
  const setTheme = uiStore((s) => s.setTheme);
  const navigate = useNavigate();

  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-1 backdrop-blur supports-[backdrop-filter]:bg-white/70">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <Button variant="subtle" size="sm" onClick={toggleSidebar} aria-label="Toggle sidebar">
            <Menu className="h-4 w-4" />
          </Button>
          <Link to={ROUTES.dashboard} className="text-sm font-semibold text-brand-deep">
            AptBooks
          </Link>
        </div>

        <div className="hidden min-w-0 flex-1 px-4 md:block">
          <TopSearch />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Suspense fallback={null}><PageTutorialButton /></Suspense>
          <OrgSwitcher />
          <Button
            variant="subtle"
            size="sm"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button variant="subtle" size="sm" onClick={() => navigate(ROUTES.search)} title="Search" className="md:hidden">
            <Search className="h-4 w-4" />
          </Button>
          <Link to={ROUTES.me} title={user?.email} aria-label="My profile" className="group flex items-center gap-2 rounded-xl border border-border-subtle bg-white/60 px-3 py-1.5 text-sm text-slate-700 shadow-sm transition hover:bg-white">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-primary/15 text-xs font-semibold text-brand-deep">
              {(user?.email ?? 'A').slice(0, 1).toUpperCase()}
            </span>
            <span className="hidden max-w-[220px] truncate 2xl:inline">{user?.email ?? 'Account'}</span>
          </Link>
          <Button variant="subtle" size="sm" onClick={logout} title="Logout" aria-label="Log out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
