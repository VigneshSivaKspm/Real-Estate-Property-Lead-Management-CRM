import { BRANDING } from '@/config/branding';

export function LoadingScreen({ message = 'Initializing local CRM database...' }: { message?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-center">
      <img
        src={BRANDING.logoUrl}
        alt={BRANDING.companyName}
        className="mb-4 h-14 w-14 rounded-xl object-contain bg-white p-1.5 shadow-md"
      />
      <h1 className="font-heading text-lg font-extrabold text-[var(--text-primary)]">
        {BRANDING.productName}
      </h1>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">{BRANDING.productTagline}</p>
      <div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-[var(--border)]">
        <div className="h-full w-2/3 animate-pulse rounded-full bg-[var(--primary)]" />
      </div>
      <p className="mt-2.5 text-xs text-[var(--text-secondary)]">{message}</p>
      <div className="mt-8 text-[11px] text-[var(--text-secondary)]">
        Crafted By{' '}
        <a
          href={BRANDING.websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="leo-credit-gradient"
        >
          {BRANDING.companyName}
        </a>
      </div>
    </div>
  );
}
