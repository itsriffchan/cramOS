export type IconName = 'folder' | 'book' | 'check' | 'spark' | 'arrow' | 'search' | 'home' | 'clock' | 'user' | 'close' | 'maximize' | 'minimize' | 'moon' | 'info' | 'chevron';
const paths: Record<IconName, string> = {
  folder: 'M3 7a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm0 4h18',
  book: 'M5 3h14v18H5Zm4 0v18m3-12h4m-4 4h4M5 17h14',
  check: 'M5 3h14v18H5Zm3 5 1 1 2-2m2 1h3m-8 5h3m2 0h3m-8 4h8',
  spark: 'm12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
  arrow: 'M4 12h16m-6-6 6 6-6 6', search: 'm16 16 5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  home: 'm3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8', clock: 'M12 6v6l4 2m5-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  user: 'M4 22v-3a8 8 0 0 1 16 0v3M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0', close: 'm6 6 12 12M18 6 6 18',
  maximize: 'M5 5h14v14H5Z', minimize: 'M5 16h14', moon: 'M20.5 13.1A8.5 8.5 0 0 1 10.9 3.5a8.5 8.5 0 1 0 9.6 9.6Z',
  info: 'M12 11v6m0-10v.5m9 4.5a9 9 0 1 1-18 0 9 9 0 0 1 18 0', chevron: 'm9 6 6 6-6 6',
};
export function Icon({ name, class: className = '' }: { name: IconName; class?: string }) {
  return <svg class={`icon ${className}`} viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
}
