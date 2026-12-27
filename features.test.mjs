import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refresh, featureInput } from './features.mjs';

const template = `Intro
<!-- day -->
**Find your table.** See your opponent on Home.
<!-- /day -->
<!-- between -->
**Find events.** Explore nearby stores.
<!-- /between -->
<!-- history -->
See your past matches.
<!-- /history -->
<!-- features: pending -->
Footer`;
const app = { version: '2.0', description: 'Explore nearby stores.', releaseNotes: '2.0\n- Follow stores.\n- Bug fixes' };
const addition = { target: 'add-between', evidence: 'Follow stores.', title: 'Follow stores', text: 'Follow your favorite stores.' };
const propose = (edits, supported = true) => async (_, input) => input.target ? { supported } : { edits };

test('adds features, keeps them after a new release and revises the right paragraph', async () => {
  const first = await refresh(template, app, propose([addition, addition]));
  assert.equal(first.match(/Follow stores/g).length, 1);
  assert.match(first, /Explore nearby stores\.\n\n\*\*Follow stores\.\*\* Follow your favorite stores\.\n<!-- \/between -->/);
  const evidence = 'Follow stores and players.';
  const next = await refresh(first, { ...app, version: '2.1', releaseNotes: evidence },
    propose([{ ...addition, target: 'between1', evidence, text: 'Follow your favorite stores and players.' }]));
  assert.match(next, /Follow your favorite stores and players/);
  assert.doesNotMatch(next, /Follow your favorite stores\./);
  assert.match(next, /See your opponent on Home/);
  assert.match(next, /See your past matches/);
  assert(next.startsWith('Intro') && next.endsWith('Footer'));
});

test('skips unchanged copy and bug-fix-only releases but detects listing corrections', async () => {
  const current = await refresh(template, app, propose([]));
  for (const releaseNotes of [app.releaseNotes, 'Bug fixes', 'Minor bug fixes and performance improvements.']) {
    assert.equal(featureInput({ ...app, releaseNotes }, current), null);
  }
  const edit = { ...app, description: app.description + '\nFollow stores.' };
  assert(featureInput(edit, current));
  assert(featureInput({ ...app, releaseNotes: 'Add store alerts.' }, current));
});

test('rejects fabricated evidence, unsupported claims, markup and invalid targets', async () => {
  for (const change of [{ evidence: 'Save everything.' }, { title: '[link](example.org)' },
    { text: '<!-- /day -->' }, { target: 'release' }, { evidence: 'Bug fixes' }, { text: 'Visit example.org for details.' }]) {
    const result = await refresh(template, app, propose([{ ...addition, ...change }]));
    assert.equal(result, await refresh(template, app, propose([])));
  }
  assert.doesNotMatch(await refresh(template, app, propose([addition], false)), /Follow stores/);
});

test('failed inference stays retryable and missing section markers are rejected', async () => {
  await assert.rejects(refresh(template, app, async () => { throw Error('offline'); }), /offline/);
  assert(featureInput(app, template));
  assert.throws(() => featureInput(app, template.replace('<!-- /day -->', '')));
});

test('handles a copied bold heading without allowing markup in the body', async () => {
  const result = await refresh(template, app, propose([{
    ...addition, title: '**Follow stores.**', text: '**Follow stores.** Follow your favorite stores.',
  }]));
  assert.match(result, /\*\*Follow stores\.\*\* Follow your favorite stores\./);
});
