// -----------------------------------------------------------------------------
// Device registry. Each device lives in its own file and exposes:
//   - key, deviceExternalId(gladys), buildDevice(gladys, config)
//   - onPoll / onSetValue (optional)
//   - actions: manifest action handlers, keyed by the action `key`
//   - sceneTriggers: keys of the manifest `scene_triggers` the device fires
// -----------------------------------------------------------------------------

import { radio } from './radio.js';

export const DEVICE_BLUEPRINTS = [radio];

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers`, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}

/** Find the blueprint that owns a device, from its external_id. */
export function findBlueprintByDevice(gladys, device) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys) === device.external_id);
}
