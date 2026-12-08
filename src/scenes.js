// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions`, handled here by the same key, registered by
// index.js with `gladys.onSceneAction`. Fields arrive resolved; the returned
// object holds the declared scalar `outputs`; a throw fails this action only.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { playStation, resolveStation, stopPlayback } from './devices/radio.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Select a station and return its stream address, for an action that can
  // play a URL (a speaker, a TV...).
  async play_station(gladys, { fields }) {
    logger.info(`Scene action play_station <- ${fields.station}`);
    const stationId = await resolveStation(gladys, fields.station);
    if (!stationId) {
      // Not a failure: the scene author gates the next actions on `playing`.
      return { playing: false, station_id: '', station_name: '', stream_url: '' };
    }
    const station = await playStation(gladys, stationId);
    return {
      playing: true,
      station_id: station.id,
      station_name: station.title,
      stream_url: station.streamUrl,
    };
  },

  async stop_playback(gladys) {
    logger.info('Scene action stop_playback');
    return { stopped: await stopPlayback(gladys) };
  },
};
