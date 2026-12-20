import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseRoute, routeError } from '../../src/app/routes';
import { libraryItems } from '../../src/features/desktop/library';
import { defaultWindows, restoreWindows, updateWindows } from '../../src/features/desktop/windows';
import { fixture } from '../helpers/catalog';

test('routes accept canonical folders, collection paths and yearless file bookmarks', () => {
  assert.equal(parseRoute('#/').type, 'chooser');
  assert.deepEqual(parseRoute('#/year/2/subject/sample-study-skills/reviewers'), { type: 'library', year: 2, subjectId: 'sample-study-skills', collection: 'reviewers' });
  assert.deepEqual(parseRoute('#/reviewer/sample-reviewer'), { type: 'content', year: null, kind: 'reviewer', id: 'sample-reviewer' });
  assert.equal(parseRoute('#/year/3/practice/sample-practice').type, 'content');
  for (const url of ['#/year/4', '#/year/1/subject/%2e%2e', '#/attempt/unknown', '#/results/unknown', '#/year/1/', '#/year/1/subject/id/missing', 'year/1']) assert.equal(parseRoute(url).type, 'invalid', url);
});

test('route guards reject absent subjects/files, wrong types and wrong-year bookmarks', async () => {
  const { manifest } = await fixture();
  manifest.subjects.find(subject => subject.id === 'sample-study-skills')!.yearLevels = [1];
  assert(routeError(parseRoute('#/year/2/subject/sample-study-skills'), manifest));
  assert(routeError(parseRoute('#/year/2/reviewer/sample-reviewer'), manifest));
  assert(routeError(parseRoute('#/year/1/assessment/sample-reviewer'), manifest));
  assert.equal(routeError(parseRoute('#/year/1/reviewer/sample-reviewer'), manifest), null);
});

test('search is scoped to year and title/tags, excludes banks, and sorts recent metadata', async () => {
  const { manifest } = await fixture();
  manifest.subjects.find(subject => subject.id === 'sample-study-skills')!.yearLevels = [1];
  const search = (year: 1 | 2, query: string) => libraryItems(manifest, year, null, null, query, 'title-asc', {});
  assert(!search(2, 'sample').some(item => item.id === 'sample-study-skills'));
  assert(search(1, 'sample').some(item => item.id === 'sample-study-skills'));
  assert(search(1, 'routine').length === 3);
  assert(!search(1, 'routine').some(item => item.id === 'sample-bank'));
  const recent = libraryItems(manifest, 1, null, null, 'routine', 'recent', { 'sample-practice': 50 });
  assert.equal(recent[0]!.id, 'sample-practice');
  assert.deepEqual(libraryItems(manifest, 1, 'sample-study-skills', 'assessments', '', 'title-asc', {}).map(item => item.id),
    ['sample-return-visit', 'sample-recall-check', 'sample-assessment']);
});

test('window lifecycle stays bounded, restores minimized windows and preserves snap across maximize', () => {
  let state = defaultWindows();
  for (let i = 0; i < 100; i++) {
    state = updateWindows(state, { type: 'open', id: 'explorer' });
    state = updateWindows(state, { type: 'open', id: 'explorer' });
    assert.equal(state.order.filter(id => id === 'explorer').length, 1);
    state = updateWindows(state, { type: 'minimize', id: 'explorer' });
    assert(!state.order.includes('explorer'));
    state = updateWindows(state, { type: 'open', id: 'explorer' });
    assert(!state.items.explorer.minimized);
    state = updateWindows(state, { type: 'close', id: 'explorer' });
  }
  assert.deepEqual(state.order, []);
  state = updateWindows(state, { type: 'open', id: 'explorer' });
  state = updateWindows(state, { type: 'snap', id: 'explorer', snap: 'left' });
  state = updateWindows(state, { type: 'maximize', id: 'explorer' });
  state = updateWindows(state, { type: 'maximize', id: 'explorer' });
  assert.equal(state.items.explorer.snap, 'left');
  assert.equal(Object.keys(state.items).length, 1);
});

test('restoring preferences accepts bounded layouts but never arbitrary geometry/open flags', () => {
  const state = restoreWindows({ explorer: { snap: 'off-screen', maximized: 'yes', left: 90000 }, reader: { snap: 'right', open: true, maximized: true } });
  assert.equal(state.items.explorer.snap, 'center');
  assert.equal(state.items.explorer.maximized, false);
  assert.deepEqual(Object.keys(state.items), ['explorer']);
  assert.equal(restoreWindows({ explorer: { snap: 'right', maximized: true } }).items.explorer.snap, 'right');
});
