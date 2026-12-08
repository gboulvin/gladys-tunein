import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTuneInClient, isStationId, toEntry } from '../src/tunein.js';

// A client whose fetch answers the given JSON and records the requested URLs.
function clientAnswering(body, { ok = true, status = 200, head } = {}) {
  const urls = [];
  const fetchImpl = async (url) => {
    urls.push(String(url));
    return { ok, status, json: async () => ({ head: head ?? { status: '200' }, body }) };
  };
  return { client: createTuneInClient({ fetchImpl }), urls };
}

test('isStationId only accepts sNNN ids', () => {
  assert.ok(isStationId('s24896'));
  assert.ok(!isStationId('p123'));
  assert.ok(!isStationId(undefined));
});

test('toEntry maps stations and folders, and ignores the rest', () => {
  assert.equal(toEntry({ type: 'audio', guide_id: 's1', text: 'A', subtext: 'B' }).kind, 'station');
  assert.equal(
    toEntry({ type: 'link', text: 'F', URL: 'https://opml.radiotime.com/x' }).kind,
    'folder',
  );
  assert.equal(toEntry({ type: 'audio', guide_id: 'p1', text: 'Show' }), null);
  assert.equal(toEntry({ type: 'text' }), null);
});

test('browse flattens sections and asks for JSON', async () => {
  const { client, urls } = clientAnswering([
    { text: 'Section', children: [{ type: 'audio', guide_id: 's1', text: 'One' }] },
    { type: 'link', text: 'Music', URL: 'http://opml.radiotime.com/Browse.ashx?c=music' },
  ]);
  const entries = await client.browse(null);
  assert.deepEqual(
    entries.map((e) => e.kind),
    ['station', 'folder'],
  );
  assert.match(urls[0], /Browse\.ashx\?render=json/);
});

test('browse follows a folder over https, and refuses foreign hosts', async () => {
  const { client, urls } = clientAnswering([]);
  await client.browse('u:http://opml.radiotime.com/Browse.ashx?c=music');
  assert.match(urls[0], /^https:\/\/opml\.radiotime\.com\/Browse\.ashx\?c=music&render=json/);
  await assert.rejects(client.browse('u:https://evil.example/x'), /outside TuneIn/);
  await assert.rejects(client.browse('u:https://evilradiotime.com/x'), /outside TuneIn/);
  await assert.rejects(client.browse('s1'), /Unknown folder/);
  assert.equal(urls.length, 1, 'nothing fetched for a refused address');
});

test('search keeps the stations only', async () => {
  const { client } = clientAnswering([
    { type: 'audio', guide_id: 's1', text: 'One' },
    { type: 'link', text: 'Folder', URL: 'https://opml.radiotime.com/x' },
  ]);
  assert.deepEqual(
    (await client.search('one')).map((e) => e.id),
    ['s1'],
  );
});

test('tune resolves the stream, and fails without one', async () => {
  assert.equal(
    await clientAnswering([{ element: 'audio', url: 'https://s.test/a.mp3' }]).client.tune('s1'),
    'https://s.test/a.mp3',
  );
  await assert.rejects(clientAnswering([]).client.tune('s1'), /No stream/);
});

test('describe falls back to the id when the answer has no name', async () => {
  assert.equal((await clientAnswering([{}]).client.describe('s1')).title, 's1');
  const named = await clientAnswering([
    { element: 'station', name: 'One', slogan: 'Hi', logo: 'https://i/x.png' },
  ]).client.describe('s1');
  assert.equal(named.title, 'One');
  assert.equal(named.subtitle, 'Hi');
});

test('HTTP and API errors are raised', async () => {
  await assert.rejects(
    clientAnswering([], { ok: false, status: 503 }).client.tune('s1'),
    /HTTP 503/,
  );
  await assert.rejects(
    clientAnswering([], { head: { status: '400', fault: 'Bad id' } }).client.tune('s1'),
    /Bad id/,
  );
});
