// Fake TuneIn client: no test touches the network.
import { state } from '../src/devices/radio.js';

export const STATIONS = {
  s1: {
    kind: 'station',
    id: 's1',
    title: 'Radio One',
    subtitle: 'Hits',
    image: 'https://img.test/1.png',
  },
  s2: { kind: 'station', id: 's2', title: 'Radio Two', subtitle: null, image: null },
};

export function installFakeClient({ failTune = false } = {}) {
  const calls = [];
  state.client = {
    async browse(id) {
      calls.push(['browse', id]);
      return id === null
        ? [
            {
              kind: 'folder',
              id: 'u:https://opml.radiotime.com/Browse.ashx?c=music',
              title: 'Music',
              subtitle: null,
              image: null,
            },
          ]
        : Object.values(STATIONS);
    },
    async search(query) {
      calls.push(['search', query]);
      return query === 'nothing' ? [] : Object.values(STATIONS);
    },
    async describe(id) {
      calls.push(['describe', id]);
      return STATIONS[id] ?? { kind: 'station', id, title: id, subtitle: null, image: null };
    },
    async tune(id) {
      calls.push(['tune', id]);
      if (failTune) {
        throw new Error('offline');
      }
      return `https://stream.test/${id}.mp3`;
    },
  };
  state.current = null;
  state.lastStation = null;
  state.unavailableNotified = false;
  state.entries.clear();
  return calls;
}
