<?php
/**
 * PHP file to use when rendering the block type on the server to show on the front end.
 *
 * The following variables are exposed to the file:
 *     $attributes (array): The block attributes.
 *     $content (string): The block default content.
 *     $block (WP_Block): The block instance.
 *
 * @see https://github.com/WordPress/gutenberg/blob/trunk/docs/reference-guides/block-api/block-metadata.md#render
 */

$a8csp_blocks_modal_label = isset( $attributes['label'] ) ? esc_html( $attributes['label'] ) : null;
$a8csp_blocks_modal_slug  = isset( $attributes['modalSlug'] ) ? esc_attr( $attributes['modalSlug'] ) : null;

if ( ! $a8csp_blocks_modal_label || ! $a8csp_blocks_modal_slug ) {
	return null;
}

// Tells a8csp_modal_insert_modal_templates() that the page needs the modal templates.
do_action( 'a8csp_modal_button_rendered', $a8csp_blocks_modal_slug );

// Only a Navigation block provides this context. A button there looks like the other menu items.
$a8csp_blocks_modal_in_navigation = isset( $block->context['showSubmenuIcon'] );

// Gives the button the theme.json button style. A theme without a theme.json styles the button element itself,
// and the class would replace that with core's default.
$a8csp_blocks_modal_button_classes = ! $a8csp_blocks_modal_in_navigation && wp_theme_has_theme_json() ? array( 'wp-element-button' ) : array();
$a8csp_blocks_modal_button_classes = apply_filters( 'a8csp_blocks_modal_button_classes', $a8csp_blocks_modal_button_classes );
$a8csp_blocks_modal_button_classes = implode( ' ', (array) $a8csp_blocks_modal_button_classes );
$a8csp_blocks_modal_button_id      = wp_unique_id( '-button-' );
$a8csp_blocks_modal_button         = $a8csp_blocks_modal_slug . $a8csp_blocks_modal_button_id;

wp_interactivity_state(
	'a8csp/modal',
	array(
		'selected' => null,
	)
);

// The wrapper lets the layout align the button with the content around it.
?>
<?php if ( ! $a8csp_blocks_modal_in_navigation ) : ?>
<div class="wp-block-a8csp-modal-wrapper">
<?php endif; ?>
<button
	<?php echo wp_kses_data( get_block_wrapper_attributes( array( 'class' => $a8csp_blocks_modal_button_classes ) ) ); ?>
	data-wp-interactive="a8csp/modal"
	<?php
	echo wp_kses_data(
		wp_interactivity_data_wp_context(
			array(
				'id'     => $a8csp_blocks_modal_slug,
				'button' => $a8csp_blocks_modal_button,
			)
		)
	);
	?>
	data-wp-on--click="actions.openModal"
	data-wp-bind--aria-expanded="state.isModalOpen"
	data-wp-on--keydown="actions.handleMenuKeydown"
	data-wp-on-document--click="callbacks.handleModalOutsideClick"
	id="<?php echo esc_attr( $a8csp_blocks_modal_button ); ?>"
	aria-haspopup="menu"
>
	<?php echo esc_html( $a8csp_blocks_modal_label ); ?>
</button>
<?php if ( ! $a8csp_blocks_modal_in_navigation ) : ?>
</div>
<?php endif; ?>
