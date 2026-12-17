// The da.live form editor's live preview (its Preview and Split views). da.live frames the page and
// sends the author's unsaved record as they type; this shows it in the record's marked fields
// (data-content-path, data-aue-prop: src/lib/sc.ts). Nothing is saved or fetched: the next load
// shows the stored record again. It runs next to SC Studio's bridge and doesn't affect it: it
// answers only da.live, and the bridge answers only SC Studio.
//
//   page -> da.live   sc:ready, then sc:page { site } after sc:connect
//   da.live -> page   sc:connect, sc:draft { org, site, path, data }

export const EDITOR = 'https://da.live';
const V = 1;

/** A record image's https address; a path relative to the site (./media_…) is served from its origin. */
export function imageSrc(src, site) {
  if (typeof src !== 'string') return '';
  const [org, name] = site.split('/');
  try {
    const url = new URL(src, org && name ? `https://main--${name}--${org}.aem.page/` : undefined);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

/** Blank-line separated paragraphs, each a list of lines (as paragraphs() in src/lib/sc.ts). */
export function paragraphsOf(text) {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => p.split('\n'));
}

function show(el, value, site) {
  const type = el.dataset.aueType || 'text';
  if (type === 'media') {
    const src = imageSrc(typeof value === 'string' ? value : value?.src, site);
    if (src) el.setAttribute('src', src);
    if (typeof value?.alt === 'string' && el.hasAttribute('alt')) el.setAttribute('alt', value.alt);
  } else if (typeof value === 'string') {
    if (type !== 'richtext') {
      el.textContent = value;
      return;
    }
    const doc = el.ownerDocument;
    el.replaceChildren(...paragraphsOf(value).map((lines) => {
      const p = doc.createElement('p');
      lines.forEach((line, i) => p.append(...(i ? [doc.createElement('br'), line] : [line])));
      return p;
    }));
  }
}

/** Listens for da.live's drafts; returns a function that stops it. */
export function connect(win) {
  if (win.parent === win) return () => {};
  const site = win.document.querySelector('meta[name="sc:site"]')?.content ?? '';
  let connected = false;
  const receive = (event) => {
    if (event.source !== win.parent || event.origin !== EDITOR || event.data?.v !== V) return;
    const { type, org, site: name, path, data } = event.data;
    if (type === 'sc:connect') {
      connected = true;
      win.parent.postMessage({ v: V, type: 'sc:page', site }, EDITOR);
    } else if (type === 'sc:draft' && connected && `${org}/${name}` === site
      && typeof path === 'string' && data && typeof data === 'object' && !Array.isArray(data)) {
      win.document.querySelectorAll('[data-content-path]').forEach((root) => {
        if (root.dataset.contentPath !== path) return;
        root.querySelectorAll('[data-aue-prop]').forEach((el) => {
          // this record's own fields, not a nested record's
          if (el.closest('[data-content-path]') !== root) return;
          if (Object.hasOwn(data, el.dataset.aueProp)) show(el, data[el.dataset.aueProp], site);
        });
      });
    }
  };
  win.addEventListener('message', receive);
  // the browser drops it when the parent isn't da.live
  win.parent.postMessage({ v: V, type: 'sc:ready' }, EDITOR);
  return () => win.removeEventListener('message', receive);
}

if (typeof window !== 'undefined') connect(window);
