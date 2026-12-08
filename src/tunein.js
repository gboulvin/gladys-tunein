// -----------------------------------------------------------------------------
// Client of the public TuneIn "OPML" API (https://opml.radiotime.com).
//
// No account and no key: browse, search and tune are open endpoints that answer
// JSON with `render=json`. The fetch function is injected so the tests never
// touch the network.
// -----------------------------------------------------------------------------

const API_ORIGIN = 'https://opml.radiotime.com';
const TIMEOUT_MS = 8000;
// Ids of stations look like `s24896`; folders are addressed by the URL TuneIn
// gave for them, prefixed to tell both apart in an opaque MediaItem id.
const STATION_ID = /^s\d+$/;
const FOLDER_PREFIX = 'u:';

export const isStationId = (value) => STATION_ID.test(String(value ?? '').trim());

/**
 * Only TuneIn's own hosts are followed: a folder id comes back from the
 * Gladys panel, so it must never make the integration fetch an arbitrary URL.
 */
function safeBrowseUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('Invalid TuneIn address');
  }
  const host = url.hostname;
  if (!(
    host === 'radiotime.com' ||
    host.endsWith('.radiotime.com') ||
    host.endsWith('.tunein.com')
  )) {
    throw new Error('Address outside TuneIn');
  }
  url.protocol = 'https:';
  url.searchParams.set('render', 'json');
  return url;
}

/**
 * Turn one outline of a TuneIn answer into an entry, or null when it is
 * neither a station nor a folder we can open.
 */
export function toEntry(item) {
  if (!item || typeof item !== 'object' || !item.text) {
    return null;
  }
  if (item.type === 'audio' && isStationId(item.guide_id)) {
    return {
      kind: 'station',
      id: item.guide_id,
      title: String(item.text),
      subtitle: item.subtext ? String(item.subtext) : null,
      image: typeof item.image === 'string' ? item.image : null,
    };
  }
  if (item.type === 'link' && typeof item.URL === 'string') {
    return {
      kind: 'folder',
      id: `${FOLDER_PREFIX}${item.URL}`,
      title: String(item.text),
      subtitle: null,
      image: null,
    };
  }
  return null;
}

// Sections nest their outlines in `children`: show everything as one list.
function flatten(body) {
  return (Array.isArray(body) ? body : []).flatMap((item) =>
    Array.isArray(item?.children) ? flatten(item.children) : [item],
  );
}

export function createTuneInClient({ fetchImpl = globalThis.fetch } = {}) {
  async function getJson(url) {
    const response = await fetchImpl(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`TuneIn answered HTTP ${response.status}`);
    }
    const json = await response.json();
    const status = Number(json?.head?.status ?? 200);
    if (status !== 200) {
      throw new Error(json?.head?.fault || `TuneIn answered status ${status}`);
    }
    return json;
  }

  function endpoint(path, params = {}) {
    const url = new URL(path, API_ORIGIN);
    url.searchParams.set('render', 'json');
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
    return url;
  }

  return {
    /** Entries of a folder: `folderId` null is the root of the catalog. */
    async browse(folderId = null) {
      let url = endpoint('/Browse.ashx');
      if (folderId !== null) {
        if (!String(folderId).startsWith(FOLDER_PREFIX)) {
          throw new Error('Unknown folder');
        }
        url = safeBrowseUrl(String(folderId).slice(FOLDER_PREFIX.length));
      }
      const json = await getJson(url);
      return flatten(json.body).map(toEntry).filter(Boolean);
    },

    /** Stations matching a text. */
    async search(query) {
      const json = await getJson(endpoint('/Search.ashx', { query }));
      return flatten(json.body)
        .map(toEntry)
        .filter((entry) => entry?.kind === 'station');
    },

    /** Name, slogan and logo of one station. */
    async describe(stationId) {
      const json = await getJson(endpoint('/Describe.ashx', { id: stationId }));
      const station =
        flatten(json.body).find((item) => item?.element === 'station') ?? json.body?.[0];
      const title = station?.name ?? station?.text;
      return {
        kind: 'station',
        id: stationId,
        title: title ? String(title) : stationId,
        subtitle: station?.slogan ? String(station.slogan) : null,
        image: typeof station?.logo === 'string' ? station.logo : null,
      };
    },

    /** Address of the audio stream of a station. */
    async tune(stationId) {
      const json = await getJson(endpoint('/Tune.ashx', { id: stationId }));
      const stream = flatten(json.body).find((item) => typeof item?.url === 'string' && item.url);
      if (!stream) {
        throw new Error(`No stream for station ${stationId}`);
      }
      return stream.url;
    },
  };
}
