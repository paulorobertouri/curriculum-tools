import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

import { ThemeMode, applyTheme, readTheme, saveTheme } from '@/common/theme';

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeMode>(() => readTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggle = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    saveTheme(next);
  };

  return (
    <button
      type='button'
      onClick={toggle}
      aria-label={
        theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
      }
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className='status-button touch-target h-10 w-10 justify-center gap-2 p-0 text-slate-950 lg:w-auto lg:px-3 no-print dark:text-white'
    >
      {theme === 'dark' ? (
        <Sun className='h-4 w-4 text-amber-400' />
      ) : (
        <Moon className='h-4 w-4 text-slate-600' />
      )}
      <span className='hidden text-xs font-semibold lg:inline'>
        {theme === 'dark' ? 'Dark' : 'Light'}
      </span>
    </button>
  );
}
