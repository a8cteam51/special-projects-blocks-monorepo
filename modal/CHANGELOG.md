## 0.2.2 (2026-12-31)

### Fixed

-   An Embed block in a modal shows its player. It showed its web address as text, because modal content only went through `do_blocks()`. It now goes through the same steps as any other template part, so shortcodes work in it too (#281).
-   Closing a modal, or opening another one from inside it, stops the player in an Embed block by loading it again, so it starts from the beginning the next time. Other iframes, such as one in a Custom HTML block, are left alone.

## 0.2.1 (2026-12-24)

### Fixed

-   Closing a modal, or opening another one from inside it, pauses the video and audio in it. They kept playing after the modal was gone. A muted autoplay video, such as a Cover block's background, keeps running. Players in an iframe are not stopped.
-   A button whose modal was deleted or renamed does nothing. In a block theme, clicking it made the whole page unusable until a reload.
-   The button's text field in the editor is announced as "Button text". It was announced as "Mega menu link text".

## 0.2.0 (2026-12-24)

### Changed

-   The Modal button takes the theme's button style in block themes, in the editor and on the front end. It showed as a browser default button on the front end and as plain text in the editor. To keep it unstyled, return an empty array from the `a8csp_blocks_modal_button_classes` filter. A button in a Navigation block looks the same as before, and so does the front end of a theme without a `theme.json` (#119).
-   Requires WordPress 6.8. Since 0.1.3 the button has done nothing on WordPress 6.6 and 6.7, because those versions don't have the `withSyncEvent` function it uses.

### Fixed

-   The button lines up with the content around it. It now has a `wp-block-a8csp-modal-wrapper` element around it, except in a Navigation block (#119).
-   Classes returned as an array from the `a8csp_blocks_modal_button_classes` filter are now output correctly.

## 0.1.7 (2026-12-16)

### Fixed

-   On a page served by a block template, the modals are no longer printed when it shows no Modal button. A search results page or archive that lists titles and excerpts printed every modal, unstyled, below the footer when its first post contained a Modal button: `has_block()` matched that first post, and the block's styles only load where the block renders.

## 0.1.6 (2026-10-27)

### Fixed

-   A Modal button in a template part (such as the header or footer) or a Navigation block now opens its modal on pages whose content has no Modal block. The modal templates are output whenever a Modal button renders, not only when the post content contains one.
-   A Modal button with an extra CSS class (e.g. `wp-element-button`) no longer closes its modal on the click that opens it.
-   Clicking the backdrop beside modal content that is narrower than the screen now closes the modal. Clicks on content (text, media, controls, or anything with a background, border or shadow) still don't.
-   The modal starts below the admin bar for logged-in users, so the close button is no longer covered by it.

## 0.1.5 (2026-10-09)

### Removed

-   Self-update mechanism. Updates are now installed manually from GitHub releases.

## 0.1.4 (2026-09-26)

### Fixed

-   Modal Description field in the block sidebar now uses `TextareaControl` instead of `PlainText`, giving it the same visible input styling (border/background) as the Modal Title field. Previously it was visually indistinguishable from its own label, so editors couldn't tell it was editable.

## 0.1.3 (2026-08-26)

### Fixed

-   Replace deprecated `data-wp-on-async-document` with `data-wp-on-document` and `withSyncEvent()` for outside-click handling.

## 0.1.2 (2025-10-21)

### Fixed

-   Prevent modal from being displayed on password protected posts.

## 0.1.1 (2025-08-02)

### Added

-   Update URI
