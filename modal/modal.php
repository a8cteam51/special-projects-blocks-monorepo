<?php
/**
 * Plugin Name:       Modal
 * Description:       A modal block that can be toggled open and closed.
 * Version:           0.2.2
 * Requires at least: 6.8
 * Requires PHP:      7.2
 * Author:            Automattic Special Projects Team
 * Author URI:        https://specialprojects.automattic.com/
 * Update URI:        https://github.com/a8cteam51/special-projects-blocks-monorepo/
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       modal
 *
 * @package           a8csp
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
function a8csp_modal_block_init() {
	register_block_type_from_metadata( __DIR__ . '/build' );
}
add_action( 'init', 'a8csp_modal_block_init' );

/**
 * Adds a custom template part area for mega menus to the list of template part areas.
 *
 * @param array $areas Existing array of template part areas.
 *
 * @return array Modified array of template part areas.
 */
function a8csp_modal_template_areas( array $areas ) {
	$modal_area = apply_filters(
		'a8csp_modal_area_args',
		array(
			'area'        => 'modal',
			'area_tag'    => 'div',
			'description' => __( 'Modal content templates', 'a8csp' ),
			'icon'        => '',
			'label'       => __( 'Modal', 'a8csp' ),
		)
	);

	$areas[] = $modal_area;

	return $areas;
}

add_filter( 'default_wp_template_part_areas', 'a8csp_modal_template_areas' );

/**
 * Retrieves the modal templates part areas.
 *
 * Returns the data we need to add the modal templates and meta data to the site.
 *
 * @return array
 */
function a8csp_modal_get_modal_templates() {
	$get_all_templates = get_block_templates( array( 'area' => 'modal' ), 'wp_template_part' );

	$modal_templates = array_map(
		function ( $template ) {
			return array(
				'id'      => isset( $template->wp_id ) ? $template->wp_id : null,
				'name'    => isset( $template->title ) ? $template->title : null,
				'content' => isset( $template->content ) ? $template->content : null,
				'slug'    => isset( $template->slug ) ? $template->slug : null,
			);
		},
		$get_all_templates
	);

	$modal_templates = apply_filters( 'a8csp_modal_modal_template_args', $modal_templates, $get_all_templates );

	return $modal_templates;
}

/**
 * Registers the modal meta settings.
 *
 * This adds the title and description fields for each modal template.
 * The settings are saved in the options database so they are available globally for every instance of the modal.
 *
 * @return void
 */
function a8csp_modal_add_modal_meta() {
	$modal_templates = a8csp_modal_get_modal_templates();

	add_option( 'modal_meta', array() );

	$settings = array();

	foreach ( $modal_templates as $template ) {
		$settings[ $template['slug'] ] = array(
			'type'       => 'object',
			'properties' => array(
				'modalTitle'       => array(
					'type'    => 'string',
					'default' => $template['name'],
				),
				'modalDescription' => array(
					'type' => 'string',
				),
			),
		);
	}

	$settings = apply_filters( 'a8csp_modal_meta_args', $settings, $modal_templates );

	register_setting(
		'modal_option_fields',
		'modal_meta',
		array(
			'show_in_rest' => array(
				'schema' => array(
					'type'       => 'object',
					'properties' => $settings,
				),
			),
		)
	);
}

add_action( 'init', 'a8csp_modal_add_modal_meta' );

/**
 * Whether the page's blocks were rendered before wp_head.
 *
 * A block template is served through core's template canvas, which renders the whole template before it
 * prints the head. A PHP template prints the head first, whether it belongs to a classic theme or is one
 * a plugin supplies in a block theme.
 *
 * @return boolean
 */
function a8csp_modal_is_page_rendered_before_head() {
	if ( ! isset( $GLOBALS['template'] ) || ! is_string( $GLOBALS['template'] ) ) {
		return false;
	}

	$canvas = realpath( ABSPATH . WPINC . '/template-canvas.php' );

	return false !== $canvas && realpath( $GLOBALS['template'] ) === $canvas;
}

/**
 * Add the modal templates to the site.
 *
 * The action has to be added to the wp_head hook to ensure correct styles are loaded for the inner content
 * of the modal, otherwise not all styles will be loaded.
 *
 * The resulting html is then echoed in the wp_footer hook to ensure the modal
 * templates are added to the end of the page so that other html elements on the page
 * do not interfere with the modal container.
 *
 * A block theme renders the whole template, template parts and Navigation blocks included, before wp_head,
 * so a Modal button anywhere on the page has rendered by then. A classic theme renders the page after wp_head:
 * has_block() covers a Modal button in the post content there, and the wp_footer call covers one rendered
 * anywhere else, such as a widget.
 *
 * has_block() reads the current post, which on a list of posts (search results, an archive, the blog) is
 * the first post listed, whether or not the page shows that post's content. So it is asked only where the
 * page was not rendered before wp_head.
 *
 * @return void
 */
function a8csp_modal_insert_modal_templates() {
	static $inserted = false;

	if ( $inserted ) {
		return;
	}

	if ( ! did_action( 'a8csp_modal_button_rendered' ) ) {
		if ( doing_action( 'wp_footer' ) || a8csp_modal_is_page_rendered_before_head() || ! has_block( 'a8csp/modal' ) || post_password_required() ) {
			return;
		}
	}

	$inserted = true;

	$modal_templates = a8csp_modal_get_modal_templates();

	ob_start();

	foreach ( $modal_templates as $template ) {
		$slug = $template['slug'];

		$modal_meta        = get_option( 'modal_meta' );
		$modal_title       = isset( $modal_meta[ $slug ] ) && isset( $modal_meta[ $slug ]['modalTitle'] ) ? $modal_meta[ $slug ]['modalTitle'] : $template['name'];
		$modal_description = isset( $modal_meta[ $slug ] ) && isset( $modal_meta[ $slug ]['modalDescription'] ) ? $modal_meta[ $slug ]['modalDescription'] : false;

		wp_interactivity_state(
			'a8csp/modal',
			array(
				'selected' => null,
			)
		);
		?>
		<div
			class="wp-block-a8csp-modal-container"
			id="<?php echo esc_attr( $template['slug'] ); ?>"
			role="dialog"
			aria-modal="true"
			data-wp-interactive="a8csp/modal"
			data-wp-class--is-open="state.isModalOpen"
			data-wp-on--keydown="actions.handleModalKeydown"
			data-wp-bind--aria-hidden="!state.isModalOpen"
			data-wp-bind--inert="!state.isModalOpen"
			data-wp-bind--aria-label="context.title"
			data-wp-bind--aria-description="context.description"
				<?php
				echo wp_kses_data(
					wp_interactivity_data_wp_context(
						array(
							'id'          => esc_attr( $template['slug'] ),
							'title'       => esc_html( $modal_title ),
							'description' => esc_html( $modal_description ),
						)
					)
				);
				?>
		>
		<?php do_action( 'a8csp_modal_inner_content', $template ); ?>
		</div>

		<?php
	}

	$html = ob_get_clean();

	if ( doing_action( 'wp_footer' ) ) {
		echo $html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
		return;
	}

	add_action(
		'wp_footer',
		function () use ( $html ) {
			echo $html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
		}
	);
}

add_action( 'wp_head', 'a8csp_modal_insert_modal_templates', 0 );
add_action( 'wp_footer', 'a8csp_modal_insert_modal_templates', 0 );

/**
 * Renders the content of a modal template part.
 *
 * Follows the steps of core's Template Part block, which handle embeds and shortcodes as well as blocks.
 * Embeds come before wptexturize() here, as in the_content: it turns the "--" in some video addresses into a dash.
 *
 * @see render_block_core_template_part()
 *
 * @param string $content The template part content.
 *
 * @return string
 */
function a8csp_modal_render_content( $content ) {
	global $wp_embed;

	$content = shortcode_unautop( $content );
	$content = do_shortcode( $content );
	$content = do_blocks( $content );
	$content = $wp_embed->autoembed( $content );
	$content = wptexturize( $content );
	$content = convert_smilies( $content );

	return wp_filter_content_tags( $content, 'a8csp_modal_content' );
}

/**
 * Keeps the images in a modal out of core's loading optimization.
 *
 * A classic theme renders the modals in its header, where core takes the first large image for the most
 * important one on the page and gives it a high fetch priority. An image in a closed modal is not that.
 *
 * @param array|false $loading_attrs The loading attributes, or false to let core work them out.
 * @param string      $tag_name      The tag name.
 * @param array       $attr          The attributes of the tag.
 * @param string      $context       The context the tag is rendered in.
 *
 * @return array|false
 */
function a8csp_modal_skip_loading_optimization( $loading_attrs, $tag_name, $attr, $context ) {
	return 'a8csp_modal_content' === $context ? array() : $loading_attrs;
}

add_filter( 'pre_wp_get_loading_optimization_attributes', 'a8csp_modal_skip_loading_optimization', 10, 4 );

/**
 * Add the default inner content for the modal.
 *
 * @param array $template The template content.
 *
 * @return void
 */
function a8csp_modal_default_inner_content( $template ) {
	?>
	<div class="wp-block-a8csp-modal-container--inner">

		<?php echo a8csp_modal_render_content( $template['content'] ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
	</div>

	<button
		data-wp-on--click='actions.closeModal'
		class="close-modal"
	>
		<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
			<path d="M18 6L6 18" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
			<path d="M6 6L18 18" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
		</svg>
		<span class="screen-reader-text"><?php echo esc_html__( 'Close', 'modal' ); ?>
	</button>

	<?php
}

add_action( 'a8csp_modal_inner_content', 'a8csp_modal_default_inner_content' );

/**
 * Add Modal button block to the list of allowed blocks for the Navigation block.
 *
 * @param array  $args       The block type registration arguments.
 * @param string $block_type The block type name including namespace.
 *
 * @return array
 */
function a8csp_modal_navigation_filter( $args, $block_type ) {
	// Filter to disable modal for navigation if needed.
	$allow_modal_for_navigation = apply_filters( 'a8csp_modal_navigation', true );

	if ( ! $allow_modal_for_navigation ) {
		return $args;
	}

	if ( 'core/navigation' === $block_type ) {
		if ( is_array( $args['allowed_blocks'] ) ) {
			$updated_args = array_push( $args['allowed_blocks'], 'a8csp/modal' );

			$args['allowedBlocks'] = $updated_args;
		}
	}

	return $args;
}

add_filter( 'register_block_type_args', 'a8csp_modal_navigation_filter', 10, 2 );
