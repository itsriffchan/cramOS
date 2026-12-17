type DesktopMark = 'shelf' | 'paper' | 'deck' | 'resume' | 'compass';
export type IconName = DesktopMark | 'subject' | 'folder' | 'book' | 'check' | 'spark' | 'arrow' | 'search' | 'home' | 'clock' | 'user' | 'close' | 'maximize' | 'minimize' | 'moon' | 'info' | 'chevron';
const paths: Record<Exclude<IconName, DesktopMark | 'subject' | 'folder' | 'book' | 'check' | 'spark'>, string> = {
  arrow: 'M4 12h16m-6-6 6 6-6 6', search: 'm16 16 5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  home: 'm3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8', clock: 'M12 6v6l4 2m5-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  user: 'M4 22v-3a8 8 0 0 1 16 0v3M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0', close: 'm6 6 12 12M18 6 6 18',
  maximize: 'M5 5h14v14H5Z', minimize: 'M5 16h14', moon: 'M20.5 13.1A8.5 8.5 0 0 1 10.9 3.5a8.5 8.5 0 1 0 9.6 9.6Z',
  info: 'M12 11v6m0-10v.5m9 4.5a9 9 0 1 1-18 0 9 9 0 0 1 18 0', chevron: 'm9 6 6 6-6 6',
};
export function Icon({ name, class: className = '' }: { name: IconName; class?: string }) {
  if (name === 'shelf' || name === 'paper' || name === 'deck' || name === 'resume' || name === 'compass') {
    return <svg class={`icon app-mark mark-${name} ${className}`} viewBox="0 0 48 48" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="12" fill="currentColor" />
      <path d="M3 29Q21 30 44 9V14Q28 34 3 39Z" fill="#fff" opacity=".1" />
      {name === 'shelf' && <g><path fill="#ffe4c4" d="M9 12h7v22H9zm9 4h6v18h-6z"/><path fill="#ec9abb" d="m25 14 6-2 7 20-6 2z"/><path stroke="#fff4da" d="M8 36h32M11 17h3m6 4h2"/></g>}
      {name === 'paper' && <g><path fill="#ffd6bd" d="m10 12 20-3 4 27-20 3z"/><path fill="#fff4e9" d="M17 11h18v25H17z"/><path stroke="currentColor" strokeWidth="2.5" fill="none" d="m20 20 3 3 6-7m-9 12h11"/></g>}
      {name === 'deck' && <g><path fill="#ab99ee" d="m7 17 17-8 10 22-17 8z"/><rect x="18" y="12" width="20" height="26" rx="3" fill="#f2eaff"/><path fill="currentColor" d="m30 16-9 12h6l-2 7 10-13h-7z"/></g>}
      {name === 'resume' && <g><path d="M11 24a13 13 0 1 1 4 10" fill="none" stroke="#c8f2ff" strokeWidth="4"/><path fill="#fff" d="m21 17 11 7-11 7z"/></g>}
      {name === 'compass' && <g><circle cx="24" cy="24" r="15" fill="#ffedce"/><path fill="#a04431" d="m33 14-6 13-6-6z"/><path fill="#597770" d="m15 34 6-13 6 6z"/></g>}
    </svg>;
  }
  if (name === 'subject') return <svg class={`icon icon-app icon-subject ${className}`} viewBox="0 0 24 24" aria-hidden="true"><rect class="icon-front" x="3" y="2" width="18" height="20" rx="4" /><path class="icon-sheet" d="M7 5h11v14H7z" /><path class="icon-detail" d="M9 9h7M9 12h7M9 15h5" /><path class="icon-back" d="M3 7h3v4H3zM3 14h3v4H3z" /></svg>;
  if (name === 'folder') {
    return <svg class={`icon icon-app icon-folder ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path class="icon-back" d="M2.5 6.5A2.5 2.5 0 0 1 5 4h4.4a2 2 0 0 1 1.5.68L12.6 6.5H19a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 19 20.5H5A2.5 2.5 0 0 1 2.5 18Z" />
      <rect class="icon-sheet" x="5" y="8" width="14" height="4" rx="1.2" />
      <path class="icon-front" d="M2.5 10a2 2 0 0 1 2-2h15a2 2 0 0 1 2 2v8a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 18Z" />
      <path class="icon-highlight" d="M4.5 9.5h15" />
    </svg>;
  }
  if (name === 'book') {
    return <svg class={`icon icon-app icon-book ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <rect class="icon-front" x="3.5" y="2.5" width="17" height="19" rx="3.5" />
      <rect class="icon-sheet" x="7" y="4.5" width="11.5" height="15" rx="1.8" />
      <path class="icon-back" d="M14.5 4.5h2.5v5l-1.25-1.1L14.5 9.5Z" />
      <path class="icon-detail" d="M9 9.5h4.5M9 13h7.5M9 16.5h5.5" />
    </svg>;
  }
  if (name === 'check') {
    return <svg class={`icon icon-app icon-check ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <rect class="icon-front" x="3.5" y="2.5" width="17" height="19" rx="3.5" />
      <rect class="icon-sheet" x="5.75" y="4.75" width="12.5" height="14.5" rx="2" />
      <path class="icon-detail" d="M8 9.2 9.5 10.7 12.2 8M14 9.5h2.5M8 13.7l1.5 1.5 2.7-2.7M14 14h2.5M8 17.5h8.5" />
    </svg>;
  }
  if (name === 'spark') {
    return <svg class={`icon icon-app icon-spark ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path class="icon-front" d="M11 2.5 13.6 8.4 19.5 11l-5.9 2.6L11 19.5 8.4 13.6 2.5 11l5.9-2.6Z" />
      <path class="icon-back" d="M18.5 15.5 19.7 18l2.5 1.2-2.5 1.2-1.2 2.5-1.2-2.5-2.5-1.2 2.5-1.2Z" />
    </svg>;
  }
  return <svg class={`icon ${className}`} viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
}
