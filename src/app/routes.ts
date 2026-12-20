import type { ContentManifest, YearLevel } from '../types/content';

export const collections = ['reviewers', 'assessments', 'practice'] as const;
export type Collection = typeof collections[number];
export type ContentKind = 'reviewer' | 'assessment' | 'practice';
export type Route =
  | { type: 'chooser' }
  | { type: 'library'; year: YearLevel; subjectId: string | null; collection: Collection | null }
  | { type: 'mode'; year: YearLevel; collection: Collection; subjectId: string | null; catalog?: never }
  | { type: 'mode'; year: YearLevel; collection: 'reviewers'; subjectId: null; catalog: true }
  | { type: 'content'; year: YearLevel | null; kind: ContentKind; id: string }
  | { type: 'saved'; year: YearLevel; id: string }
  | { type: 'utility'; year: YearLevel; view: 'continue' | 'guide' }
  | { type: 'invalid'; message: string };
const validId = (id: string) => /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id);
const isYear = (text: string): text is '1' | '2' | '3' => ['1', '2', '3'].includes(text);
const isKind = (text: string): text is ContentKind => ['reviewer', 'assessment', 'practice'].includes(text);
export const yearHome = (year: YearLevel) => `#/year/${year}`;
export const subjectUrl = (year: YearLevel, subjectId: string, collection?: Collection) => `${yearHome(year)}/subject/${subjectId}${collection ? `/${collection}` : ''}`;
export const modeUrl = (year: YearLevel, collection: Collection, subjectId?: string) => `${yearHome(year)}/app/${collection}${subjectId ? `/subject/${subjectId}` : ''}`;
export const reviewerCatalogUrl = (year: YearLevel) => `${modeUrl(year, 'reviewers')}/catalog`;
export const contentUrl = (year: YearLevel, kind: ContentKind, id: string) => `${yearHome(year)}/${kind}/${id}`;
export const savedUrl = (year: YearLevel, id: string) => `${yearHome(year)}/attempt/${id}`;

export function parseRoute(hash: string): Route {
  if (hash === '' || hash === '#' || hash === '#/') return { type: 'chooser' };
  if (!hash.startsWith('#/')) return { type: 'invalid', message: 'This address is not a valid CramOS folder.' };
  const parts = hash.replace(/^#\//, '').split('/');
  if (parts.some(part => !part || /[%?\\]/.test(part))) return { type: 'invalid', message: 'This address is not a valid CramOS folder.' };
  if (parts.length === 2 && isKind(parts[0]!) && validId(parts[1]!)) return { type: 'content', year: null, kind: parts[0]!, id: parts[1]! };
  if (parts[0] !== 'year' || !isYear(parts[1] ?? '')) return { type: 'invalid', message: 'This page or saved session could not be found.' };
  const year = Number(parts[1]) as YearLevel;
  if (parts.length === 4 && parts[2] === 'attempt' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(parts[3]!)) return { type: 'saved', year, id: parts[3]! };
  if (parts.length === 2) return { type: 'library', year, subjectId: null, collection: null };
  if (parts[2] === 'app' && collections.includes(parts[3] as Collection)) {
    if (parts.length === 4) return { type: 'mode', year, collection: parts[3] as Collection, subjectId: null };
    if (parts.length === 5 && parts[3] === 'reviewers' && parts[4] === 'catalog') return { type: 'mode', year, collection: 'reviewers', subjectId: null, catalog: true };
    if (parts.length === 6 && parts[4] === 'subject' && validId(parts[5]!)) return { type: 'mode', year, collection: parts[3] as Collection, subjectId: parts[5]! };
  }
  if (parts.length === 3 && (parts[2] === 'guide' || parts[2] === 'continue')) return { type: 'utility', year, view: parts[2] };
  if (parts.length === 4 && isKind(parts[2]!) && validId(parts[3]!)) return { type: 'content', year, kind: parts[2]!, id: parts[3]! };
  if (parts[2] === 'subject' && validId(parts[3] ?? '') && (parts.length === 4 || (parts.length === 5 && collections.includes(parts[4] as Collection)))) {
    return { type: 'library', year, subjectId: parts[3]!, collection: (parts[4] as Collection | undefined) ?? null };
  }
  return { type: 'invalid', message: 'This folder could not be found.' };
}

export function routeError(route: Route, manifest: ContentManifest): string | null {
  if (route.type === 'invalid') return route.message;
  if (route.type === 'library' && route.subjectId) {
    if (!manifest.subjects.some(subject => subject.id === route.subjectId && subject.yearLevels.includes(route.year))) return 'This subject is not available in the selected year.';
  }
  if (route.type === 'mode' && route.subjectId && !manifest.subjects.some(subject => subject.id === route.subjectId && subject.yearLevels.includes(route.year))) return 'This subject is not available in the selected year.';
  if (route.type === 'content') {
    const resource = manifest.resources.find(resource => resource.id === route.id);
    const kind = route.kind === 'practice' ? 'practice-exam' : route.kind;
    if (!resource || resource.kind !== kind) return 'This study file could not be found.';
    if (route.year && !manifest.subjects.some(subject => subject.id === resource.subjectId && subject.yearLevels.includes(route.year!))) return 'This file is not available in the selected year.';
  }
  return null;
}
