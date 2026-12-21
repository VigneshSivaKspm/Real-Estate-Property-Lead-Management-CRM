import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { LoadingScreen } from '@/components/layout/LoadingScreen';
import { detectAndExpireReservations } from '@/database/db';
import { ensureDatabaseSeeded } from '@/database/seed';
import { applyThemeToDOM, useAppStore } from '@/stores/appStore';
import { router } from './router';

export function App() {
  const theme = useAppStore((s) => s.theme);
  const dbReady = useAppStore((s) => s.dbReady);
  const setDbReady = useAppStore((s) => s.setDbReady);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    applyThemeToDOM(theme);
  }, [theme]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await ensureDatabaseSeeded();
        await detectAndExpireReservations();
        if (mounted) setDbReady(true);
      } catch (err) {
        console.error('Database init error:', err);
        if (mounted) setError(err instanceof Error ? err.message : 'Failed to initialize IndexedDB');
      }
    })();
    return () => {
      mounted = false;
    };
  }, [setDbReady]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center bg-[var(--bg)] text-[var(--text-primary)]">
        <h1 className="text-lg font-bold text-[var(--danger)]">Local Database Error</h1>
        <p className="mt-2 text-xs text-[var(--text-secondary)] max-w-md">{error}</p>
        <button type="button" onClick={() => window.location.reload()} className="crm-btn crm-btn-primary mt-4">
          Reload Application
        </button>
      </div>
    );
  }

  if (!dbReady) {
    return <LoadingScreen message="Preparing LEO Real Estate CRM workspace..." />;
  }

  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="bottom-right" richColors closeButton />
    </>
  );
}

export default App;
