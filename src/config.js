// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides the defaults and normalizes what the SDK
// delivers, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  // Station ids separated by commas or spaces (e.g. "s24896, s2398").
  favorites: '',
};

/**
 * Merge the user config with the defaults, and derive the list of favorites.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const favorites = String(raw.favorites ?? DEFAULT_CONFIG.favorites);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    favorites,
    favoriteIds: [
      ...new Set(
        favorites
          .split(/[\s,;]+/)
          .map((id) => id.toLowerCase())
          .filter((id) => /^s\d+$/.test(id)),
      ),
    ],
  };
}
