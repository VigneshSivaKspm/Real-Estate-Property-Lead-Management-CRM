import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { ROLE_LABELS } from '@/config/constants';
import {
  clearAllDatabaseTables,
  db,
  exportFullBackup,
  restoreFullBackup,
} from '@/database/db';
import { seedDemoDatabase } from '@/database/seed';
import { useAppStore, type ThemeMode } from '@/stores/appStore';
import type { RoleName } from '@/types/models';
import { downloadBlob, nowISO } from '@/utils/format';

export function SettingsPage({ section = 'business' }: { section?: string }) {
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const tableDensity = useAppStore((s) => s.tableDensity);
  const setTableDensity = useAppStore((s) => s.setTableDensity);
  const activeRole = useAppStore((s) => s.activeRole);
  const setActiveRole = useAppStore((s) => s.setActiveRole);

  const profile = useLiveQuery(() => db.businessProfile.get('default'), []);
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const [bizName, setBizName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');

  const handleSaveBusiness = async () => {
    if (!profile) return;
    await db.businessProfile.update('default', {
      businessName: bizName || profile.businessName,
      phone: phone || profile.phone,
      email: email || profile.email,
      updatedAt: nowISO(),
    });
    toast.success('Business profile updated — printable PDFs will use new details');
  };

  const handleBackup = async () => {
    const payload = await exportFullBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `leo-real-estate-crm-backup-${new Date().toISOString().slice(0, 10)}.json`);
    toast.success('Complete JSON backup exported');
  };

  const handleRestore = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const counts = await restoreFullBackup(parsed);
      const total = Object.values(counts).reduce((s, n) => s + n, 0);
      toast.success(`Backup restored successfully (${total} total records)`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to restore backup');
    }
  };

  const handleResetDemo = async () => {
    if (resetConfirm.trim().toUpperCase() !== 'RESET') {
      toast.error('Please type RESET to confirm demo reset');
      return;
    }
    await clearAllDatabaseTables();
    await seedDemoDatabase();
    setResetConfirm('');
    toast.success('Demo database reset and re-seeded cleanly');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Settings & Administration"
        subtitle={`Manage business profile, branches, appearance, demo roles, backup/restore & data reset (${section})`}
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Settings' }]}
      />

      {/* Business Profile */}
      <div className="crm-card p-5">
        <h2 className="text-sm font-bold mb-3">Business Profile</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="crm-label">Business Name</label>
            <input
              defaultValue={profile?.businessName}
              onChange={(e) => setBizName(e.target.value)}
              className="crm-input"
            />
          </div>
          <div>
            <label className="crm-label">Contact Phone</label>
            <input
              defaultValue={profile?.phone}
              onChange={(e) => setPhone(e.target.value)}
              className="crm-input"
            />
          </div>
          <div>
            <label className="crm-label">Official Email</label>
            <input
              defaultValue={profile?.email}
              onChange={(e) => setEmail(e.target.value)}
              className="crm-input"
            />
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <button type="button" onClick={handleSaveBusiness} className="crm-btn crm-btn-primary">
            <Save className="h-3.5 w-3.5" /> Save Profile
          </button>
        </div>
      </div>

      {/* Branches */}
      <div className="crm-card p-5">
        <h2 className="text-sm font-bold mb-3">Branches ({branches.length})</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {branches.map((b) => (
            <div key={b.id} className="rounded-lg border border-[var(--border)] p-3 text-xs">
              <div className="font-bold">{b.name} ({b.code})</div>
              <div className="text-[var(--text-secondary)] mt-0.5">{b.city} • {b.phone}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Appearance & Role Simulation */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="crm-card p-5 space-y-3">
          <h2 className="text-sm font-bold">Appearance</h2>
          <div className="flex flex-wrap gap-2">
            {(['light', 'dark', 'system'] as ThemeMode[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`crm-btn capitalize ${theme === t ? 'crm-btn-primary' : 'crm-btn-secondary'}`}
              >
                {t} Theme
              </button>
            ))}
          </div>
          <div className="pt-2 flex flex-wrap gap-2">
            {(['compact', 'comfortable'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setTableDensity(d)}
                className={`crm-btn capitalize ${tableDensity === d ? 'crm-btn-accent' : 'crm-btn-secondary'}`}
              >
                {d} Table Density
              </button>
            ))}
          </div>
        </div>

        <div className="crm-card p-5 space-y-3">
          <h2 className="text-sm font-bold">Demo Role Switching (Simulated Permissions)</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Frontend-only role simulation for demonstration. Not production-grade security.
          </p>
          <select
            value={activeRole}
            onChange={(e) => {
              setActiveRole(e.target.value as RoleName);
              toast.success(`Switched demo role to ${ROLE_LABELS[e.target.value as RoleName]}`);
            }}
            className="crm-input"
          >
            {(Object.keys(ROLE_LABELS) as RoleName[]).map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Backup, Restore & Reset */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="crm-card p-5 space-y-3">
          <h2 className="text-sm font-bold">Backup &amp; Restore (IndexedDB JSON)</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Export all CRM records to a JSON file or restore from a previous backup.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleBackup} className="crm-btn crm-btn-primary">
              <Download className="h-3.5 w-3.5" /> Export Full Backup
            </button>
            <label className="crm-btn crm-btn-secondary cursor-pointer">
              <Upload className="h-3.5 w-3.5" /> Restore JSON Backup
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleRestore(f);
                }}
              />
            </label>
          </div>
        </div>

        <div className="crm-card p-5 space-y-3 border-[var(--danger)]/30">
          <h2 className="text-sm font-bold text-[var(--danger)]">Reset Demo Data</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Type <strong>RESET</strong> to wipe browser IndexedDB storage and re-seed fresh demo records.
          </p>
          <div className="flex gap-2">
            <input
              value={resetConfirm}
              onChange={(e) => setResetConfirm(e.target.value)}
              placeholder="Type RESET to confirm"
              className="crm-input"
            />
            <button type="button" onClick={handleResetDemo} className="crm-btn crm-btn-danger">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
