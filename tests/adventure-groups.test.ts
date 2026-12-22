import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ungroup } from '../src/lib/adventure-groups.ts';

const flat = {
  pretitle: 'Surf · 7 days',
  headline: 'Find your line',
  detail: 'Warm water.',
  image: { src: './media_1.jpg', alt: 'Waves' },
  callToAction: 'Book a spot',
  ctaUrl: 'https://wknd-adventures.com/surf',
  layout: 'standard',
  order: 2,
};

test('a grouped adventure reads like a flat one', () => {
  const grouped = {
    card: {
      pretitle: flat.pretitle, headline: flat.headline, detail: flat.detail, image: flat.image,
    },
    booking: { callToAction: flat.callToAction, ctaUrl: flat.ctaUrl },
    layout: 'standard',
    order: 2,
  };
  assert.deepEqual(ungroup(grouped), flat);
});

test('a flat adventure is unchanged; a group that is not an object is dropped', () => {
  assert.deepEqual(ungroup(flat), flat);
  assert.deepEqual(ungroup({ card: 'x', headline: 'H' }), { headline: 'H' });
});
