// -----------------------------------------------------------------------------
// Dashboard widget: what the TuneIn player is on, with shortcuts to the
// favorite stations. Declared in the manifest `widgets`, registered by index.js
// (`onWidgetGet`, `onWidgetAction`). Declarative content, no HTML.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { playStation, stopPlayback, state } from './devices/radio.js';

const logger = createLogger({ name: 'widgets' });

export const NOW_PLAYING_WIDGET = 'now_playing';

// Each button needs its own action key: `play_1`, `play_2`...
const ACTIONS = { PLAY_PREFIX: 'play_', STOP: 'stop' };

// Buttons shown at most: the widget has a content budget.
const MAX_FAVORITE_BUTTONS = 4;

const text = (en, fr, de, es) => ({ en, fr, de, es });

export const WIDGETS = {
  [NOW_PLAYING_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${NOW_PLAYING_WIDGET}`);
      const { current } = state;
      const components = [
        {
          type: 'status',
          items: [
            {
              label: text('Station', 'Station', 'Sender', 'Emisora'),
              icon: 'radio',
              value: current
                ? current.title.slice(0, 40)
                : text('Nothing selected', 'Aucune sélection', 'Keine Auswahl', 'Sin selección'),
              color: current ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
            },
          ],
        },
      ];
      if (current?.subtitle) {
        components.push({ type: 'text', text: current.subtitle.slice(0, 80), variant: 'caption' });
      }
      config.favoriteIds.slice(0, MAX_FAVORITE_BUTTONS).forEach((stationId, index) => {
        const known = state.entries.get(stationId);
        components.push({
          type: 'button',
          label: (known?.title ?? stationId).slice(0, 30),
          icon: 'play',
          style: current?.id === stationId ? 'primary' : 'secondary',
          // Params are declared HERE and sent back as-is.
          action: { key: `${ACTIONS.PLAY_PREFIX}${index + 1}`, params: { station: stationId } },
        });
      });
      if (current) {
        components.push({
          type: 'button',
          label: text('Stop', 'Arrêter', 'Stopp', 'Detener'),
          icon: 'square',
          style: 'danger',
          action: { key: ACTIONS.STOP },
        });
      }
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, params, config }) {
      logger.info(`onWidgetAction <- ${NOW_PLAYING_WIDGET}.${actionKey}`);
      if (/^play_\d+$/.test(actionKey) && config.favoriteIds.includes(params.station)) {
        const station = await playStation(gladys, params.station);
        return text(
          `Playing ${station.title}`,
          `Lecture de ${station.title}`,
          `Wiedergabe von ${station.title}`,
          `Reproduciendo ${station.title}`,
        );
      }
      if (actionKey === ACTIONS.STOP) {
        await stopPlayback(gladys);
        return text('Stopped', 'Arrêté', 'Gestoppt', 'Detenido');
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

// Ask the core to re-pull the widgets now instead of waiting for the TTL.
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
