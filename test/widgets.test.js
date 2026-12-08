import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { NOW_PLAYING_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { loadFavorites, playStation, state } from '../src/devices/radio.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeClient } from './helpers.js';

const config = normalizeConfig({ favorites: 's1, s2' });
const widget = WIDGETS[NOW_PLAYING_WIDGET];
const getContent = (gladys) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });
const buttons = (content) => content.components.filter((c) => c.type === 'button');

test('the idle content is valid and offers the favorites', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  await loadFavorites(config);
  const content = await getContent(gladys);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.deepEqual(
    buttons(content).map((b) => b.label),
    ['Radio One', 'Radio Two'],
  );
});

test('the playing content shows the station and a stop button', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  await playStation(gladys, 's1');
  const content = await getContent(gladys);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(buttons(content).some((b) => b.action.key === 'stop'));
});

test('every button action is handled and answers a short toast', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  await playStation(gladys, 's1');
  for (const { action } of buttons(await getContent(gladys))) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params ?? {},
      settings: {},
      config,
    });
    for (const lang of ['en', 'fr', 'de', 'es']) {
      assert.ok(message[lang] && message[lang].length <= 200, `toast.${lang}`);
    }
  }
  assert.equal(state.current, null, 'the last button stops the player');
});

test('a station that is not a favorite cannot be played from the widget', async () => {
  installFakeClient();
  const gladys = createFakeGladys();
  await assert.rejects(
    widget.action(gladys, {
      actionKey: 'play_1',
      params: { station: 's999' },
      settings: {},
      config,
    }),
    /Unknown widget action/,
  );
});

test('an unknown widget action fails', async () => {
  await assert.rejects(
    widget.action(createFakeGladys(), { actionKey: 'nope', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
