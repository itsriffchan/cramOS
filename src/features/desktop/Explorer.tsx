import { useEffect, useState } from 'preact/hooks';
import type { ContentManifest, YearLevel } from '../../types/content';
import { subjectUrl, yearHome, type Collection } from '../../app/routes';
import { Icon } from '../../ui/Icon';
import { collectionInfo, libraryItems } from './library';
import { yearTitle } from './YearChooser';
import { preference, validSort, type Sort } from './preferences';
import { ContinueSession } from '../study/ContinueSession';
import type { StudySessions } from '../study/session';

export function Explorer({ manifest, year, subjectId, collection, view, recent, studySessions }: {
  manifest: ContentManifest; year: YearLevel; subjectId: string | null; collection: Collection | null;
  view: 'library' | 'guide' | 'continue'; recent: Record<string, number>; studySessions: StudySessions;
}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>(() => validSort(preference.read('cramos-sort')));
  useEffect(() => { setQuery(''); }, [subjectId, collection, view]);
  const subject = manifest.subjects.find(subject => subject.id === subjectId);
  const title = view === 'guide' ? 'Three ways to study' : view === 'continue' ? 'Continue studying' : query.trim() ? `Search ${yearTitle(year)}` : collection ? collectionInfo[collection].title : subject ? subject.title : 'Your subjects';
  const items = libraryItems(manifest, year, subjectId, collection, query, sort, recent);
  const up = collection && subjectId ? subjectUrl(year, subjectId) : yearHome(year);
  return <div class="explorer"><div class="explorer-toolbar"><a class="icon-button" href={up} aria-label="Up one folder" title="Up one folder"><Icon name="arrow" class="up-arrow" /></a><nav class="breadcrumbs" aria-label="Library breadcrumb">
    <a href={yearHome(year)} aria-label="Subjects home"><Icon name="home" /></a><Icon name="chevron" /><a href={yearHome(year)}>{yearTitle(year)}</a>
    {subject && <><Icon name="chevron" /><a href={subjectUrl(year, subject.id)} aria-current={!collection && view === 'library' ? 'page' : undefined}>{subject.title}</a></>}
    {collection && <><Icon name="chevron" /><span aria-current="page">{collectionInfo[collection].title}</span></>}
    {!subject && <><Icon name="chevron" /><span aria-current="page">{view === 'library' ? 'Subjects' : title}</span></>}
  </nav>{view === 'library' && <label class="search-box"><Icon name="search" /><span class="sr-only">Search this year</span><input type="search" value={query} onInput={event => setQuery(event.currentTarget.value)} placeholder="Search this year" /></label>}</div>
    <div class="explorer-body"><nav class="sidebar" aria-label="Explorer navigation"><p class="eyebrow">Your workspace</p><a class={view === 'library' ? 'active' : ''} href={yearHome(year)}><Icon name="folder" />Subjects</a><a class={view === 'continue' ? 'active' : ''} href={`${yearHome(year)}/continue`}><Icon name="clock" />Continue studying</a><a class={view === 'guide' ? 'active' : ''} href={`${yearHome(year)}/guide`}><Icon name="book" />Study guide</a><p class="sidebar-note">A calmer kind of study.<br />One folder at a time.</p></nav>
      <div class="files"><div class="files-heading"><div><p class="eyebrow">Make room for learning</p><h3>{title}</h3><p class="muted">{view === 'library' ? 'Everything in its own little place.' : 'A little understanding, at your pace.'}</p></div>{view === 'library' && <label><span class="sr-only">Sort items</span><select value={sort} onChange={event => { const value = validSort(event.currentTarget.value); setSort(value); preference.write('cramos-sort', value); }}><option value="title-asc">Name: A to Z</option><option value="title-desc">Name: Z to A</option><option value="type">Content type</option><option value="recent">Recently opened</option></select></label>}</div>
      {view === 'guide' ? <div class="guide-cards">{Object.values(collectionInfo).map(info => <article><Icon name={info.icon} /><h4>{info.title}</h4><p>{info.description}.</p></article>)}<p class="muted">Assessments and practice exams are ready to try. Practice lets you filter approved bank questions and choose a count. Optional exam mode locks answers as you continue; the timer runs upward. Progress saves on this browser; check the header for save status and recovery tools.</p></div>
        : view === 'continue' ? <ContinueSession sessions={studySessions} year={year} />
        : <><p class="sr-only" role="status">{items.length} {query ? 'matching' : ''} items</p>{query && <button class="clear-search" onClick={() => setQuery('')}>Clear search</button>}
          {items.length ? <div class={query || collection ? 'file-list' : 'folder-grid'}>{items.map(item => <a class={query || collection ? 'file-row' : 'folder-card'} href={item.href} key={item.id}><Icon name={item.icon} /><span><strong>{item.title}</strong>{' '}<small>{item.detail}</small></span>{(query || collection) && <Icon name="chevron" />}</a>)}</div>
            : <div class="empty-state"><Icon name="folder" /><h4>{query ? 'No matching files' : 'A little space for what comes next'}</h4><p>{query ? 'Try a different title or tag, or clear the search.' : 'Content for this folder is still to come.'}</p>{query ? <button onClick={() => setQuery('')}>Clear search</button> : <a class="button" href="#/">Switch year</a>}</div>}
          {!query && !collection && <div class="sample-banner"><Icon name="info" /><p>{subject ? 'Choose a folder to explore its study files.' : 'Real subjects are still to come. The sample folder lets you explore the workspace.'}</p></div>}
        </>}
      </div></div><footer class="window-status"><span>{view === 'library' ? `${items.length} items` : 'Your workspace'}</span><span>Guest · study content TBA</span></footer></div>;
}
