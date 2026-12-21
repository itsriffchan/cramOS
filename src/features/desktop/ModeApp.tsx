import { AssessmentDesk } from './AssessmentDesk';
import { useState } from 'preact/hooks';
import type { ContentManifest, Subject, YearLevel } from '../../types/content';
import { modeUrl, type Collection } from '../../app/routes';
import { Icon } from '../../ui/Icon';
import { collectionInfo, libraryItems } from './library';
import { preference, validSort, type Sort } from './preferences';

type ModeContext = { manifest: ContentManifest; year: YearLevel; recent: Record<string, number> };

export function ModeMaterials({ manifest, year, collection, subject, recent }: ModeContext & { collection: Collection; subject: Subject }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>(() => validSort(preference.read('cramos-sort')));
  const files = libraryItems(manifest, year, subject.id, collection, query, sort, recent);

  return <>
    <div class="subject-app-list-head">
      <div><h3>{subject.title}</h3>{collection === 'reviewers' && subject.description && <p class="reviewer-subject-description">{subject.description}</p>}</div>
      <label class="search-box"><Icon name="search" /><span class="sr-only">Search materials</span><input type="search" value={query} onInput={event => setQuery(event.currentTarget.value)} placeholder="Search materials" /></label>
      <label><span class="sr-only">Sort items</span><select value={sort} onChange={event => { const value = validSort(event.currentTarget.value); setSort(value); preference.write('cramos-sort', value); }}>
        <option value="title-asc">Name: A to Z</option><option value="title-desc">Name: Z to A</option><option value="type">Content type</option><option value="recent">Recently opened</option>
      </select></label>
    </div>
    <p class="sr-only" role="status">{files.length} {query ? 'matching' : ''} items</p>
    {query && <button class="clear-search" onClick={() => setQuery('')}>Clear search</button>}
    {files.length ? <div class="file-list">{files.map(file => <a key={file.id} class="file-row" href={file.href}>
      <Icon name={file.icon} /><span><strong>{file.title}</strong><small>{file.detail}</small></span><Icon name="chevron" />
    </a>)}</div> : <div class="empty-state"><h4>{query ? 'No matching files' : 'No materials yet'}</h4><p>{query ? 'Try a different title or tag.' : 'Materials are still to come.'}</p></div>}
  </>;
}

export function ModeApp({ manifest, year, collection, subjectId, recent }: ModeContext & { collection: Exclude<Collection, 'reviewers'>; subjectId: string | null }) {
  if (collection === 'assessments') return <AssessmentDesk manifest={manifest} year={year} subjectId={subjectId} recent={recent} />;
  const info = collectionInfo[collection];
  const subjects = manifest.subjects.filter(subject => subject.yearLevels.includes(year) && manifest.resources.some(resource => resource.subjectId === subject.id && resource.kind === info.kind));
  const subject = subjects.find(item => item.id === subjectId);
  const isAssessment = false;

  return <div class={`mode-app studio-${collection}`}>
    <header class="mode-app-header"><Icon name={info.icon} /><div><p class="mode-app-name">{isAssessment ? 'Test papers' : 'Practice builder'}</p></div></header>
    {subject ? <section class="mode-app-body">
      <a class="back-link" href={modeUrl(year, collection)}>All subjects</a>
      <ModeMaterials key={subject.id} manifest={manifest} year={year} collection={collection} subject={subject} recent={recent} />
    </section> : <section class="mode-app-body">
      <h4>{isAssessment ? 'Papers by subject' : 'Choose a question pool'}</h4>
      {subjects.length ? <div class="app-grid">{subjects.map(item => <a key={item.id} class="app-card" href={modeUrl(year, collection, item.id)}>
        <Icon name={info.icon} /><strong>{item.title}</strong><small>{manifest.resources.filter(resource => resource.subjectId === item.id && resource.kind === info.kind).length} {isAssessment ? 'available to take' : 'practice options'}</small>
      </a>)}</div> : <div class="empty-state"><h4>No subjects yet</h4><p>Materials for this year are still to come.</p></div>}
    </section>}
  </div>;
}
