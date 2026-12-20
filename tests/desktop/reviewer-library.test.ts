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
  const deskArt = table.querySelector('.library-computer-art[aria-hidden="true"] img');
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

test('the computer opens spine search directly and back restores query and focus', async () => {
  const { data, user } = await mount('#/year/2/app/reviewers', data => {
    data.manifest.subjects.find(subject => subject.id === 'test-timetable')!.yearLevels = [1];
  });
  const frame = await screen.findByRole('region', { name: 'Reviewers' });
  const computer = await within(frame).findByRole('link', { name: 'Library catalog (OPAC)' });
  computer.focus();
  await user.keyboard('{Enter}');
  const catalog = await within(frame).findByRole('region', { name: 'Library catalog' });
  assert.equal(within(frame).queryByRole('navigation', { name: 'Reviewer library' }), null);
  assert(within(catalog).getByText('Second Year'));
  const searchPanel = within(catalog).getByRole('search', { name: 'Library catalog' });
  const search = within(searchPanel).getByRole('searchbox', { name: 'Search books' });
  assert(search.closest('.reviewer-library-single-page'));
  const spines = within(frame).getByRole('list', { name: 'Catalog books' });
  const otherBook = within(spines).getByRole('link', { name: /Reading data/ });
  assert.equal(document.activeElement, search);
  await user.type(search, 'ged0000 subject retrieval sample');
  const result = within(frame).getByRole('link', { name: /^Sample subject/, description: /Fictional fixture/ });
  assert.equal(result.getAttribute('data-match'), 'yes');
  assert.equal(otherBook.getAttribute('data-match'), 'no');
  assert.equal(spines.children.length, 2);
  assert.equal(within(frame).getByRole('status').textContent, '1 book found');
  await user.click(result);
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
  assert.equal(within(frame).getByRole('status').textContent, 'No matching books');
  assert.equal(frame.querySelectorAll('.catalog-spine[data-match="no"]').length, 2);
  await user.click(within(frame).getByRole('button', { name: 'Clear search' }));
  assert.equal(document.activeElement, restoredSearch);
  assert.equal(restoredSearch.value, '');
  assert.equal(frame.querySelectorAll('.catalog-spine[data-match]').length, 0);
  await user.click(within(frame).getByRole('link', { name: 'Back to shelves' }));
  assert.equal(document.activeElement, within(frame).getByRole('link', { name: 'Library catalog (OPAC)' }));
  assert.equal(location.hash, '#/year/2/app/reviewers');
  assert.equal(data.requested.length, 3);
  assert.match(data.requested[2]!, /^content\/sample-bank\./);
});

test('catalog bookmark opens within the guarded reviewer mode', async () => {
  assert.equal(parseRoute('#/year/1/app/assessments/catalog').type, 'invalid');
  await mount(reviewerCatalogUrl(3));
  assert(await screen.findByRole('searchbox', { name: 'Search books' }));
  assert(screen.getByRole('link', { name: 'Back to shelves' }));
  assert(await screen.findByRole('list', { name: 'Catalog books' }));
});

test('larger libraries page the books and search can reveal a match on a later page', async () => {
  const { user } = await mount('#/year/1/app/reviewers', ({ manifest }) => {
    const subject = manifest.subjects[0]!;
    for (const [id, title] of [['extra-archive', 'Archive studies'], ['extra-zoology', 'Zoology studies']] as const) {
      addBook(manifest, { ...subject, id, title });
    }
  });
  const shelf = await screen.findByRole('list', { name: 'Reviewer subjects' });
  assert.equal(shelf.children.length, 3);
  await user.click(screen.getByRole('button', { name: 'Next shelf page' }));
  const zoology = within(shelf).getByRole('link', { name: /^Zoology studies/ });
  await user.click(zoology);
  await user.click(await screen.findByRole('link', { name: 'All subjects' }));
  assert.equal(document.activeElement, screen.getByRole('link', { name: /^Zoology studies/ }));

  await user.click(screen.getByRole('link', { name: 'Library catalog (OPAC)' }));
  const search = await screen.findByRole('searchbox', { name: 'Search books' });
  assert.equal(screen.getByRole('list', { name: 'Catalog books' }).children.length, 4);
  await user.type(search, 'zoology');
  assert.equal(screen.getByRole('link', { name: /^Zoology studies/ }).getAttribute('data-match'), 'yes');
  assert.equal(within(screen.getByRole('region', { name: 'Library catalog' })).getByRole('status').textContent, '1 book found');
});

test('legacy reviewer collection bookmarks use the redesigned material list', async () => {
  const { data } = await mount('#/year/1/subject/sample-study-skills/reviewers');
  const frame = await screen.findByRole('region', { name: 'Reviewers' });
  assert(await within(frame).findByRole('link', { name: 'All subjects' }));
  assert(within(frame).getByRole('link', { name: /^A small study routine/ }));
  assert.deepEqual(data.requested, ['content/manifest.json']);
});
