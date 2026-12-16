=== Light Dark Toggle ===
Contributors:      wpspecialprojects
Tags:              block
Tested up to:      6.7
Stable tag:        0.2.4
License:           GPL-2.0-or-later
License URI:       https://www.gnu.org/licenses/gpl-2.0.html

Example block scaffolded with Create Block tool.

== Description ==

This is a simple block that adds a toggle which will add a class to the sites HTML tag. This will allow theme developers to toggle between light and dark mode.

== Installation ==

Install the plugin and activate, you should then have access to the block.

= Building from source =

Requirements: Node.js 18+.

1. `cd light-dark-toggle`
2. `npm install`
3. `npm run build` — production build
4. `npm start` — development build with file watching

== Frequently Asked Questions ==

= What is the default mode =

You can set this when you add the block to your theme. `Light` is the default value.

= What happens when you toggle the button =

This will set a value in the users browsers local storage denoting if the site in dark or light mode.

= What happens to the HTML when the button is toggled. =
This will add a `wpcomsp-light-dark-active` to the sites HTML tags. Based on what is set as the default mode, this could be dark or light mode.

== Developers ==

If you would like to change how the toggle look, it can be styled using the `wp-block-wpcomsp-light-dark-toggle` selector.
The inner of the toggle is controlled by `wp-block-wpcomsp-light-dark-toggle:before`

== Changelog ==

= 0.2.4 =
* Fixed: the button's label names the mode a click switches to. It named the current mode, so a screen reader heard "Switch to dark mode" on a page that was already dark.

= 0.2.3 =
* Fixed: a visitor with no stored preference now starts in the block's Default Mode. The setting was ignored, so every first visit started in the light scheme.

= 0.2.2 =
* Removed the self-update mechanism. Updates are now installed manually from GitHub releases.

= 1.0.0 =
* Inital release

