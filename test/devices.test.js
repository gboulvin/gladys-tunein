import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEVICE_POLL_FREQUENCIES,
  MUSIC_PLAYBACK_STATE,
  validateMediaItems,
} from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  browse,
  radio,
  search,
  playStation,
  state,
  STATION_UNAVAILABLE_TRIGGER,
} from '../src/devices/radio.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeClient } from './helpers.js';

const config = normalizeConfig({ favorites: 's1, s2' });

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the player is polled once a minute and found from its external_id', () => {
  const gladys = createFakeGladys();
  const device = radio.buildDevice(gladys, config);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(device.should_poll, true);
  assert.equal(findBlueprintByDevice(gladys, device), radio);
});

test('browse lists the favorites folder first, then TuneIn folders', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  const root = await browse(gladys, config, { parentId: null });
  assert.equal(root.items[0].id, 'favorites');
  assert.equal(root.total, 2);
  assert.deepEqual(validateMediaItems(root.items), []);
  const noFavorites = await browse(gladys, normalizeConfig(), { parentId: null });
  assert.equal(noFavorites.total, 1);
});

test('browse opens the favorites and the folders, with paging', async () => {
  const calls = installFakeClient();
  const gladys = createFakeGladys();
  const favorites = await browse(gladys, config, { parentId: 'favorites' });
  assert.deepEqual(
    favorites.items.map((i) => i.id),
    ['s1', 's2'],
  );
  assert.equal(favorites.items[0].type, 'radio');
  assert.equal(favorites.items[0].playable, true);
  assert.deepEqual(validateMediaItems(favorites.items), []);
  const page = await browse(gladys, config, {
    parentId: 'u:https://opml.radiotime.com/x',
    offset: 1,
    limit: 1,
  });
  assert.deepEqual(
    page.items.map((i) => i.id),
    ['s2'],
  );
  assert.equal(page.total, 2);
  assert.ok(calls.some(([name]) => name === 'browse'));
});

test('search answers valid media items', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  const { items } = await search(gladys, { query: 'radio', limit: 1 });
  assert.equal(items.length, 1);
  assert.deepEqual(validateMediaItems(items), []);
  assert.deepEqual((await search(gladys, { query: 'nothing' })).items, []);
});

test('playStation selects the station and publishes it as now playing', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  const station = await playStation(gladys, 's1');
  assert.equal(station.streamUrl, 'https://stream.test/s1.mp3');
  const device = radio.deviceExternalId(gladys);
  assert.equal(gladys.fake.lastState(`${device}:playback_state`), MUSIC_PLAYBACK_STATE.PLAYING);
  assert.equal(gladys.fake.lastState(`${device}:title`), 'Radio One');
});

test('writing the playback state plays the last station, or stops', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  const device = radio.deviceExternalId(gladys);
  await radio.onSetValue(gladys, { value: MUSIC_PLAYBACK_STATE.PLAYING, config });
  assert.equal(state.current.id, 's1', 'the first favorite by default');
  await radio.onSetValue(gladys, { value: MUSIC_PLAYBACK_STATE.IDLE, config });
  assert.equal(state.current, null);
  assert.equal(gladys.fake.lastState(`${device}:playback_state`), MUSIC_PLAYBACK_STATE.IDLE);
  await radio.onSetValue(gladys, { value: MUSIC_PLAYBACK_STATE.PLAYING, config });
  assert.equal(state.current.id, 's1', 'the last station is resumed');
});

test('playing with nothing to resume is an error the user sees', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  await assert.rejects(
    radio.onSetValue(gladys, { value: MUSIC_PLAYBACK_STATE.PLAYING, config: normalizeConfig() }),
    /No station to play/,
  );
});

test('a station that stops answering fires station_unavailable once', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  await radio.onPoll(gladys);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'nothing selected, nothing to check');
  await playStation(gladys, 's1');
  await radio.onPoll(gladys);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'still reachable');

  installFakeClient({ failTune: true });
  state.current = { id: 's1', title: 'Radio One' };
  await radio.onPoll(gladys);
  await radio.onPoll(gladys);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'fired once, not at every poll');
  assert.equal(gladys.fake.sceneEvents[0].key, STATION_UNAVAILABLE_TRIGGER);
  assert.deepEqual(gladys.fake.sceneEvents[0].data, {
    station_id: 's1',
    station_name: 'Radio One',
  });
});

test('the test_connection action reports TuneIn in four languages', async () => {
  installFakeClient();
  const message = await radio.actions.test_connection();
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(message[lang], `message.${lang}`);
  }
});
