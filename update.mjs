import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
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

function screenshot(url, index) {
  assert.equal(typeof url, 'string');
  assert.match(url, /^https:\/\/is\d+-ssl\.mzstatic\.com\/image\/thumb\/[A-Za-z0-9_./%~-]+$/);
  return '<img src="' + url + '" width="31%" alt="InkBook on iPhone, App Store screenshot ' + (index + 1) + '">';
}

function gallery(urls) {
  assert(Array.isArray(urls) && urls.length > 0 && urls.length <= 10);
  const images = urls.map(screenshot);
  // Lead with the opening, middle and closing examples from the store.
  const featured = new Set([0, Math.floor((images.length - 1) / 2), images.length - 1]);
  const rest = images.filter((_, index) => !featured.has(index));
  const row = items => '<p align="center">\n  ' + items.join('\n  ') + '\n</p>';
  const blocks = [row([...featured].map(index => images[index]))];
  if (rest.length) {
    blocks.push('<details>\n<summary>More App Store screenshots</summary>');
    while (rest.length) blocks.push(row(rest.splice(0, 3)));
    blocks.push('</details>');
  }
  return blocks.join('\n\n');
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
  const release = '## Latest iOS release\n\n**' + version + '** · ' + released + '\n\n' + bullets
    + '\n\n[Release history](RELEASES.md) · US App Store listing verified in ' + month;
  const updated = replaceSection(readme, 'gallery', gallery(app.screenshotUrls));
  return { readme: replaceSection(updated, 'release', release), history: archive };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const response = await fetch(endpoint, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  assert(response.ok, 'Apple returned HTTP ' + response.status);
  const output = render(await response.json(), readFileSync('README.md', 'utf8'), readFileSync('RELEASES.md', 'utf8'));
  writeFileSync('README.md', output.readme);
  writeFileSync('RELEASES.md', output.history);
}
