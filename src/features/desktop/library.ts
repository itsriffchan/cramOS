import type { ContentManifest, ContentResource, YearLevel } from '../../types/content';
import { contentUrl, subjectUrl, type Collection } from '../../app/routes';
import type { IconName } from '../../ui/Icon';
import type { Sort } from './preferences';
export interface LibraryItem { id: string; title: string; detail: string; tags: string[]; icon: IconName; href: string; type: string }
export const collectionInfo: Record<Collection, { title: string; description: string; icon: IconName; kind: ContentResource['kind'] }> = {
  reviewers: { title: 'Reviewers', description: 'Read, recall, revisit', icon: 'shelf', kind: 'reviewer' },
  assessments: { title: 'Assessments', description: 'Curated checks of understanding', icon: 'paper', kind: 'assessment' },
  practice: { title: 'Practice exams', description: 'Build a quiz from the bank', icon: 'deck', kind: 'practice-exam' },
};
export function libraryItems(manifest: ContentManifest, year: YearLevel, subjectId: string | null, collection: Collection | null, search: string, sort: Sort, recent: Record<string, number>): LibraryItem[] {
  const subjects = manifest.subjects.filter(subject => subject.yearLevels.includes(year));
  const subjectItems: LibraryItem[] = subjects.map(subject => ({ id: subject.id, title: subject.title, detail: subject.tags?.includes('sample') ? 'Subject app · content TBA' : `${subject.topics.length} topics`, tags: subject.tags ?? [], icon: 'folder', href: subjectUrl(year, subject.id), type: 'Subject app' }));
  const resources: LibraryItem[] = manifest.resources.flatMap(resource => {
    const info = Object.entries(collectionInfo).find(([, info]) => info.kind === resource.kind);
    const subject = subjects.find(subject => subject.id === resource.subjectId);
    if (!info || !subject) return [];
    const [category, details] = info as [Collection, typeof collectionInfo[Collection]];
    return [{ id: resource.id, title: resource.title, detail: `${details.title} · ${subject.title}`, tags: resource.tags, icon: details.icon, href: contentUrl(year, category === 'reviewers' ? 'reviewer' : category === 'assessments' ? 'assessment' : 'practice', resource.id), type: details.title }];
  });
  const query = search.trim().toLowerCase();
  let items: LibraryItem[];
  if (query && !(subjectId && collection)) items = [...subjectItems, ...resources].filter(item => `${item.title} ${item.tags.join(' ')}`.toLowerCase().includes(query));
  else if (!subjectId) items = subjectItems;
  else if (!collection) items = Object.entries(collectionInfo).map(([id, info]) => ({ id: `${subjectId}-${id}`, title: info.title, detail: info.description, tags: [], icon: info.icon, href: subjectUrl(year, subjectId, id as Collection), type: 'Study app' }));
  else {
    const allowed = new Set(manifest.resources.filter(resource => resource.subjectId === subjectId && resource.kind === collectionInfo[collection].kind).map(resource => resource.id));
    items = resources.filter(item => allowed.has(item.id) && `${item.title} ${item.tags.join(' ')}`.toLowerCase().includes(query));
  }
  return items.sort((a, b) => {
    if (sort === 'recent') { const delta = (recent[b.id] ?? 0) - (recent[a.id] ?? 0); if (delta) return delta; }
    if (sort === 'type') { const delta = a.type.localeCompare(b.type); if (delta) return delta; }
    return (sort === 'title-desc' ? -1 : 1) * a.title.localeCompare(b.title);
  });
}
