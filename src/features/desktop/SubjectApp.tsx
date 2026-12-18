import { useEffect, useState } from 'preact/hooks';
import type { ContentManifest, YearLevel } from '../../types/content';
import { subjectUrl, type Collection } from '../../app/routes';
import { Icon } from '../../ui/Icon';
import { collectionInfo, libraryItems } from './library';
import { preference, validSort, type Sort } from './preferences';

export function SubjectApp({ manifest, year, subjectId, collection, recent }: { manifest: ContentManifest; year: YearLevel; subjectId: string; collection: Collection | null; recent: Record<string, number> }) {
  const subject = manifest.subjects.find(item => item.id === subjectId)!;
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>(() => validSort(preference.read('cramos-sort')));
  useEffect(() => setQuery(''), [subjectId, collection]);
  const resources = manifest.resources.filter(item => item.subjectId === subjectId);
  const items = collection ? libraryItems(manifest, year, subjectId, collection, query, sort, recent) : [];
  return <div class="subject-app">
    <header class="subject-app-header"><div class="subject-app-identity"><Icon name="subject" /><div><p class="eyebrow">Subject app</p><p class="subject-app-name">{subject.title}</p><p class="muted">{subject.tags?.includes('sample') ? 'Illustrative content · real subjects TBA' : `${resources.length} study materials`}</p></div></div>{collection && <a class="button quiet" href={subjectUrl(year, subjectId)}>All study apps</a>}</header>
    {collection ? <section class="subject-app-content" aria-label={`${collectionInfo[collection].title} in ${subject.title}`}><div class="subject-app-list-head"><div><p class="eyebrow">Study app</p><h4>{collectionInfo[collection].title}</h4><p class="muted">{collectionInfo[collection].description}</p></div><label class="search-box"><Icon name="search" /><span class="sr-only">Search materials</span><input type="search" value={query} onInput={event => setQuery(event.currentTarget.value)} placeholder="Search materials" /></label><label><span class="sr-only">Sort items</span><select value={sort} onChange={event => { const value = validSort(event.currentTarget.value); setSort(value); preference.write('cramos-sort', value); }}><option value="title-asc">Name: A to Z</option><option value="title-desc">Name: Z to A</option><option value="type">Content type</option><option value="recent">Recently opened</option></select></label></div><p class="sr-only" role="status">{items.length} {query ? 'matching' : ''} items</p>{query && <button class="clear-search" onClick={() => setQuery('')}>Clear search</button>}{items.length ? <div class="file-list">{items.map(item => <a class="file-row" href={item.href} key={item.id}><Icon name={item.icon} /><span><strong>{item.title}</strong><small>{item.detail}</small></span><Icon name="chevron" /></a>)}</div> : <div class="empty-state"><Icon name="info" /><h4>{query ? 'No matching files' : 'No materials yet'}</h4><p>{query ? 'Try another title or tag.' : 'Materials for this study app are still to come.'}</p></div>}</section>
      : <section class="subject-app-content" aria-label="Study apps"><p class="eyebrow">Choose how to study</p><h4>Study apps</h4><div class="app-grid">{Object.entries(collectionInfo).map(([id, info]) => { const count = resources.filter(item => item.kind === info.kind).length; return <a class="app-card" href={subjectUrl(year, subjectId, id as Collection)} key={id}><Icon name={info.icon} /><strong>{info.title}</strong><small>{info.description}</small><span class="app-count">{count} {count === 1 ? 'material' : 'materials'}</span></a>; })}</div></section>}
  </div>;
}
