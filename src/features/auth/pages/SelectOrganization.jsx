import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Building2, Check, ChevronRight, LogOut, RefreshCw } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { useAuth } from '../../../shared/hooks/useAuth.js';
import { useOrg } from '../../../shared/hooks/useOrg.js';
import { authStore } from '../../../app/store/auth.store.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { normalizeError } from '../../../shared/api/errors.js';
import { useToast } from '../../../shared/components/ui/Toast.jsx';

const SEARCH_THRESHOLD = 6;

// Shown right after sign-in. Users with one organization pass straight through;
// users with several pick one here. The backend signs in to the last-used
// organization, so that one is listed first and marked "Last used".
export default function SelectOrganization() {
  const { user, logout } = useAuth();
  const { orgsQuery, switchOrganization } = useOrg();
  const nav = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const from = location.state?.from ?? ROUTES.dashboard;
  const organizations = useMemo(() => orgsQuery.data?.organizations ?? [], [orgsQuery.data]);
  const [filter, setFilter] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return organizations;
    return organizations.filter((org) => String(org.name ?? '').toLowerCase().includes(q));
  }, [organizations, filter]);

  function enter() {
    authStore.getState().setOrgChoicePending(false);
    nav(from, { replace: true });
  }

  async function choose(org) {
    setBusyId(org.id);
    setError(null);
    try {
      if (!org.is_current) await switchOrganization(org.id);
      enter();
    } catch (e) {
      const ne = normalizeError(e);
      setError(ne);
      toast.error(ne.message || 'Could not open that organization.');
    } finally {
      setBusyId(null);
    }
  }

  // Nothing to choose: go straight in.
  const singleOrg = orgsQuery.isSuccess && organizations.length <= 1;
  useEffect(() => {
    if (singleOrg) enter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [singleOrg]);
  if (singleOrg) return null;

  return (
    <AuthLayout
      title="Choose an organization"
      subtitle={user?.email ? `Signed in as ${user.email}. Pick the organization to work in.` : 'Pick the organization to work in.'}
    >
      {orgsQuery.isLoading ? (
        <div className="space-y-2" aria-busy="true">
          {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
        </div>
      ) : orgsQuery.isError ? (
        <div className="space-y-3">
          <div className="text-sm text-red-600">{normalizeError(orgsQuery.error).message || 'Could not load your organizations.'}</div>
          <div className="flex gap-2">
            <Button variant="outline" leftIcon={RefreshCw} onClick={() => orgsQuery.refetch()}>Try again</Button>
            <Button leftIcon={ChevronRight} onClick={enter}>Continue</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {organizations.length > SEARCH_THRESHOLD ? (
            <Input label="Search organizations" type="search" value={filter} onChange={(e) => setFilter(e.target.value)} autoFocus />
          ) : null}

          <ul className="max-h-[22rem] space-y-2 overflow-y-auto" role="list">
            {visible.map((org) => {
              const busy = busyId === org.id;
              return (
                <li key={org.id}>
                  <button
                    type="button"
                    onClick={() => choose(org)}
                    disabled={Boolean(busyId)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                      org.is_current ? 'border-brand-light bg-brand-primary/5' : 'border-slate-200 bg-white hover:border-brand-light hover:bg-slate-50'
                    } ${busyId && !busy ? 'opacity-50' : ''} disabled:cursor-not-allowed`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-deep">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-slate-900">{org.name}</span>
                        {org.is_current ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-primary/10 px-2 py-0.5 text-[11px] font-medium text-brand-deep">
                            <Check className="h-3 w-3" aria-hidden="true" /> Last used
                          </span>
                        ) : null}
                      </span>
                      {org.base_currency_code ? <span className="mt-0.5 block text-xs text-slate-500">Base currency {org.base_currency_code}</span> : null}
                    </span>
                    {busy ? (
                      <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-slate-400" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    )}
                  </button>
                </li>
              );
            })}
            {!visible.length ? <li className="py-6 text-center text-sm text-slate-500">No organization matches "{filter}".</li> : null}
          </ul>

          {error ? <div className="text-sm text-red-600">{error.message}</div> : null}
          <p className="text-xs text-slate-500">You can switch organizations at any time from the menu at the top of the app.</p>
        </div>
      )}

      <div className="mt-5 border-t border-slate-100 pt-4">
        <button type="button" onClick={() => logout()} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-primary">
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" /> Sign in with a different account
        </button>
      </div>
    </AuthLayout>
  );
}
