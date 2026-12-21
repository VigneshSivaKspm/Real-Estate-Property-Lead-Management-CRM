import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { BRANDING } from '@/config/branding';
import { GlobalSearchModal } from './GlobalSearchModal';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

class RouteErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI Error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="m-6 rounded-xl border border-[var(--danger)]/30 bg-[var(--surface)] p-6 text-center">
          <h2 className="text-base font-bold text-[var(--danger)]">Something went wrong</h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="crm-btn crm-btn-primary mt-4"
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AppShell() {
  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text-primary)]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 p-3 sm:p-5 max-w-[1600px] w-full mx-auto">
          <RouteErrorBoundary>
            <Outlet />
          </RouteErrorBoundary>
        </main>
        <footer className="border-t border-[var(--border)] bg-[var(--surface)]/60 px-4 py-2 text-[11px] text-[var(--text-secondary)] flex flex-wrap items-center justify-between gap-2 no-print">
          <span>
            {BRANDING.shortName} • Demo Environment (Browser Storage / IndexedDB)
          </span>
          <span>
            Crafted By{' '}
            <a
              href={BRANDING.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="leo-credit-gradient hover:underline"
            >
              {BRANDING.companyName}
            </a>
          </span>
        </footer>
      </div>
      <GlobalSearchModal />
    </div>
  );
}
