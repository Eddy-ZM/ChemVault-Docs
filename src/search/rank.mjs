// Equivalent terms used in the manual. No document IDs, paths or fixed page order.
const names = [
  ['环己烷', 'cyclohexane'],
  ['咖啡因', 'caffeine', '1,3,7-trimethylxanthine'],
  ['键角', 'bond angle'],
  ['键长', 'bond length'],
  ['工作区备份', 'workspace backup'],
];

const clean = (value = '') => value.normalize('NFKC').replace(/\s+/gu, ' ').trim();
const fold = (value) => clean(value).toLowerCase();

// A file extension can touch Chinese text or a period, but "Molecule"
// and "SMILES" should not count as references to MOL and SMI files.
const formats = new Set(['mol', 'sdf', 'pdb', 'cif', 'xyz', 'smi', 'txt', 'cvault']);
export function termIndex(text, term) {
  if (!formats.has(term)) return text.indexOf(term);
  let at = text.indexOf(term);
  while (at !== -1) {
    const left = text.charAt(at - 1), right = text.charAt(at + term.length);
    if (!/[a-z0-9]/i.test(left + right)) return at;
    at = text.indexOf(term, at + term.length);
  }
  return -1;
}
const contains = (text, term) => termIndex(text, term) !== -1;

export function parseSearch(raw) {
  const input = fold(raw);
  const quoted = /^["“](.*)["”]$/u.exec(input);
  const query = (quoted?.[1] ?? input).trim();
  const equivalents = quoted ? [] : names.find(group => group.includes(query)) || [];
  return {
    query,
    terms: [...new Set([query, ...equivalents])],
    // Keep contiguous Chinese words intact. A single matching character is not a phrase.
    words: quoted ? [query] : query.split(' '),
  };
}

function snippet(source, term) {
  const text = source.replace(/\s+/gu, ' ').trim();
  if (text.length <= 122) return text;
  const position = Math.max(0, termIndex(text.toLowerCase(), term));
  let start = Math.max(0, position - 36);
  // Prefer a nearby sentence boundary and avoid cutting through a product name.
  const nearby = text.slice(start, position).search(/[。！？]/u);
  if (nearby >= 0) start += nearby + 1;
  else if (start < 18) start = 0;
  else start -= text.slice(0, start).match(/[a-z0-9-]{1,20}$/i)?.[0].length || 0;
  let end = Math.min(text.length, start + 122);
  if (end < text.length && /[a-z0-9-]/i.test(text[end])) {
    end += text.slice(end).match(/^[a-z0-9-]{1,20}/i)?.[0].length || 0;
  }
  const prefix = start && !/[。！？]/u.test(text[start - 1]) ? '…' : '';
  return prefix + text.slice(start, end).trim() + (end < text.length ? '…' : '');
}

// Pagefind provides candidates, full document text and section anchors. Its native
// score breaks ties within a field, never outranking a stronger complete match.
export function matchDocument(doc, search) {
  const title = doc.meta.title || '';
  const description = doc.meta.description || '';
  const headings = (doc.anchors || []).filter(a => /^h[2-6]$/.test(a.element) && a.id);
  const fields = [title, description, doc.content].map(fold);
  const [name, summary, body] = fields;
  let best;
  for (const term of search.terms) {
    if (!term) continue;
    const heading = headings.find(h => contains(fold(h.text), term));
    const level = name === term ? 6 : contains(name, term) ? 5 : heading ? 4 :
      contains(summary, term) ? 3 : contains(body, term) ? 2 : 0;
    const weight = 2 * level + Number(term === search.query);
    if (level && (!best || weight > best.weight)) {
      best = { term, weight, heading };
    }
  }
  if (!best && search.words.length > 1 && search.words.every(word => fields.some(text => contains(text, word)))) {
    best = { term: search.words.find(word => contains(body, word)) || search.words[0], weight: 1 };
  }
  if (!best) return null;

  const { term, weight, heading } = best;
  // Pagefind can match a single character or a stem. Only use an indexed
  // passage if it contains the whole phrase and identifies a heading on this page.
  const passage = !heading && !contains(name, term) && contains(body, term) && search.terms.includes(term)
    ? doc.sub_results?.find(({ anchor, plain_excerpt }) =>
        anchor?.id && contains(fold(plain_excerpt), term) &&
        headings.some(h => h.id === anchor.id && h.element === anchor.element && h.text === anchor.text))
    : undefined;
  const target = heading ?? passage?.anchor;
  const text = passage?.plain_excerpt ??
    (contains(summary, term) || (!contains(body, term) && description) ? description : doc.content);
  return {
    title, path: doc.url, section: target?.text, fragment: target?.id,
    excerpt: snippet(text, term), term, weight,
  };
}

export async function searchDocs(pagefind, input, current = () => true) {
  const search = parseSearch(input);
  if (!search.query) return [];
  const batches = await Promise.all(search.terms.map(term => pagefind.search(term)));
  const hits = new Map();
  for (const batch of batches) {
    for (const hit of batch.results) {
      if (!hits.has(hit.id)) hits.set(hit.id, hit);
    }
  }
  const candidates = Array.from(hits.values());
  const ranked = [];
  // Bound concurrent fragment requests and let a newer query stop stale work.
  for (let i = 0; i < candidates.length && current(); i += 8) {
    const chunk = candidates.slice(i, i + 8);
    const docs = await Promise.all(chunk.map(hit => hit.data()));
    docs.forEach((doc, index) => {
      const match = matchDocument(doc, search);
      if (match) ranked.push({ ...match, score: chunk[index].score });
    });
  }
  return ranked.sort((a, b) => b.weight - a.weight || b.score - a.score);
}

export function docsHref(result, origin) {
  const url = new URL(result.path, origin);
  if (url.origin !== origin || url.username || url.password || url.pathname.startsWith('//')) {
    throw new Error('Unexpected document URL');
  }
  if (result.fragment) url.hash = result.fragment;
  return url.pathname + url.search + url.hash;
}
