<?php
/**
 * Plugin Name:       Scroll to Top
 * Description:       A button to scroll to the top of the page.
 * Requires at least: 6.1
 * Requires PHP:      7.0
 * Version:           0.2.0
 * Author:            Automattic Special Projects Team
 * Author URI:        https://specialprojects.automattic.com/
 * Update URI:        https://github.com/a8cteam51/special-projects-blocks-monorepo/
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       scroll-to-top
 *
 * @package wpcomsp
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

/**
 * Registers the block using the metadata loaded from the `block.json` file.
 * Behind the scenes, it registers also all assets so they can be enqueued
 * through the block editor in the corresponding context.
 *
 * @see https://developer.wordpress.org/reference/functions/register_block_type/
 *
 * @return void
 */
function wpcomsp_scroll_to_top_block_init() {
	register_block_type( __DIR__ . '/build' );
}
add_action( 'init', 'wpcomsp_scroll_to_top_block_init' );

/**
 * Gives a button without text a name for screen readers.
 *
 * Added when the block renders rather than in the saved markup, so buttons that are already on a site get it too.
 *
 * @param string $block_content The rendered block.
 * @param array  $block         The parsed block.
 *
 * @return string
 */
function wpcomsp_scroll_to_top_add_name( $block_content, $block ) {
	if ( '' !== trim( $block['attrs']['label'] ?? '' ) || ! class_exists( 'WP_HTML_Tag_Processor' ) ) {
		return $block_content;
	}

	$processor = new WP_HTML_Tag_Processor( $block_content );

	// A custom icon's alternative text already names the button.
	if ( $processor->next_tag( 'img' ) && $processor->get_attribute( 'alt' ) ) {
		return $block_content;
	}

	$processor = new WP_HTML_Tag_Processor( $block_content );

	if ( $processor->next_tag( array( 'class_name' => 'scroll-to-top-button' ) ) && null === $processor->get_attribute( 'aria-label' ) ) {
		$processor->set_attribute( 'aria-label', __( 'Back to top', 'scroll-to-top' ) );
	}

	return $processor->get_updated_html();
}
add_filter( 'render_block_wpcomsp/scroll-to-top', 'wpcomsp_scroll_to_top_add_name', 10, 2 );
