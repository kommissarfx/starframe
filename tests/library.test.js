import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchStars, refreshLibrary, normalizeUsername } from '../src/library.js';

const repo = id => ({ id, full_name: 'space/repo-' + id, name: 'repo-' + id, stargazers_count: id, topics: [] });
const response = (records, more) => new Response(JSON.stringify(records), {
  headers: more ? {link: '<https://api.github.com/users/space/starred?page=2>; rel="next"'} : {}
});

test('imports every page in star order and deduplicates repositories', async () => {
  const calls = [];
  const pages = [response([repo(3), repo(2)], true), response([repo(2), repo(1)])];
  const items = await fetchStars('@space', async url => { calls.push(String(url)); return pages.shift(); });
  assert.deepEqual(items.map(r => r.id), [3, 2, 1]);
  assert.match(calls[0], /users\/space\/starred/);
  assert.match(calls[1], /page=2/);
});

test('fails the entire import if GitHub rejects a later page', async () => {
  const pages = [response([repo(1)], true), new Response(null, {status: 403})];
  await assert.rejects(fetchStars('space', async () => pages.shift()), /limit/i);
});

test('refresh preserves collection membership for stars still present', () => {
  const existing = {collections: [{id: 'study', name: 'Study', members: [1, 2]}]};
  const updated = refreshLibrary(existing, [repo(2), repo(3)]);
  assert.deepEqual(updated.collections[0].members, [2]);
  assert.deepEqual(existing.collections[0].members, [1, 2]);
});

test('normalizes account names and rejects URL paths', () => {
  assert.equal(normalizeUsername(' @Space '), 'space');
  assert.throws(() => normalizeUsername('space/other'));
});
