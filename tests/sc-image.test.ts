import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentBase, imageOf } from '../src/lib/sc-image.ts';
import { recordImage, type ScConfig } from '../src/lib/sc.ts';

const config: ScConfig = {
  org: 'aemxsc', site: 'wknd-adventures', root: '/app', tier: 'live', api: 'https://api.test', daSc: 'https://dasc.test', bridge: '',
};

test('an image is read in either shape, and a site-relative path is resolved per tier', () => {
  const base = contentBase('aemxsc', 'wknd-adventures', 'preview');
  assert.equal(base, 'https://main--wknd-adventures--aemxsc.aem.page/');
  assert.deepEqual(imageOf({ src: './media_1a2b.webp', alt: ' Torres ' }, base),
    { src: 'https://main--wknd-adventures--aemxsc.aem.page/media_1a2b.webp', alt: 'Torres' });
  assert.deepEqual(imageOf('https://cdn.example/x.jpg'), { src: 'https://cdn.example/x.jpg', alt: '' });
  assert.deepEqual(imageOf('http://insecure.example/x.jpg'), { src: '', alt: '' }, 'https only');
  assert.deepEqual(imageOf(null), { src: '', alt: '' });
  assert.deepEqual(imageOf({ alt: 'no src' }), { src: '', alt: '' });
});

test('recordImage: the record\'s image, alt from the Image or the older imageAlt field', () => {
  assert.deepEqual(recordImage({ image: { src: './media_9.webp', alt: 'Kayaks' } }, 'live', config),
    { src: 'https://main--wknd-adventures--aemxsc.aem.live/media_9.webp', alt: 'Kayaks' });
  assert.deepEqual(recordImage({ image: 'https://cdn.example/a.jpg', imageAlt: 'Ski touring' }, 'preview', config),
    { src: 'https://cdn.example/a.jpg', alt: 'Ski touring' });
  assert.deepEqual(recordImage({}, 'live', config), { src: '', alt: '' });
});
