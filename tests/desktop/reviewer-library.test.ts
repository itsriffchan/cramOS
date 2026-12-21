import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, test } from 'node:test';
import { parseRoute, reviewerCatalogUrl } from '../../src/app/routes';
import { createContentClient } from '../../src/content/loader';
import type { ContentManifest, Subject } from '../../src/types/content';
import { fixture } from '../helpers/catalog';
import { installDom } from '../helpers/dom';

const dom = installDom();
const { cleanup, render, screen, waitFor, within } = await import('@testing-library/preact');
const { default: userEvent } = await import('@testing-library/user-event');
const { h } = await import('preact');
const { App } = await import('../../src/app/App');
beforeEach(() => localStorage.clear());
afterEach(cleanup);
after(() => dom.window.close());

function addBook(manifest: ContentManifest, subject: Subject) {
  const { id, title, revision } = subject;
  manifest.subjects.push({ ...subject, topics: [{ id: `${id}-topic`, title }] });
  manifest.resources.push(
    { id, kind: 'subject', title, revision, subjectId: id, tags: [], url: `content/${id}.1234567890abcdef.json` },
    { id: `${id}-reader`, kind: 'reviewer', title: `${title} module`, revision: 1, subjectId: id, tags: [], url: `content/${id}-reader.1234567890abcdef.json` },
  );
}

async function mount(hash: string, update?: (data: Awaited<ReturnType<typeof fixture>>) => void) {
  const data = await fixture();
  const { manifest } = data;
  const sample = manifest.subjects.find(subject => subject.id === 'sample-study-skills')!;
  manifest.subjects = [sample];
  manifest.resources = manifest.resources.filter(resource => resource.subjectId === sample.id
    && (resource.kind !== 'reviewer' || resource.id === 'sample-reviewer'));
  manifest.resources.push({ id: 'test-planning-module', kind: 'reviewer', title: 'Planning your next review', revision: 1,
    subjectId: sample.id, tags: [], url: 'content/test-planning-module.1234567890abcdef.json' });
  addBook(manifest, { ...sample, id: 'test-table-reading', title: 'Reading data', courseCode: 'CCS0000' });
  addBook(manifest, { ...sample, id: 'test-timetable', title: 'Timetable reading', courseCode: 'CS0000' });
  update?.(data);
  data.responses.set('content/manifest.json', JSON.stringify(data.manifest));
  dom.window.history.replaceState(null, '', `/cramos/${hash}`);
  render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher) }));
  return { data, user: userEvent.setup({ document: dom.window.document }) };
}

test('cover hover and focus show separate module and description cards using only the manifest', async () => {
  const { data, user } = await mount('#/year/1/app/reviewers', data => {
    delete data.manifest.subjects.find(subject => subject.id === 'sample-study-skills')!.description;
  });
  const shelf = await screen.findByRole('list', { name: 'Reviewer subjects' });
  const book = within(shelf).getByRole('link', { name: /^Sample subject.*GED0000.*2 modules/, description: /Topics: Retrieval, Planning\..*A small study routine/ });
  const cabinet = shelf.closest('.reviewer-shelf-layout') as HTMLElement;
  const [upper, middle, lower] = [...cabinet.children];
  assert.equal(middle, shelf.closest('.reviewer-shelf'));
  for (const dimShelf of [upper!, lower!]) {
    assert(dimShelf.matches('.reviewer-dim-shelf[aria-hidden="true"]'));
    assert.equal(dimShelf.querySelector('.cabinet-decor')?.children.length, 4);
    assert.equal(dimShelf.querySelector('a, button, [tabindex]'), null);
  }
  const table = screen.getByRole('link', { name: 'Library catalog (OPAC)' });
  assert.equal(table.closest('.library-table-side')?.previousElementSibling, cabinet);
  const deskArt = table.querySelector('.library-desk-art img');
  assert.match(deskArt?.getAttribute('src') ?? '', /\/src\/assets\/reviewer-catalog-table\.webp$/);
  assert.equal(table.querySelector('.library-crt-screen')?.textContent, 'OPAC');
  const library = cabinet.closest('.reviewer-library-single-page');
  const roomArt = library?.querySelector('img.library-room-art');
  assert.match(roomArt?.getAttribute('src') ?? '', /\/src\/assets\/reviewer-library-room\.webp$/);
  assert.equal(roomArt?.getAttribute('alt'), '');
  assert.equal(screen.queryByRole('navigation', { name: 'Reviewer library' }), null);
  assert.equal(cabinet.querySelector('.reviewer-preview'), null);

  cabinet.getBoundingClientRect = () => new dom.window.DOMRect(50, 100, 500, 500);
  book.getBoundingClientRect = () => new dom.window.DOMRect(150, 240, 110, 172);
  const secondBook = within(shelf).getByRole('link', { name: /^Timetable reading/ });
  secondBook.getBoundingClientRect = () => new dom.window.DOMRect(280, 255, 110, 157);

  await user.hover(book);
  assert(book.hasAttribute('data-preview'));
  assert.equal(cabinet.style.getPropertyValue('--preview-x'), '155px');
  assert.equal(cabinet.style.getPropertyValue('--preview-above'), '366px');
  assert.equal(cabinet.style.getPropertyValue('--preview-below'), '318px');
  const modules = cabinet.querySelector('.reviewer-module-card') as HTMLElement;
  const description = cabinet.querySelector('.reviewer-description-card') as HTMLElement;
  assert.match(modules.textContent ?? '', /A small study routine/);
  assert.doesNotMatch(modules.textContent ?? '', /Topics:/);
  assert.match(description.textContent ?? '', /Topics: Retrieval, Planning\./);
  await user.hover(modules);
  assert(book.hasAttribute('data-preview'));
  await user.hover(description);
  assert(book.hasAttribute('data-preview'));
  await user.hover(secondBook);
  assert(secondBook.hasAttribute('data-preview'));
  assert.equal(cabinet.style.getPropertyValue('--preview-x'), '285px');
  assert.equal(cabinet.style.getPropertyValue('--preview-above'), '351px');
  await user.keyboard('{Escape}');
  assert.equal(cabinet.querySelector('.reviewer-preview'), null);

  book.focus();
  await waitFor(() => assert.match(cabinet.querySelector('.reviewer-description-card')?.textContent ?? '', /Topics: Retrieval, Planning\./));
  assert.equal(cabinet.style.getPropertyValue('--preview-x'), '155px');
  await user.keyboard('{Escape}');
  assert.equal(document.activeElement, book);
  assert(!book.hasAttribute('data-preview'));
  await user.keyboard('{Enter}');
  await screen.findByRole('searchbox', { name: 'Search materials' });
  await user.click(screen.getByRole('link', { name: 'All subjects' }));
  const restored = within(await screen.findByRole('list', { name: 'Reviewer subjects' })).getByRole('link', { name: /^Sample subject/ });
  assert.equal(document.activeElement, restored);
  assert.deepEqual(data.requested, ['content/manifest.json']);
});

test('the computer opens the catalog table and back restores query and focus', async () => {
  const { data, user } = await mount('#/year/2/app/reviewers', data => {
    data.manifest.subjects.find(subject => subject.id === 'test-timetable')!.yearLevels = [1];
  });
  const frame = await screen.findByRole('region', { name: 'Reviewers' });
  const computer = await within(frame).findByRole('link', { name: 'Library catalog (OPAC)' });
  const computerArt = computer.querySelector('.library-reference-computer img')?.getAttribute('src');
  assert.match(computerArt ?? '', /\/src\/assets\/reviewer-reference-computer\.webp$/);
  computer.focus();
  await user.keyboard('{Enter}');
  const catalog = await within(frame).findByRole('region', { name: 'Library catalog' });
  const station = catalog.closest('.catalog-workstation');
  const tower = catalog.closest('.catalog-terminal-frame')?.nextElementSibling;
  assert(tower && tower.matches('.catalog-tower[aria-hidden="true"]'));
  assert.equal(tower.querySelector('img')?.getAttribute('src'), computerArt);
  assert.equal(tower.querySelector('a, button, [tabindex]'), null);
  const backdrop = station?.previousElementSibling;
  assert(backdrop && backdrop.matches('img.library-room-art[alt=""]'));
  assert.match(backdrop.getAttribute('src') ?? '', /\/src\/assets\/reviewer-library-room\.webp$/);
  assert.equal(within(frame).queryByRole('navigation', { name: 'Reviewer library' }), null);
  assert(within(catalog).getByText('Second Year'));
  const searchPanel = within(catalog).getByRole('search', { name: 'Library catalog' });
  const search = within(searchPanel).getByRole('searchbox', { name: 'Search books' });
  assert(search.closest('.reviewer-library-single-page'));
  const table = within(frame).getByRole('table', { name: 'Catalog results' });
  assert.deepEqual(within(table).getAllByRole('columnheader').map(cell => cell.textContent), ['Course code', 'Subject', 'Modules']);
  assert(within(table).getByRole('link', { name: 'Reading data' }));
  assert.equal(within(table).getAllByRole('row').length, 3);
  assert.equal(document.activeElement, search);
  await user.type(search, 'ged0000 subject retrieval sample');
  const result = within(table).getByRole('link', { name: /^Sample subject/, description: /Fictional fixture/ });
  assert.equal(within(table).queryByRole('link', { name: 'Reading data' }), null);
  assert.equal(within(table).getAllByRole('row').length, 2);
  assert(within(table).getByRole('cell', { name: 'GED0000' }));
  assert(within(table).getByRole('cell', { name: '2' }));
  assert.equal(within(frame).getByRole('status').textContent, '1 result');
  result.focus();
  await user.keyboard('{Enter}');
  const material = await within(frame).findByRole('link', { name: /^A small study routine/ });
  await user.click(material);
  await screen.findByRole('heading', { name: 'Inside this reviewer' }, { timeout: 3000 });
  assert.equal(data.requested.length, 2);
  assert.match(data.requested[1]!, /^content\/sample-reviewer\./);
  const section = screen.getByRole('region', { name: 'Read, close, recall' });
  await user.click(within(section).getByRole('button', { name: 'Open self-checks' }));
  assert(await within(section).findByRole('radio', { name: 'Recall its main idea' }));
  await user.click(screen.getByRole('button', { name: 'Back' }));
  await user.click(within(frame).getByRole('link', { name: 'Back to catalog' }));
  const restored = within(frame).getByRole('link', { name: /^Sample subject/ });
  assert.equal(document.activeElement, restored);
  const restoredSearch = within(frame).getByRole('searchbox', { name: 'Search books' }) as HTMLInputElement;
  assert.equal(restoredSearch.value, 'ged0000 subject retrieval sample');
  await user.clear(restoredSearch);
  await user.type(restoredSearch, 'timetable');
  assert.equal(within(frame).getByRole('status').textContent, '0 results');
  const restoredTable = within(frame).getByRole('table', { name: 'Catalog results' });
  assert(within(restoredTable).getByRole('cell', { name: 'No matching subjects.' }));
  assert.equal(within(restoredTable).queryAllByRole('link').length, 0);
  await user.click(within(frame).getByRole('button', { name: 'Clear search' }));
  assert.equal(document.activeElement, restoredSearch);
  assert.equal(restoredSearch.value, '');
  assert.equal(within(restoredTable).getAllByRole('link').length, 2);
  await user.click(within(frame).getByRole('link', { name: 'Back to shelves' }));
  assert.equal(document.activeElement, within(frame).getByRole('link', { name: 'Library catalog (OPAC)' }));
  assert.equal(location.hash, '#/year/2/app/reviewers');
  assert.equal(data.requested.length, 3);
  assert.match(data.requested[2]!, /^content\/sample-bank\./);
});

test('the decorative keyboard mirrors held search keys and clears when the field loses focus', async () => {
  const { user } = await mount(reviewerCatalogUrl(1));
  const search = await screen.findByRole('searchbox', { name: 'Search books' }) as HTMLInputElement;
  const keyboard = search.closest('.catalog-workstation')?.querySelector('.catalog-keyboard[aria-hidden="true"]');
  assert(keyboard);
  assert(keyboard.querySelector('.catalog-keyboard-functions [data-key="F12"]'));
  assert(keyboard.querySelector('.catalog-keyboard-nav [data-key="ArrowUp"]'));
  assert(keyboard.querySelector('.catalog-keyboard-numpad [data-key="NumpadEnter"]'));
  assert.equal(keyboard.querySelector('a, button, input, [tabindex]'), null);
  search.focus();
  await user.keyboard('[ShiftLeft>][KeyR>]');
  assert.equal(search.value.toLowerCase(), 'r');
  const heldCodes = () => Array.from(keyboard.querySelectorAll('[data-pressed]'), key => key.getAttribute('data-key'));
  assert.deepEqual(heldCodes(), ['KeyR', 'ShiftLeft']);
  await user.keyboard('[/KeyR]');
  assert.deepEqual(heldCodes(), ['ShiftLeft']);
  screen.getByRole('link', { name: 'Back to shelves' }).focus();
  await waitFor(() => assert.deepEqual(heldCodes(), []));
  await user.keyboard('[/ShiftLeft]');
});

test('catalog bookmark opens within the guarded reviewer mode', async () => {
  assert.equal(parseRoute('#/year/1/app/assessments/catalog').type, 'invalid');
  await mount(reviewerCatalogUrl(3), ({ manifest }) => {
    delete manifest.subjects.find(subject => subject.id === 'test-table-reading')!.courseCode;
  });
  assert(await screen.findByRole('searchbox', { name: 'Search books' }));
  assert(screen.getByRole('link', { name: 'Back to shelves' }));
  const table = await screen.findByRole('table', { name: 'Catalog results' });
  assert(within(table).getByRole('cell', { name: 'TBA' }));
});

test('larger collections page the shelves and filtered catalog results independently', async () => {
  const { user } = await mount('#/year/1/app/reviewers', ({ manifest }) => {
    const subject = manifest.subjects[0]!;
    for (const [id, title] of [['extra-archive', 'Archive studies'], ['extra-field', 'Field studies'], ['extra-museum', 'Museum studies'], ['extra-zoology', 'Zoology studies']] as const) {
      addBook(manifest, { ...subject, id, title });
    }
  });
  const shelf = await screen.findByRole('list', { name: 'Reviewer subjects' });
  assert.equal(shelf.children.length, 3);
  await user.click(screen.getByRole('button', { name: 'Next shelf page' }));
  await user.click(screen.getByRole('button', { name: 'Next shelf page' }));
  const zoology = within(shelf).getByRole('link', { name: /^Zoology studies/ });
  await user.click(zoology);
  await user.click(await screen.findByRole('link', { name: 'All subjects' }));
  assert.equal(document.activeElement, screen.getByRole('link', { name: /^Zoology studies/ }));

  await user.click(screen.getByRole('link', { name: 'Library catalog (OPAC)' }));
  const search = await screen.findByRole('searchbox', { name: 'Search books' });
  const catalog = screen.getByRole('region', { name: 'Library catalog' });
  const table = within(catalog).getByRole('table', { name: 'Catalog results' });
  assert.equal(within(table).getAllByRole('link').length, 3);
  await user.click(within(catalog).getByRole('button', { name: 'Next results page' }));
  await user.type(search, 'studies');
  assert.equal(within(catalog).getByRole('status').textContent, '4 results');
  assert(within(table).getByRole('link', { name: 'Archive studies' }));
  await user.click(within(catalog).getByRole('button', { name: 'Next results page' }));
  assert.deepEqual(within(table).getAllByRole('link').map(link => link.textContent), ['Zoology studies']);
  await user.click(within(table).getByRole('link', { name: 'Zoology studies' }));
  await user.click(await screen.findByRole('link', { name: 'Back to catalog' }));
  const restoredCatalog = screen.getByRole('region', { name: 'Library catalog' });
  assert.equal(document.activeElement, within(restoredCatalog).getByRole('link', { name: 'Zoology studies' }));
  assert.equal((within(restoredCatalog).getByRole('searchbox', { name: 'Search books' }) as HTMLInputElement).value, 'studies');
  await user.click(within(restoredCatalog).getByRole('link', { name: 'Back to shelves' }));
  assert(within(screen.getByRole('list', { name: 'Reviewer subjects' })).getByRole('link', { name: /^Zoology studies/ }));
});

test('legacy reviewer collection bookmarks use the redesigned material list', async () => {
  const { data } = await mount('#/year/1/subject/sample-study-skills/reviewers');
  const frame = await screen.findByRole('region', { name: 'Reviewers' });
  assert(await within(frame).findByRole('link', { name: 'All subjects' }));
  assert(within(frame).getByRole('link', { name: /^A small study routine/ }));
  assert.deepEqual(data.requested, ['content/manifest.json']);
});
