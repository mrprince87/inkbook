import { test } from 'node:test';
import assert from 'node:assert/strict';
import { render } from './update.mjs';

const template = 'Intro\n<!-- icon -->\n<!-- /icon -->\n<!-- gallery -->\n<!-- /gallery -->\nStory\n<!-- more -->\n<!-- /more -->\n<!-- release -->\n<!-- /release -->\nEnd';
const now = new Date('2025-04-02T00:00:00Z');

function listing(version, overrides = {}) {
  return {
    resultCount: 1,
    results: [{
      trackId: 6794263817, bundleId: 'com.ink.book', version,
      currentVersionReleaseDate: '2025-04-01T20:00:00Z',
      releaseNotes: version + '\n- Updated view',
      screenshotUrls: ['https://is1-ssl.mzstatic.com/image/thumb/test.jpg'],
      ...overrides,
    }],
  };
}

const first = render(listing('1.2.9'), template, undefined, now);

test('unchanged listing stays byte-identical and preserves the feature descriptions', () => {
  assert.deepEqual(render(listing('1.2.9'), first.readme, first.history, now), first);
  assert.match(first.readme, /Intro[\s\S]+Story[\s\S]+End$/);
});

test('new versions appear once, newest first, including double digits', () => {
  const next = render(listing('1.2.10'), first.readme, first.history, now);
  const last = render(listing('1.3'), next.readme, next.history, now);
  assert.deepEqual(last.history.match(/^## [\d.]+/gm), ['## 1.3', '## 1.2.10', '## 1.2.9']);
  assert.deepEqual(render(listing('1.3'), last.readme, last.history, now), last);
  assert.doesNotMatch(last.readme, /1\.2\.9/);
  assert.throws(() => render(listing('1.2.9'), next.readme, next.history, now), /Stale/);
});

test('same-version store edits refresh the gallery and replace only the latest notes', () => {
  const next = render(listing('1.2.10'), first.readme, first.history, now);
  const edit = listing('1.2.10', {
    releaseNotes: 'Updated <details> @name ![image](x)',
    screenshotUrls: ['https://is2-ssl.mzstatic.com/image/thumb/new.jpg'],
  });
  const updated = render(edit, next.readme, next.history, now);
  assert.match(updated.readme, /new\.jpg/);
  assert.doesNotMatch(updated.history, /<details>|@name|!\[image\]/);
  assert.equal(updated.history.match(/Updated view/g).length, 1);
  assert.equal(updated.history.match(/1\.2\.10/g).length, 1);
});

test('wrong app, incomplete data, invalid dates and non-Apple images fail closed', () => {
  for (const change of [
    { artworkUrl100: 'https://example.org/icon.jpg' }, { trackId: 0 }, { bundleId: 'another.app' }, { version: 'unknown' },
    { releaseNotes: '' }, { screenshotUrls: [] }, { screenshotUrls: ['https://example.org/a'] },
    { currentVersionReleaseDate: '2025-04-03T20:00:00Z' },
    { currentVersionReleaseDate: '2025-02-31T20:00:00Z' },
  ]) {
    assert.throws(() => render(listing('1.3', change), first.readme, first.history, now));
  }
  assert.throws(() => render({ resultCount: 0, results: [] }, first.readme, first.history, now));
  assert.throws(() => render(listing('1.3'), 'Missing markers', first.history, now));
});

test('screens follow their features when Apple reorders or adds images', () => {
  const root = 'https://is1-ssl.mzstatic.com/image/thumb/';
  const names = ['03-share-recap', '05-lore-counter', '02-home', '01-explore-stores', '07-new'];
  const app = listing('1.3', {
    artworkUrl100: root + 'icon.jpg',
    screenshotUrls: names.map(name => root + name + '.png/320x480bb.jpg'),
  });
  const { readme } = render(app, first.readme, first.history, now);
  assert.match(readme, /icon\.jpg.*02-home.*05-lore-counter.*Story.*01-explore-stores.*03-share-recap.*07-new/s);
  assert.equal(readme.match(/320x480bb/g).length, names.length);
  assert.doesNotMatch(readme, /test\.jpg/);
});

test('new screenshots follow a matching feature even when first in the listing', () => {
  const guide = template.replace('Story', 'Story\n<!-- between -->\nFollow stores.\n<!-- /between -->');
  const { readme } = render(listing('1.3', {
    screenshotUrls: ['https://is1-ssl.mzstatic.com/image/thumb/01-follow-stores.png/320x480bb.jpg'],
  }), guide, undefined, now);
  assert.match(readme, /Story.*follow-stores/s);
});
