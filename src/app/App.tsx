import { useEffect, useRef, useState } from 'preact/hooks';

const years = [
  { id: 1, title: 'First Year', subtitle: 'A fresh place to begin.', shape: 'flower' },
  { id: 2, title: 'Second Year', subtitle: 'Find your rhythm.', shape: 'loop' },
  { id: 3, title: 'Third Year', subtitle: 'Keep growing, at your pace.', shape: 'orb' },
] as const;

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const [year, setYear] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const chooser = useRef<HTMLButtonElement>(null);
  const initial = useRef(true);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('cramos-theme', theme); } catch { /* Session-only appearance. */ }
  }, [theme]);

  useEffect(() => {
    if (initial.current) { initial.current = false; return; }
    if (year === null) chooser.current?.focus();
    else heading.current?.focus();
  }, [year]);

  return (
    <main class="workspace">
      <a class="skip-link" href="#main-heading">Skip to main content</a>
      <header class="app-header">
        <div class="brand"><span class="brand-mark" aria-hidden="true">✦</span>CramOS<span class="brand-caption">your study desktop</span></div>
        <div class="header-actions">
          {year !== null && <button onClick={() => setYear(null)}>Switch year</button>}
          <button aria-pressed={theme === 'dark'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            <span aria-hidden="true">☾</span> Dark mode
          </button>
        </div>
      </header>
      {year === null ? (
        <section class="chooser" aria-labelledby="main-heading">
          <p class="eyebrow">A little space to focus</p>
          <h1 id="main-heading">Your study space, ready.</h1>
          <p class="intro">Choose your year. Make yourself at home.</p>
          <div class="year-row">
            {years.map((item, index) => (
              <button key={item.id} ref={index === 0 ? chooser : null} class={`year-card year-${item.id}`} onClick={() => setYear(item.id)}>
                <span class="avatar" aria-hidden="true"><span class="year-number">0{item.id}</span><span class={`sculpture ${item.shape}`} /></span>
                <strong>{item.title}</strong><span class="subtitle">{item.subtitle}</span>
              </button>
            ))}
          </div>
          <p class="guest-note">No account needed to get started.</p>
        </section>
      ) : (
        <section class="subject-panel" aria-labelledby="main-heading">
          <p class="eyebrow">{years.find(item => item.id === year)?.title} workspace</p>
          <h1 ref={heading} id="main-heading" tabIndex={-1}>Your subjects</h1>
          <p>Subjects are on their way. Your reviewers, assessments and practice exams will live here.</p>
          <button onClick={() => setYear(null)}>Back to year selection</button>
        </section>
      )}
      <footer>One workspace. A little more focus.</footer>
    </main>
  );
}
