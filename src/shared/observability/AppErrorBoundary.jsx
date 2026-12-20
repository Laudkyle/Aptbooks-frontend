import React from 'react';
import { clientLogger } from '../utils/clientLogger.js';
import { RefreshCw } from 'lucide-react';

export class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    clientLogger.error('Unhandled React render error', error, {
      componentStack: String(info?.componentStack || '').slice(0, 4000),
    });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
        <div className="mx-auto mt-16 max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold">AptBooks could not display this page</h1>
          <p className="mt-2 text-sm text-slate-600">
            This display error does not by itself indicate whether a prior action succeeded. Reload the application and verify the affected record before retrying. If the problem continues, contact support and include the time it occurred.
          </p>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 mt-5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
            onClick={() => globalThis.location.reload()}
          >
            <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" /> Reload AptBooks
          </button>
        </div>
      </main>
    );
  }
}
