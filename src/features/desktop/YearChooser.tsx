import { useLayoutEffect, useRef } from 'preact/hooks';
import { Icon } from '../../ui/Icon';
import type { YearLevel } from '../../types/content';
export const years = [
  { id: 1, title: 'First Year', subtitle: 'A fresh place to begin.', shape: 'flower' },
  { id: 2, title: 'Second Year', subtitle: 'Find your rhythm.', shape: 'loop' },
  { id: 3, title: 'Third Year', subtitle: 'Keep growing, at your pace.', shape: 'orb' },
] as const;
export const yearTitle = (year: YearLevel) => years[year - 1]!.title;
export function YearChooser({ lastYear, pending, onChoose }: { lastYear: YearLevel | null; pending: boolean; onChoose: (year: YearLevel) => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { heading.current?.focus(); }, []);
  return <section class="chooser" aria-labelledby="main-heading"><p class="eyebrow">A little space to focus</p><h1 id="main-heading" ref={heading} tabIndex={-1}>Your study space, ready.</h1><p class="intro">{pending ? 'Choose your year to open this study file.' : 'Choose your year. Make yourself at home.'}</p>
    <div class="year-row">{years.map(item => <button class={`year-card year-${item.id}`} onClick={() => onChoose(item.id)}>
      <span class="avatar" aria-hidden="true"><span class="year-number">0{item.id}</span><Icon name="spark" /><span class={`sculpture ${item.shape}`}>{item.shape === 'flower' && <><i /><i /><i /></>}</span></span>
      <strong>{item.title}</strong>{' '}<span class="subtitle">{item.subtitle}</span>{lastYear === item.id && <span class="last-year">Last visited</span>}
    </button>)}</div><p class="guest-note"><Icon name="info" />No account needed to get started.</p></section>;
}
