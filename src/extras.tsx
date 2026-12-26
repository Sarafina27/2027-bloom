import React, { useEffect, useState } from 'react';
import { MonitorDown } from 'lucide-react';

export const Rights = ({ className = '' }: { className?: string }) => <p className={`text-xs ${className}`}>© 2026 N.Bobo. All rights reserved.</p>;

// Shown only where claude.ai can install the page as a desktop app (the Claude desktop app).
export function InstallButton() {
  const [desktop, setDesktop] = useState<any>(null);
  const [state, setState] = useState('');
  useEffect(() => {
    (async () => {
      const d = await (window as any).claude?.use?.('desktop');
      if (d?.install) { setDesktop(d); setState(await d.install.state()); }
    })().catch(() => {});
  }, []);
  const open = state === 'installed' && !!desktop?.install.open;
  if (!open && state !== 'available') return null;
  return (
    <button type="button" className="mt-2 flex w-full items-center gap-3 rounded-xl border border-onshell/25 px-3 py-2 text-onshell"
      onClick={() => desktop.install[open ? 'open' : 'request']().then((s: string) => s && s !== 'cancelled' && s !== 'opened' && setState(s)).catch(() => {})}>
      <MonitorDown size={17} />{open ? 'Open desktop app' : 'Install on this computer'}
    </button>
  );
}
