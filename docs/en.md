# TuneIn

TuneIn radio stations in Gladys: browse and search the public catalog, pick a station and get its stream address for your scenes. The service is online (cloud), without an account.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **TuneIn** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

No account is needed. In the **Configuration** tab you can list your **favorite stations** by their TuneIn id (the `sNNNN` part of the station page address, e.g. `s24896`), separated by commas. The **Test the TuneIn connection** button checks that TuneIn answers.

## Usage

Add the **TuneIn** player to Gladys from the discovered devices. In its music panel, browse the catalog (your favorites first), search a station and select it: the player shows its name, slogan and logo. Writing the playback state plays the last station (or your first favorite) or clears the selection. TuneIn only provides the stream: to hear it, send the stream address to a speaker in a scene. The player is checked once a minute.

## Scenes and dashboards

- **Trigger "Station unavailable"**: the selected station no longer answers. Variables: `station_id`, `station_name`.
- **Action "Select a radio station"**: takes a station id (`s24896`) or a name to search; returns `playing`, `station_id`, `station_name` and `stream_url`.
- **Action "Deselect the station"**: returns `stopped`.
- **Widget "TuneIn radio"**: the selected station and buttons for your first four favorites, plus a stop button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-tunein/issues).
