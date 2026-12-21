import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, KeyRound, Layers, Search, Users, Wallet, X } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  route: string;
}

export function GlobalSearchModal() {
  const open = useAppStore((s) => s.searchOpen);
  const setOpen = useAppStore((s) => s.setSearchOpen);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      return;
    }
    const q = query.trim().toLowerCase();
    if (!q) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const [props, projs, leads, custs, bkgs, pays, agts] = await Promise.all([
        db.properties.toArray(),
        db.projects.toArray(),
        db.leads.toArray(),
        db.customers.toArray(),
        db.bookings.toArray(),
        db.payments.toArray(),
        db.agents.toArray(),
      ]);
      if (cancelled) return;
      const items: SearchResult[] = [];
      props
        .filter((p) => p.title.toLowerCase().includes(q) || p.refNo.toLowerCase().includes(q) || p.city.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((p) => items.push({ id: p.id, group: 'Properties', title: p.title, subtitle: `${p.refNo} • ${p.city} • ${p.status}`, route: `/properties/${p.id}` }));
      projs
        .filter((p) => p.name.toLowerCase().includes(q) || p.refNo.toLowerCase().includes(q) || p.city.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((p) => items.push({ id: p.id, group: 'Projects', title: p.name, subtitle: `${p.refNo} • ${p.city}`, route: `/projects/${p.id}` }));
      leads
        .filter((l) => l.fullName.toLowerCase().includes(q) || l.refNo.toLowerCase().includes(q) || l.phone.includes(q))
        .slice(0, 5)
        .forEach((l) => items.push({ id: l.id, group: 'Leads', title: l.fullName, subtitle: `${l.refNo} • ${l.phone} • ${l.stage}`, route: `/leads/${l.id}` }));
      custs
        .filter((c) => c.fullName.toLowerCase().includes(q) || c.refNo.toLowerCase().includes(q) || c.phone.includes(q))
        .slice(0, 4)
        .forEach((c) => items.push({ id: c.id, group: 'Customers', title: c.fullName, subtitle: `${c.refNo} • ${c.phone}`, route: `/customers/${c.id}` }));
      bkgs
        .filter((b) => b.refNo.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((b) => items.push({ id: b.id, group: 'Bookings', title: b.refNo, subtitle: `Status: ${b.status}`, route: `/bookings/${b.id}` }));
      pays
        .filter((p) => p.refNo.toLowerCase().includes(q) || p.receiptNo.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((p) => items.push({ id: p.id, group: 'Payments', title: p.receiptNo, subtitle: `${p.refNo} • ${p.status}`, route: '/finance/payments' }));
      agts
        .filter((a) => a.name.toLowerCase().includes(q) || a.refNo.toLowerCase().includes(q) || a.phone.includes(q))
        .slice(0, 3)
        .forEach((a) => items.push({ id: a.id, group: 'Agents', title: a.name, subtitle: `${a.refNo} • ${a.territory}`, route: '/agents' }));

      setResults(items);
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  if (!open) return null;

  const iconFor = (group: string) => {
    if (group === 'Properties') return Building2;
    if (group === 'Projects') return Layers;
    if (group === 'Bookings') return KeyRound;
    if (group === 'Payments') return Wallet;
    return Users;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-16 px-4 backdrop-blur-[1px]"
      onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-secondary)]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search properties, projects, leads, customers, bookings, receipts, agents..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-2">
          {!query.trim() ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              Type a name, reference number (e.g. PROP-2026-0001, LEAD-2026-0001, BKG-2026-0001), city, or phone number.
            </div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              No records matched "{query}".
            </div>
          ) : (
            results.map((r) => {
              const Icon = iconFor(r.group);
              return (
                <button
                  key={`${r.group}-${r.id}`}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate(r.route);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-[var(--surface-muted)] transition-colors"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-muted)] text-[var(--primary)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {r.title}
                    </div>
                    <div className="truncate text-[11px] text-[var(--text-secondary)]">
                      {r.subtitle}
                    </div>
                  </div>
                  <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                    {r.group}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
