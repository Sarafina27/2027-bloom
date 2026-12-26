import React, { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { save } from './store';
import { settings } from './lib';

// The choice is saved with your settings. Until you choose, the app follows the device or Claude theme.
export function ThemeSwitch() {
  const [, redraw] = useState(0);
  const dark = (settings().theme ?? document.documentElement.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  return (
    <button type="button" className="mt-3 flex w-full items-center gap-3 rounded-xl border border-onshell/25 px-3 py-2 text-onshell"
      onClick={() => { const theme = dark ? 'light' : 'dark'; document.documentElement.dataset.theme = theme; save('settings', { id: 'me', theme }); redraw((n) => n + 1); }}>
      {dark ? <Sun size={17} /> : <Moon size={17} />}{dark ? 'Light mode' : 'Dark mode'}
    </button>
  );
}
