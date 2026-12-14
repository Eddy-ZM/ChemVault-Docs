import test from 'node:test';
import assert from 'node:assert/strict';
import { docsHref, matchDocument, parseSearch, searchDocs } from '../src/search/rank.mjs';
import { searchShortcut } from '../src/search/shortcut.mjs';

const page = (title, content, description = '') => ({ meta: { title, description }, content });
const match = (doc, query) => matchDocument(doc, parseSearch(query));

test('a full chemical name or phrase cannot match unrelated Chinese characters', () => {
  const environment = page('糖环结构', '环的大小受环境影响');
  assert.equal(match(environment, '环己烷'), null);
  assert.equal(match(page('工作区', '备份'), '工作区备份'), null);
  assert.equal(match(page('输入', 'CV'), 'cvvoidquery971x'), null);
  assert(match(page('Caffeine', '示例'), '咖啡因'));
  assert(match(page('日常工作', '请先制作工作区备份。'), '工作区备份'));
  assert.equal(match(page('Caffeine', '示例'), '"咖啡因"'), null);
});

test('title, section and description outrank incidental body hits independently of URLs', () => {
  const query = '测量';
  const title = match(page('测量', ''), query);
  const section = match({
    ...page('工作站', '练习'),
    anchors: [{ element: 'h2', text: '测量示例', id: '测量示例' }],
  }, query);
  const description = match(page('教程', '', '测量键角，核对原子顺序。'), query);
  const body = match(page('索引', '测量'), query);
  assert(title.weight > section.weight && section.weight > description.weight && description.weight > body.weight);
  assert.equal(section.fragment, '测量示例');
  assert.equal(description.excerpt, '测量键角，核对原子顺序。');
});

test('preserve English multiword queries, quoted phrases and empty results', () => {
  const doc = page('Files', 'A single file can be stored as a backup.');
  assert(match(doc, 'FILE backup'));
  assert.equal(match(doc, '"file backup"'), null);
  assert.deepEqual(parseSearch('  ＣＡＦＦＥＩＮＥ  ').terms.slice(0, 2), ['caffeine', '咖啡因']);
  assert.equal(match(doc, 'qzxwvuncatalogued'), null);
});

test('short summaries are kept intact, and longer extracts can start at a sentence boundary', () => {
  const description = '在 Molecular Workbench 保存笔记和结构，导出 .cvault 工作区备份。';
  assert.equal(match(page('备份', '', description), '工作区备份').excerpt, description);
  const text = '第一段'.repeat(50) + '。在 Molecular Workbench 使用工作区备份。';
  assert.equal(match(page('备份', text), '工作区备份').excerpt, '在 Molecular Workbench 使用工作区备份。');
});

test('Pagefind candidates are deduplicated, reranked and cancelled before stale fragments are fetched', async () => {
  let reads = 0;
  const candidate = (id, score, doc) => ({ id, score, data: async () => { reads++; return doc; } });
  const hits = [
    candidate('a', 500, page('糖环', '环境')),
    candidate('b', 50, page('示例', 'Cyclohexane')),
    candidate('c', 1, page('环己烷测量', '教程')),
  ];
  const api = { search: async () => ({ results: hits }) };
  assert.deepEqual((await searchDocs(api, '环己烷')).map(r => r.title), ['环己烷测量', '示例']);
  assert.equal(reads, 3);
  await searchDocs(api, '环己烷', () => false);
  assert.equal(reads, 3);
  await assert.rejects(() => searchDocs({ search: async () => { throw Error('offline'); } }, '文档'), /offline/);
});

test('links stay on the documentation origin and preserve Unicode headings', () => {
  const origin = 'https://docs.chemvault.science';
  assert.equal(decodeURI(docsHref({ path: '/manual/', fragment: '测量示例' }, origin)), '/manual/#测量示例');
  for (const path of ['javascript:alert(1)', '//example.org/', origin + '//example.org/', 'https://test@docs.chemvault.science/']) {
    assert.throws(() => docsHref({ path }, origin));
  }
});

test('both shortcuts honor editing, IME and reserved modifiers', () => {
  const base = { ctrlKey: true, metaKey: false, key: 'k', composedPath: () => [] };
  assert(searchShortcut(base));
  assert(searchShortcut({ ...base, ctrlKey: false, metaKey: true, key: '/' }));
  for (const override of [
    { shiftKey: true }, { ctrlKey: false }, { metaKey: true }, { altKey: true }, { repeat: true },
    { isComposing: true }, { keyCode: 229 }, { defaultPrevented: true }, { key: 's' },
    { composedPath: () => [{ isContentEditable: true }] },
  ]) assert.equal(searchShortcut({ ...base, ...override }), false);
});
