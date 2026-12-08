// -----------------------------------------------------------------------------
// Device type: RADIO PLAYER (music category).
//
// One virtual player "TuneIn" for the whole account. It carries the catalog
// (browse and search, answered by the TuneIn API), remembers the station the
// user picked and publishes it as "now playing". TuneIn only streams: the
// address of the stream is handed to the scenes (see src/scenes.js), which can
// send it to a speaker.
//
// The device is polled once a minute: while a station is selected it is tuned
// again, and a station that stopped answering fires the `station_unavailable`
// scene trigger (a fact observed on the service, never a consequence of a
// command, so no scene can loop through it).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
  MUSIC_MEDIA_TYPES,
  MUSIC_PLAYBACK_STATE,
} from '@gladysassistant/integration-sdk';
import { createTuneInClient } from '../tunein.js';

const DEVICE_TYPE = 'radio';
const logger = createLogger({ name: DEVICE_TYPE });

// Unique id of the player: one per account, so a constant. Forever.
const PLATFORM_DEVICE_ID = 'player';

// Scene trigger key, as declared in the manifest. Keys are forever.
export const STATION_UNAVAILABLE_TRIGGER = 'station_unavailable';

export const FAVORITES_FOLDER = 'favorites';

const FEATURE = {
  PLAYBACK_STATE: 'playback_state',
  TITLE: 'title',
  ARTIST: 'artist',
  ARTWORK: 'artwork',
};

// Shared mutable state: the client (replaced by the tests) and the station
// the player is on.
export const state = {
  client: createTuneInClient(),
  current: null, // { id, title, subtitle, image, streamUrl }
  lastStation: null, // what "play" resumes after a stop
  unavailableNotified: false,
  entries: new Map(), // id -> entry seen while browsing, to name a station
};

const text = (en, fr, de, es) => ({ en, fr, de, es });

function remember(entries) {
  for (const entry of entries) {
    if (entry.kind === 'station') {
      state.entries.set(entry.id, entry);
    }
  }
  return entries;
}

async function entryOf(stationId) {
  const known = state.entries.get(stationId);
  if (known) {
    return known;
  }
  try {
    return remember([await state.client.describe(stationId)])[0];
  } catch (err) {
    // The name is cosmetic: playing must not fail on it.
    logger.warn(`Could not describe ${stationId}: ${err.message}`);
    return { kind: 'station', id: stationId, title: stationId, subtitle: null, image: null };
  }
}

export function toMediaItem(gladys, entry) {
  const isStation = entry.kind === 'station';
  return {
    id: entry.id,
    type: isStation ? MUSIC_MEDIA_TYPES.RADIO : MUSIC_MEDIA_TYPES.FOLDER,
    title: entry.title,
    subtitle: entry.subtitle,
    artwork_key: entry.image ? gladys.artworkKey(entry.image) : null,
    browsable: !isStation,
    playable: isStation,
  };
}

/** Catalog page of the player: the favorites first, then TuneIn's own folders. */
export async function browse(gladys, config, { parentId, offset = 0, limit = 50 }) {
  let entries;
  if (parentId === FAVORITES_FOLDER) {
    entries = await Promise.all(config.favoriteIds.map((id) => entryOf(id)));
  } else if (parentId === null || parentId === undefined) {
    const folders = remember(await state.client.browse(null));
    const favorites = {
      kind: 'folder',
      id: FAVORITES_FOLDER,
      title: 'Favorites',
      subtitle: null,
      image: null,
    };
    entries = config.favoriteIds.length > 0 ? [favorites, ...folders] : folders;
  } else {
    entries = remember(await state.client.browse(parentId));
  }
  const page = entries.slice(offset, offset + limit);
  return { items: page.map((entry) => toMediaItem(gladys, entry)), total: entries.length };
}

export async function search(gladys, { query, limit = 20 }) {
  const entries = remember(await state.client.search(query));
  return { items: entries.slice(0, limit).map((entry) => toMediaItem(gladys, entry)) };
}

async function publishPlaying(gladys, current) {
  await gladys.publishNowPlaying(deviceExternalId(gladys), {
    playback_state: MUSIC_PLAYBACK_STATE.PLAYING,
    title: current.title,
    artist: current.subtitle ?? '',
    artwork_url: current.image,
  });
}

/**
 * Select a station: tune it, publish it as now playing, and resolve what the
 * scenes need ({ id, title, streamUrl }). Throws when TuneIn has no stream.
 */
export async function playStation(gladys, stationId) {
  const entry = await entryOf(stationId);
  const streamUrl = await state.client.tune(stationId);
  state.current = { ...entry, streamUrl };
  state.lastStation = stationId;
  state.unavailableNotified = false;
  await publishPlaying(gladys, state.current);
  return state.current;
}

/** Deselect the station and publish the idle player. */
export async function stopPlayback(gladys) {
  const wasPlaying = state.current !== null;
  state.current = null;
  await gladys.publishNowPlaying(deviceExternalId(gladys), {
    playback_state: MUSIC_PLAYBACK_STATE.IDLE,
    title: '',
    artist: '',
    artwork_url: null,
  });
  return wasPlaying;
}

/**
 * Resolve a scene field: a station id (`s24896`) or a name to search for.
 * Resolves the station id, or null when nothing matches.
 */
export async function resolveStation(gladys, value) {
  const wanted = String(value ?? '').trim();
  if (/^s\d+$/i.test(wanted)) {
    return wanted.toLowerCase();
  }
  if (wanted === '') {
    return null;
  }
  const [first] = remember(await state.client.search(wanted));
  return first?.id ?? null;
}

export function deviceExternalId(gladys) {
  return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
}

export const radio = {
  key: DEVICE_TYPE,

  // Scene triggers this device fires (checked against the manifest by the tests).
  sceneTriggers: [STATION_UNAVAILABLE_TRIGGER],

  deviceExternalId,

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const readOnlyText = (name, key, type) => ({
      name,
      external_id: ids.feature(key),
      category: DEVICE_FEATURE_CATEGORIES.MUSIC,
      type,
      // No range for a text, but Gladys stores both columns NOT NULL.
      min: 0,
      max: 0,
      read_only: true,
      has_feedback: false,
    });
    return {
      name: 'TuneIn',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Playback',
          external_id: ids.feature(FEATURE.PLAYBACK_STATE),
          category: DEVICE_FEATURE_CATEGORIES.MUSIC,
          type: DEVICE_FEATURE_TYPES.MUSIC.PLAYBACK_STATE,
          min: 0,
          max: 3,
          read_only: false,
          // The player is the source of truth: the new state comes back
          // through publishNowPlaying.
          has_feedback: true,
        },
        readOnlyText('Station', FEATURE.TITLE, DEVICE_FEATURE_TYPES.MUSIC.TITLE),
        readOnlyText('Slogan', FEATURE.ARTIST, DEVICE_FEATURE_TYPES.MUSIC.ARTIST),
        readOnlyText('Logo', FEATURE.ARTWORK, DEVICE_FEATURE_TYPES.MUSIC.ARTWORK),
      ],
    };
  },

  // The user writes the playback state: play resumes the last station (or the
  // first favorite), pause and stop deselect it (a radio has no pause).
  async onSetValue(gladys, { value, config }) {
    if (value === MUSIC_PLAYBACK_STATE.PLAYING) {
      const stationId = state.lastStation ?? config.favoriteIds[0];
      if (!stationId) {
        throw new Error('No station to play: pick one in the catalog or add favorites');
      }
      await playStation(gladys, stationId);
      return;
    }
    await stopPlayback(gladys);
  },

  // Polled once a minute: is the selected station still reachable?
  async onPoll(gladys) {
    if (!state.current) {
      return;
    }
    try {
      state.current.streamUrl = await state.client.tune(state.current.id);
      state.unavailableNotified = false;
    } catch (err) {
      logger.warn(`Station ${state.current.id} unavailable: ${err.message}`);
      if (state.unavailableNotified) {
        return;
      }
      state.unavailableNotified = true;
      await gladys.publishSceneEvent(STATION_UNAVAILABLE_TRIGGER, {
        station_id: state.current.id,
        station_name: state.current.title,
      });
    }
  },

  // Button of the Configuration screen: check that TuneIn answers.
  actions: {
    async test_connection() {
      try {
        const folders = await state.client.browse(null);
        return text(
          `TuneIn answers: ${folders.length} categories available.`,
          `TuneIn répond : ${folders.length} catégories disponibles.`,
          `TuneIn antwortet: ${folders.length} Kategorien verfügbar.`,
          `TuneIn responde: ${folders.length} categorías disponibles.`,
        );
      } catch (err) {
        return text(
          `TuneIn does not answer: ${err.message}`,
          `TuneIn ne répond pas : ${err.message}`,
          `TuneIn antwortet nicht: ${err.message}`,
          `TuneIn no responde: ${err.message}`,
        );
      }
    },
  },
};

/** Name the favorites ahead of time (the widget labels its buttons with them). */
export async function loadFavorites(config) {
  await Promise.all(config.favoriteIds.map((id) => entryOf(id)));
}
