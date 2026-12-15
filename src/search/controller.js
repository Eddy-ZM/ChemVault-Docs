import { docsHref, searchDocs, termIndex } from './rank.mjs';
import { searchShortcut } from './shortcut.mjs';

const apple = /Mac|iPhone|iPad|iPod/i.test(navigator.platform);
const key = apple ? 'Cmd' : 'Ctrl';
const modifier = apple ? 'Meta' : 'Control';
const chunkSize = 6;

let index;
let attempts = 0;
function loadIndex() {
  if (index) return index;
  // A failed module fetch is cached by the browser. A manual retry needs a new URL.
  const retry = attempts ? '&retry=' + attempts : '';
  const base = import.meta.env.BASE_URL + 'pagefind/';
  const url = base + 'pagefind.js?v=' + __DOCS_INDEX_KEY__ + retry;
  index = import(/* @vite-ignore */ url).then(async api => {
    // Pagefind 1.5 starts its fallback asynchronously, outside its public init()
    // promise. Check the small manifest first so an outage stays recoverable.
    const tag = __DOCS_INDEX_KEY__;
    const manifest = await fetch(base + 'pagefind-entry.json?ts=' + tag);
    if (!manifest.ok || !(await manifest.json()).languages) throw new Error('Missing search manifest');
    await api.options({ metaCacheTag: tag });
    await api.init();
    return api;
  });
  return index;
}

function highlight(parent, text, term) {
  const position = termIndex(text.toLowerCase(), term);
  if (position === -1) {
    parent.textContent = text;
    return;
  }
  const mark = document.createElement('mark');
  mark.textContent = text.slice(position, position + term.length);
  parent.append(text.slice(0, position), mark, text.slice(position + term.length));
}

function resultItem(result) {
  const item = document.createElement('li');
  const anchor = document.createElement('a');
  anchor.href = docsHref(result, location.origin);
  const title = document.createElement('strong');
  highlight(title, [result.title, result.section].filter(Boolean).join(' · '), result.term);
  const snippet = document.createElement('span');
  highlight(snippet, result.excerpt, result.term);
  anchor.append(title, snippet);
  item.append(anchor);
  return item;
}

export function setupSearch(root) {
  const find = selector => root.querySelector(selector);
  const opener = find('[data-open-modal]');
  const dialog = find('dialog');
  const input = find('input');
  const status = find('[role="status"]');
  const list = find('ol');
  const more = find('[data-more]');
  const retry = find('[data-retry]');
  let prior;
  let composing = false;
  let generation = 0;
  let debounce;
  let deadline;
  let rows = [];

  opener.querySelector('kbd').textContent = key + ' K';
  opener.setAttribute('aria-keyshortcuts', modifier + '+K ' + modifier + '+/');
  opener.title = '搜索文档（' + key + '+K 或 ' + key + '+/）';
  opener.disabled = false;

  function reset() {
    clearTimeout(debounce);
    clearTimeout(deadline);
    generation++;
    rows = [];
    list.replaceChildren();
    list.setAttribute('aria-busy', 'false');
    retry.hidden = more.hidden = true;
    list.parentElement.scrollTop = 0;
  }

  function showMore(focus = false) {
    const start = list.childElementCount;
    const items = rows.slice(start, start + chunkSize).map(resultItem);
    list.append(...items);
    more.hidden = list.childElementCount === rows.length;
    if (focus) items[0]?.firstElementChild.focus();
  }

  function run(delay = 160) {
    reset();
    const query = input.value.trim();
    if (!query) {
      status.textContent = '可输入中文或英文，例如环己烷、caffeine、工作区备份。';
      return;
    }
    const id = generation;
    const current = () => id === generation && dialog.open;
    const fail = () => {
      if (!current()) return;
      reset();
      index?.then(api => api.destroy()).catch(() => {});
      index = undefined;
      attempts++;
      status.textContent = '暂时无法读取文档索引。请检查网络后重试，或关闭搜索并使用目录。';
      retry.hidden = false;
    };
    list.setAttribute('aria-busy', 'true');
    status.textContent = '正在搜索文档…';
    debounce = setTimeout(async () => {
      deadline = setTimeout(fail, 15000);
      try {
        const api = await loadIndex();
        if (!current()) return;
        const matches = await searchDocs(api, query, current);
        if (!current()) return;
        // A missing .pf_index chunk is logged, not rejected, by Pagefind.
        // Before declaring no hits, check that this index can still find the
        // site name. The probe never contributes to displayed results.
        if (!matches.length && !(await api.search('ChemVault')).results.length) {
          throw new Error('Search index unavailable');
        }
        if (!current()) return;
        clearTimeout(deadline);
        rows = matches;
        showMore();
        list.setAttribute('aria-busy', 'false');
        status.textContent = rows.length
          ? '找到 ' + rows.length + ' 篇文档'
          : '没有找到相关文档。请检查拼写，或试试英文名称和较短的关键词。';
      } catch {
        fail();
      }
    }, delay);
  }

  function open(trigger) {
    if (dialog.open || document.querySelector('dialog[open]')) return;
    prior = trigger instanceof HTMLElement && trigger !== document.body ? trigger : opener;
    dialog.showModal();
    input.focus();
    input.select();
    run(0);
  }

  opener.addEventListener('click', () => open(opener));
  find('[data-close-modal]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('a')) dialog.close();
  });
  dialog.addEventListener('cancel', event => {
    if (composing) event.preventDefault();
  });
  dialog.addEventListener('close', () => {
    reset();
    composing = false;
    (prior?.isConnected ? prior : opener).focus({ preventScroll: true });
  });
  window.addEventListener('keydown', event => {
    if (dialog.open || document.querySelector('dialog[open]') || !searchShortcut(event)) return;
    event.preventDefault();
    open(document.activeElement);
  });
  input.addEventListener('compositionstart', () => {
    composing = true;
    reset();
    status.textContent = '完成输入后开始搜索。';
  });
  input.addEventListener('compositionend', () => {
    composing = false;
    run();
  });
  input.addEventListener('input', event => {
    if (!composing && !event.isComposing) run();
  });
  retry.addEventListener('click', () => { input.focus(); run(0); });
  more.addEventListener('click', () => showMore(true));
  dialog.addEventListener('keydown', event => {
    if (composing || event.isComposing || event.keyCode === 229 || event.ctrlKey ||
        event.metaKey || event.altKey || event.shiftKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    if (event.target !== input && !list.contains(event.target)) return;
    if (event.key === 'Enter' && event.target === input) {
      event.preventDefault();
      list.querySelector('a')?.click();
      return;
    }
    if (!['ArrowUp', 'ArrowDown'].includes(event.key) || !list.childElementCount) return;
    event.preventDefault();
    const links = [...list.querySelectorAll('a')];
    const i = links.indexOf(event.target);
    const next = event.key === 'ArrowDown' ? i + 1 : i === -1 ? links.length - 1 : i - 1;
    if (next === links.length && !more.hidden) showMore(true);
    else (links[next] || input).focus();
  });
}
