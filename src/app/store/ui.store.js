import { create } from 'zustand';

import { clampScale, DEFAULT_FONT_FAMILY, isKnownFont } from '../../shared/styles/typography.js';

const STORAGE_KEY = 'aptbooks.ui.v1';

export const uiStore = create((set, get) => ({
  sidebarOpen: true,
  theme: 'light',
  fontFamily: DEFAULT_FONT_FAMILY,
  fontScale: 1,

  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleSidebar: () => set({ sidebarOpen: !get().sidebarOpen }),
  setTheme: (theme) => set({ theme }),
  setFontFamily: (fontFamily) => set({ fontFamily: isKnownFont(fontFamily) ? fontFamily : DEFAULT_FONT_FAMILY }),
  setFontScale: (fontScale) => set({ fontScale: clampScale(fontScale, 0.75, 1.5) }),
  resetTypography: () => set({ fontFamily: DEFAULT_FONT_FAMILY, fontScale: 1 }),

  hydrate: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      set({
        sidebarOpen: parsed.sidebarOpen ?? true,
        theme: parsed.theme ?? 'light',
        fontFamily: isKnownFont(parsed.fontFamily) ? parsed.fontFamily : DEFAULT_FONT_FAMILY,
        fontScale: clampScale(parsed.fontScale, 0.75, 1.5)
      });
    } catch {
      // ignore
    }
  },

  persist: () => {
    const s = get();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ sidebarOpen: s.sidebarOpen, theme: s.theme, fontFamily: s.fontFamily, fontScale: s.fontScale })
    );
  }
}));

uiStore.subscribe(() => {
  try {
    uiStore.getState().persist();
  } catch {
    // ignore
  }
});
