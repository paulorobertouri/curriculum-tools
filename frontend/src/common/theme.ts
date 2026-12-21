export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'curriculum-tools.theme.v1';

export const readTheme = (
  storage: Storage = globalThis.localStorage,
): ThemeMode => {
  const saved = storage.getItem(THEME_STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }

  if (
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }

  return 'light';
};

export const applyTheme = (theme: ThemeMode) => {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.dataset.theme = theme;
};

export const saveTheme = (
  theme: ThemeMode,
  storage: Storage = globalThis.localStorage,
) => {
  storage.setItem(THEME_STORAGE_KEY, theme);
  applyTheme(theme);
};
