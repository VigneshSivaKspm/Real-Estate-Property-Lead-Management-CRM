import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleName } from '@/types/models';

export type ThemeMode = 'light' | 'dark' | 'system';
export type TableDensity = 'compact' | 'comfortable';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  tableDensity: TableDensity;
  activeBranchId: string; // 'ALL' or branch uuid
  activeUserId: string;
  activeRole: RoleName;
  activeUserName: string;
  searchOpen: boolean;
  quickCreateOpen: boolean;
  quickCreateType: string | null;
  dbReady: boolean;

  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setTableDensity: (density: TableDensity) => void;
  setActiveBranchId: (branchId: string) => void;
  setActiveUser: (user: { id: string; name: string; role: RoleName }) => void;
  setActiveRole: (role: RoleName) => void;
  setSearchOpen: (open: boolean) => void;
  openQuickCreate: (type?: string | null) => void;
  closeQuickCreate: () => void;
  setDbReady: (ready: boolean) => void;
}

export function applyThemeToDOM(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', isDark);
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      tableDensity: 'compact',
      activeBranchId: 'ALL',
      activeUserId: 'emp-001',
      activeRole: 'super_admin',
      activeUserName: 'Arun Prakash',
      searchOpen: false,
      quickCreateOpen: false,
      quickCreateType: null,
      dbReady: false,

      setTheme: (theme) => {
        applyThemeToDOM(theme);
        set({ theme });
      },
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveUser: ({ id, name, role }) =>
        set({ activeUserId: id, activeUserName: name, activeRole: role }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      openQuickCreate: (type = null) => set({ quickCreateOpen: true, quickCreateType: type }),
      closeQuickCreate: () => set({ quickCreateOpen: false, quickCreateType: null }),
      setDbReady: (dbReady) => set({ dbReady }),
    }),
    {
      name: 'leo-crm-preferences',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        tableDensity: state.tableDensity,
        activeBranchId: state.activeBranchId,
        activeUserId: state.activeUserId,
        activeRole: state.activeRole,
        activeUserName: state.activeUserName,
      }),
    }
  )
);
