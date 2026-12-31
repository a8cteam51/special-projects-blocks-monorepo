=== Scroll to Top ===
Contributors:      wpspecialprojects
Tags:              block, scroll, button
Tested up to:      6.1
Stable tag:        0.2.0
License:           GPL-2.0-or-later
License URI:       https://www.gnu.org/licenses/gpl-2.0.html

A customizable block that adds a scroll-to-top button to your WordPress pages.

== Description ==

The Scroll to Top block provides an easy way to add a fixed or floating button that allows users to quickly scroll back to the top of the page.

Features:
* Customizable button appearance
* Floating on the left, in the center or on the right, or static
* Optional text next to the icon
* Custom icon support
* Color customization for the background, icon and text, each with a hover color
* Border customization options
* Responsive design

== Installation ==

1. Upload the plugin files to the `/wp-content/plugins/scroll-to-top` directory, or install the plugin through the WordPress plugins screen directly.
2. Activate the plugin through the 'Plugins' screen in WordPress.
3. Add the Scroll to Top block to any page or post using the block editor.

= Building from source =

Requirements: Node.js 18+.

1. `cd scroll-to-top`
2. `npm install`
3. `npm run build` — production build
4. `npm start` — development build with file watching

== Frequently Asked Questions ==

= Where can I place the Scroll to Top block? =

The Scroll to Top block can be added to any page or post using the WordPress block editor. Once added, the button will appear as a floating element on the page.

= Can I customize the appearance of the button? =

Yes, the block offers extensive customization options including:
* Background color
* Hover state color
* Border color, width, and radius
* Icon and text color, and their hover color
* Button text
* Custom icon upload
* Button position and spacing

= Does the block work on mobile devices? =

Yes, the Scroll to Top block is fully responsive and works on all devices.

== Changelog ==

= 0.2.0 =
* New: Optional text next to the icon.
* New: A floating button can sit on the left, in the center or on the right.
* New: Hover color for the icon and text.
* New: The border can be turned off by setting its thickness to 0.
* Fix: A button without text, or alternative text on its custom icon, is announced as "Back to top" by screen readers. It had no name.

= 0.1.2 =
* Removed the self-update mechanism. Updates are now installed manually from GitHub releases.

= 0.1.1 =
* Add Update URI

= 0.1.0 =
* Initial release
* Added customizable scroll-to-top button functionality
* Implemented color and position customization options
* Added support for custom icons

== Upgrade Notice ==

= 0.2.0 =
Adds button text, alignment and a hover color for the icon, and names the button for screen readers.

= 0.1.2 =
Removed the self-update mechanism. Updates are now installed manually from GitHub releases.

= 0.1.1 =
Add Update URI

= 0.1.0 =
Initial release of the Scroll to Top block.
