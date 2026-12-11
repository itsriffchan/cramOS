import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Icon } from './Icon';

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(timer); }, []);
  return <time dateTime={now.toISOString()}>{new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Taipei' }).format(now)}<span>{new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'Asia/Taipei' }).format(now)}</span></time>;
}

export function Taskbar({ theme, onToggleTheme, children }: { theme: 'light' | 'dark'; onToggleTheme: () => void; children: ComponentChildren }) {
  return <footer class="taskbar"><nav aria-label="Taskbar">{children}</nav><div class="taskbar-tools"><button aria-label="Dark mode" aria-pressed={theme === 'dark'} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={onToggleTheme}><Icon name="moon" /></button><Clock /></div></footer>;
}
