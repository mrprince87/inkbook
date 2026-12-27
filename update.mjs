import assert from 'node:assert/strict';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const endpoint = 'https://itunes.apple.com/lookup?id=6794263817&country=us';
const versionPattern = /^\d+(?:\.\d+){0,2}$/;
const heading = '# InkBook release history\n\nPublic iOS releases observed on the [US App Store](https://apps.apple.com/us/app/id6794263817), newest first.\n\n';

function replaceSection(text, name, body) {
  const start = '<!-- ' + name + ' -->';
  const end = '<!-- /' + name + ' -->';
  assert.equal(text.split(start).length, 2);
  assert.equal(text.split(end).length, 2);
  assert(text.indexOf(start) < text.indexOf(end));
  return text.slice(0, text.indexOf(start) + start.length) + '\n' + body + '\n' + text.slice(text.indexOf(end));
}

function appleImage(url) {
  assert.equal(typeof url, 'string');
  assert.match(url, /^https:\/\/is\d+-ssl\.mzstatic\.com\/image\/thumb\/[A-Za-z0-9_./%~-]+$/);
  return url;
}

// Match the subject, not Apple's ordering. Unrecognized images still appear in store order.
const subjects = [
  ['home', 'Home feed with a live pairing, table number and round timer'],
  ['lore-counter', 'Two-player lore counter with the round timer between the scores'],
  ['standings', 'Tournament standings with points and records by round'],
  ['explore-stores', 'Explore map showing nearby stores and events'],
  ['dlc-london-win-rates', 'Ink combinations, win rates and match counts at DLC London'],
  ['share-recap', 'Tournament recap card with options for sharing results'],
];

function featureGroup(file, readme, index) {
  // New store screenshots often carry descriptive filenames. Only override store
  // order if one feature section has a unique best match.
  const words = file.toLowerCase().split(/[^a-z]+/).filter(w => w.length >= 4);
  const scores = ['day', 'between', 'history'].map(name => {
    const block = readme.split('<!-- ' + name + ' -->')[1]?.split('<!-- /' + name + ' -->')[0] || '';
    const terms = new Set(block.toLowerCase().split(/[^a-z]+/));
    return words.filter(word => terms.has(word)).length;
  });
  const live = scores[0], other = Math.max(scores[1], scores[2]);
  return live === other ? Number(index >= 3) : Number(live < other);
}

function galleries(urls, readme) {
  assert(Array.isArray(urls) && urls.length > 0 && urls.length <= 10);
  const groups = [[], []];
  urls.forEach((url, index) => {
    const file = appleImage(url).split('/').at(-2).replace(/^\d+-/, '').replace(/\.[^.]+$/, '');
    const rank = subjects.findIndex(([name]) => file === name);
    const alt = subjects[rank]?.[1] ?? 'InkBook on iPhone, App Store screenshot ' + (index + 1);
    const group = rank < 0 ? featureGroup(file, readme, index) : Number(rank >= 3);
    groups[group].push({ order: rank < 0 ? subjects.length + index : rank,
      image: '<img src="' + url + '" width="31%" alt="' + alt + '">' });
  });
  return groups.map(group => {
    const images = group.sort((a, b) => a.order - b.order).map(item => item.image);
    const rows = [];
    while (images.length) rows.push('<p align="center">\n  ' + images.splice(0, 3).join('\n  ') + '\n</p>');
    return rows.join('\n\n');
  });
}

export function updateGalleries(readme, urls) {
  const [gallery, more] = galleries(urls, readme);
  return replaceSection(replaceSection(readme, 'gallery', gallery), 'more', more);
}

function notes(text, version) {
  assert(typeof text === 'string' && text.trim() && text.length <= 5000);
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines[0].toLowerCase().replace(/^(?:version\s+|v)/, '') === version) lines.shift();
  assert(lines.length, 'Missing release notes');
  // Store copy is plain text. Keep it out of Markdown links, HTML and mentions.
  return lines.map(line => '- ' + line.replace(/^[-*•]\s+/, '')
    .replace(/[&<>@#!*_`~|\[\]\\]/g, c => '&#' + c.codePointAt(0) + ';')).join('\n');
}

export function render(data, readme, history = heading, now = new Date()) {
  assert.equal(data.resultCount, 1);
  assert.equal(data.results.length, 1);
  const app = data.results[0];
  assert.equal(app.trackId, 6794263817);
  assert.equal(app.bundleId, 'com.ink.book');
  const { version, currentVersionReleaseDate: timestamp } = app;
  assert.match(version, versionPattern);
  assert.match(timestamp, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  const date = new Date(timestamp);
  assert(date <= now && date.toISOString().replace('.000Z', 'Z') === timestamp);
  assert(history.startsWith(heading));
  const entries = history.slice(heading.length);
  const current = entries.match(/^## (\d+(?:\.\d+){0,2}) · /)?.[1];
  assert(!entries || current, 'Unexpected history format');
  if (current) {
    assert(version.localeCompare(current, 'en', { numeric: true }) >= 0, 'Stale listing');
  }
  const released = date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
  const month = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const bullets = notes(app.releaseNotes, version);
  const entry = version + ' · ' + released + '\n\n' + bullets;
  const older = entries.split(/(?=^## )/m).slice(1).join('');
  const prior = current === version ? older : entries;
  const archive = heading + '## ' + entry + '\n' + (prior ? '\n' + prior : '');
  const release = '## What’s new in ' + version + '\n\n' + released + ' · [All releases](RELEASES.md)\n\n'
    + bullets + '\n\n<!-- US App Store listing verified in ' + month + ' -->';
  const icon = app.artworkUrl100
    ? '<p align="center"><img src="' + appleImage(app.artworkUrl100) + '" width="80" alt="InkBook"></p>'
    : '';
  readme = updateGalleries(readme, app.screenshotUrls);
  const sections = { icon, release };
  for (const [name, body] of Object.entries(sections)) readme = replaceSection(readme, name, body);
  return { readme, history: archive };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { featureInput } = await import('./features.mjs');
  const response = await fetch(endpoint, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  assert(response.ok, 'Apple returned HTTP ' + response.status);
  const data = await response.json();
  const output = render(data, readFileSync('README.md', 'utf8'), readFileSync('RELEASES.md', 'utf8'));
  writeFileSync('README.md', output.readme);
  writeFileSync('RELEASES.md', output.history);
  if (process.env.GITHUB_OUTPUT && featureInput(data.results[0], output.readme)) {
    const { version, description, releaseNotes, screenshotUrls } = data.results[0];
    writeFileSync(process.env.RUNNER_TEMP + '/feature-source.json', JSON.stringify({ version, description, releaseNotes, screenshotUrls }));
    appendFileSync(process.env.GITHUB_OUTPUT, 'features=true\n');
  }
}
