import { useEffect, useState } from 'preact/hooks';
import type { ContentManifest, YearLevel } from '../../types/content';
import { modeUrl, type Collection } from '../../app/routes';
import { Icon } from '../../ui/Icon';
import { collectionInfo, libraryItems } from './library';
import { preference, validSort, type Sort } from './preferences';

export function ModeApp({ manifest, year, collection, subjectId, recent }: { manifest: ContentManifest; year: YearLevel; collection: Collection; subjectId: string | null; recent: Record<string, number> }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>(() => validSort(preference.read('cramos-sort')));
  useEffect(() => setQuery(''), [collection, subjectId]);
  const info = collectionInfo[collection];
  const subjects = manifest.subjects.filter(subject => subject.yearLevels.includes(year) && manifest.resources.some(resource => resource.subjectId === subject.id && resource.kind === info.kind));
  const subject = subjects.find(item => item.id === subjectId);
  const files = subject ? libraryItems(manifest, year, subject.id, collection, query, sort, recent) : [];
  return <div class={`mode-app studio-${collection}`}><header class="mode-app-header"><Icon name={info.icon} /><div><p class="mode-app-name">{{ reviewers: 'Reading room', assessments: 'Test papers', practice: 'Practice builder' }[collection]}</p></div></header>
    {subject ? <section class="mode-app-body"><a class="back-link" href={modeUrl(year, collection)}>All subjects</a><div class="subject-app-list-head"><div><h4>{subject.title}</h4></div><label class="search-box"><Icon name="search" /><span class="sr-only">Search materials</span><input type="search" value={query} onInput={event => setQuery(event.currentTarget.value)} placeholder="Search materials" /></label><label><span class="sr-only">Sort items</span><select value={sort} onChange={event => { const value = validSort(event.currentTarget.value); setSort(value); preference.write('cramos-sort', value); }}><option value="title-asc">Name: A to Z</option><option value="title-desc">Name: Z to A</option><option value="type">Content type</option><option value="recent">Recently opened</option></select></label></div><p class="sr-only" role="status">{files.length} {query ? 'matching' : ''} items</p>{query && <button class="clear-search" onClick={() => setQuery('')}>Clear search</button>}{files.length ? <div class="file-list">{files.map(file => <a key={file.id} class="file-row" href={file.href}><Icon name={file.icon} /><span><strong>{file.title}</strong><small>{file.detail}</small></span><Icon name="chevron" /></a>)}</div> : <div class="empty-state"><h4>{query ? 'No matching files' : 'No materials yet'}</h4><p>{query ? 'Try a different title or tag.' : 'Materials are still to come.'}</p></div>}</section>
      : <section class="mode-app-body"><h4>{{ reviewers: 'Subject shelves', assessments: 'Papers by subject', practice: 'Choose a question pool' }[collection]}</h4>{subjects.length ? (
        collection === 'reviewers' ? <ul class="subject-bookshelf" aria-label="Reviewer subjects">
          {subjects.map(item => {
            const count = manifest.resources.filter(resource => resource.subjectId === item.id && resource.kind === 'reviewer').length;
            return <li key={item.id}>
              <a class="subject-spine" href={modeUrl(year, collection, item.id)}>
                <strong>{item.title}</strong>
                <small>{count} {count === 1 ? 'file' : 'files'}</small>
              </a>
            </li>;
          })}
        </ul> : <div class="app-grid">{subjects.map(item => <a key={item.id} class="app-card" href={modeUrl(year, collection, item.id)}><Icon name={info.icon} /><strong>{item.title}</strong><small>{manifest.resources.filter(resource => resource.subjectId === item.id && resource.kind === info.kind).length} {collection === 'assessments' ? 'available to take' : 'practice options'}</small></a>)}</div>
      ) : <div class="empty-state"><h4>No subjects yet</h4><p>Materials for this year are still to come.</p></div>}</section>}
  </div>;
}
