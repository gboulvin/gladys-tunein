# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-08

### Added

- First version of the TuneIn integration (cloud, no account): a TuneIn music player device with browsable and searchable catalog, favorite stations, and the selected station published as now playing.
- Scene trigger "Station unavailable", scene actions "Select a radio station" (returns the stream address) and "Deselect the station", and the "TuneIn radio" dashboard widget.
- Configuration button to test the TuneIn connection; documentation in English, French, German and Spanish.

### Changed

- Checked the SDK: `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).
- Minimum Gladys version raised to 5.3.0 (music players).

### Removed

- The demonstration devices, weather provider, scenes and widget of the template.

[Unreleased]: https://github.com/gboulvin/gladys-tunein/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-tunein/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-tunein/releases/tag/v1.1.0
