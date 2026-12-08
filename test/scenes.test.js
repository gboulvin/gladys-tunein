import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { state } from '../src/devices/radio.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeClient } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const outputKeys = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

test('play_station accepts a station id and returns only declared outputs', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.play_station(gladys, { fields: { station: 'S1' }, config });
  assert.deepEqual(outputs, {
    playing: true,
    station_id: 's1',
    station_name: 'Radio One',
    stream_url: 'https://stream.test/s1.mp3',
  });
  assert.deepEqual(Object.keys(outputs).sort(), outputKeys('play_station').sort());
});

test('play_station searches a name, and reports an unknown one through its output', async () => {
  const calls = installFakeClient();
  const gladys = createFakeGladys();
  const found = await SCENE_ACTIONS.play_station(gladys, { fields: { station: 'radio' }, config });
  assert.equal(found.station_id, 's1');
  assert.ok(calls.some(([name, arg]) => name === 'search' && arg === 'radio'));
  // Not a failure: the scene author gates the next actions on `playing`.
  const missing = await SCENE_ACTIONS.play_station(gladys, {
    fields: { station: 'nothing' },
    config,
  });
  assert.equal(missing.playing, false);
  assert.deepEqual(Object.keys(missing).sort(), outputKeys('play_station').sort());
});

test('play_station fails when TuneIn has no stream, and fires no scene event', async () => {
  installFakeClient({ failTune: true });
  const gladys = createFakeGladys();
  await assert.rejects(
    SCENE_ACTIONS.play_station(gladys, { fields: { station: 's1' }, config }),
    /offline/,
  );
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('stop_playback tells whether a station was selected', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  assert.deepEqual(await SCENE_ACTIONS.stop_playback(gladys, { fields: {}, config }), {
    stopped: false,
  });
  await SCENE_ACTIONS.play_station(gladys, { fields: { station: 's1' }, config });
  assert.deepEqual(await SCENE_ACTIONS.stop_playback(gladys, { fields: {}, config }), {
    stopped: true,
  });
  assert.equal(state.current, null);
});

test('station_unavailable data only carries declared keys', async () => {
  const { radio } = await import('../src/devices/radio.js');
  installFakeClient({ failTune: true });
  const gladys = createFakeGladys();
  state.current = { id: 's1', title: 'Radio One' };
  await radio.onPoll(gladys);
  const trigger = manifest.scene_triggers.find((t) => t.key === 'station_unavailable');
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const [key, value] of Object.entries(gladys.fake.sceneEvents[0].data)) {
    assert.ok(declared.includes(key), `data.${key} is not declared`);
    assert.equal(typeof value, 'string');
  }
});
