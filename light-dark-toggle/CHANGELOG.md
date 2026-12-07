## 0.2.4 (2026-12-06)

### Fixed

-   The button's label names the mode a click switches to. It named the current mode, so a screen reader heard "Switch to dark mode" on a page that was already dark. The label is right on the first visit, after a click, and on a return visit with a stored choice.

## 0.2.3 (2026-10-27)

### Fixed

-   A visitor with no stored preference starts in the block's Default Mode, on the front end and in the editor. The setting was ignored, so every first visit started in the light scheme (#244).
-   The readme's Stable tag matches the plugin version.

## 0.2.2 (2026-10-09)

### Removed

-   Self-update mechanism. Updates are now installed manually from GitHub releases.

## 0.2.1 (2025-08-02)

### Added

-   Update URI.

## 0.2.0 (2025-02-27)

### Added

-   Add an aria-label to the color switching button for accessability.
