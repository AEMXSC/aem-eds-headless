import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connect, imageSrc, paragraphsOf, EDITOR } from '../public/da-preview.js';

// just enough DOM for the script: elements with dataset, closest, attributes and children
class El {
  constructor(attrs = {}, children = [], parent = null) {
    this.attrs = { ...attrs };
    this.children = [];
    this.parent = parent;
    this.textContent = '';
    this.ownerDocument = { createElement: (tag) => new El({ tag }) };
    children.forEach((c) => { c.parent = this; this.children.push(c); });
  }

  get dataset() {
    const d = {};
    Object.entries(this.attrs).forEach(([k, v]) => {
      if (k.startsWith('data-')) d[k.slice(5).replace(/-(.)/g, (_, c) => c.toUpperCase())] = v;
    });
    return d;
  }

  all() { return this.children.flatMap((c) => [c, ...c.all()]); }

  querySelectorAll(sel) { return this.all().filter((e) => `data-${sel.slice(6, -1)}` in e.attrs); }

  closest(sel) {
    for (let e = this; e; e = e.parent) if (`data-${sel.slice(6, -1)}` in e.attrs) return e;
    return null;
  }

  hasAttribute(n) { return n in this.attrs; }

  setAttribute(n, v) { this.attrs[n] = v; }

  append(...nodes) { this.children.push(...nodes); }

  replaceChildren(...nodes) { this.children = nodes; }
}

function page() {
  const headline = new El({ 'data-aue-prop': 'headline', 'data-aue-type': 'text' });
  const detail = new El({ 'data-aue-prop': 'detail', 'data-aue-type': 'richtext' });
  const image = new El({ 'data-aue-prop': 'image', 'data-aue-type': 'media', src: 'old.jpg', alt: '' });
  const nested = new El({ 'data-aue-prop': 'headline', 'data-aue-type': 'text' });
  const record = new El({ 'data-content-path': '/wknd-next/adventures/a' }, [
    headline, detail, image, new El({ 'data-content-path': '/wknd-next/alerts/x' }, [nested]),
  ]);
  const body = new El({}, [record]);
  const sent = [];
  const listeners = [];
  const parent = { postMessage: (message, origin) => sent.push({ message, origin }) };
  const win = {
    parent,
    document: {
      querySelector: () => ({ content: 'aemxsc/wknd-adventures' }),
      querySelectorAll: (sel) => body.querySelectorAll(sel),
    },
    addEventListener: (_, fn) => listeners.push(fn),
    removeEventListener: (_, fn) => listeners.splice(listeners.indexOf(fn), 1),
  };
  const post = (data, origin = EDITOR, source = parent) => listeners.forEach((fn) => fn({ data, origin, source }));
  return { win, sent, post, listeners, headline, detail, image, nested };
}

const draft = (data, more = {}) => ({
  v: 1, type: 'sc:draft', org: 'aemxsc', site: 'wknd-adventures', path: '/wknd-next/adventures/a', data, ...more,
});

test('tells only da.live it is ready, and answers sc:connect with the site', () => {
  const p = page();
  connect(p.win);
  assert.deepEqual(p.sent, [{ message: { v: 1, type: 'sc:ready' }, origin: EDITOR }]);
  p.post({ v: 1, type: 'sc:connect', edit: false, accepts: false });
  assert.deepEqual(p.sent[1], { message: { v: 1, type: 'sc:page', site: 'aemxsc/wknd-adventures' }, origin: EDITOR });
});

test('shows a draft in the record fields: text, rich text and image, not a nested record', () => {
  const p = page();
  connect(p.win);
  p.post({ v: 1, type: 'sc:connect' });
  p.post(draft({ headline: 'Surf bc', detail: 'One\nline\n\nTwo', image: { src: './media_1.jpg', alt: 'Wave' } }));
  assert.equal(p.headline.textContent, 'Surf bc');
  assert.deepEqual(p.detail.children.map((c) => c.children.map((n) => (typeof n === 'string' ? n : 'br'))), [['One', 'br', 'line'], ['Two']]);
  assert.equal(p.image.attrs.src, 'https://main--wknd-adventures--aemxsc.aem.page/media_1.jpg');
  assert.equal(p.image.attrs.alt, 'Wave');
  assert.equal(p.nested.textContent, '');
});

test('ignores other origins and frames, other sites and paths, and drafts before sc:connect', () => {
  const p = page();
  connect(p.win);
  p.post(draft({ headline: 'early' }));
  p.post({ v: 1, type: 'sc:connect' }, 'https://main--sc-studio--aemxsc.aem.live');
  p.post(draft({ headline: 'studio' }), 'https://main--sc-studio--aemxsc.aem.live');
  assert.equal(p.sent.length, 1);
  p.post({ v: 1, type: 'sc:connect' });
  p.post(draft({ headline: 'other frame' }), EDITOR, {});
  p.post(draft({ headline: 'other site' }, { site: 'frescopa' }));
  p.post(draft({ headline: 'other record' }, { path: '/wknd-next/adventures/b' }));
  p.post(draft(['x']));
  assert.equal(p.headline.textContent, '');
});

test('does nothing outside a frame', () => {
  const p = page();
  p.win.parent = p.win;
  connect(p.win);
  assert.equal(p.listeners.length, 0);
});

test('imageSrc keeps https only; paragraphsOf splits on blank lines', () => {
  assert.equal(imageSrc('http://x/a.jpg', 'o/s'), '');
  assert.equal(imageSrc('javascript:alert(1)', 'o/s'), '');
  assert.equal(imageSrc(undefined, 'o/s'), '');
  assert.deepEqual(paragraphsOf(' a \n\n\n b\nc '), [['a'], ['b', 'c']]);
});
