import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  actions,
}: {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap items-center gap-1 text-xs text-[var(--text-secondary)]">
            {breadcrumbs.map((bc, idx) => (
              <span key={bc.label} className="inline-flex items-center gap-1">
                {idx > 0 && <ChevronRight className="h-3 w-3 opacity-60" />}
                {bc.to ? (
                  <Link to={bc.to} className="hover:text-[var(--primary)] transition-colors">
                    {bc.label}
                  </Link>
                ) : (
                  <span className="text-[var(--text-primary)] font-medium">{bc.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] truncate">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          {actions}
        </div>
      )}
    </div>
  );
}
