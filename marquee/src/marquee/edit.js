/**
 * Retrieves the translation of text.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/packages/packages-i18n/
 */
import { __ } from '@wordpress/i18n';

/**
 * React hook that is used to mark the block wrapper element.
 * It provides all the necessary props like the class name.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/packages/packages-block-editor/#useblockprops
 */
import {
	useBlockProps,
	InnerBlocks,
	InspectorControls,
	BlockControls,
	BlockVerticalAlignmentControl,
} from '@wordpress/block-editor';

/**
 * Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
 * Those files can contain any CSS code that gets applied to the editor.
 *
 * @see https://www.npmjs.com/package/@wordpress/scripts#using-css
 */
import './editor.scss';
import { SMALL_SCREEN_QUERY } from './small-screen';

import {
	BaseControl,
	PanelBody,
	RangeControl,
	ToggleControl,
	SelectControl,
	TextControl,
	Button,
} from '@wordpress/components';
import { useState, useRef, useEffect } from '@wordpress/element';

import { PAUSE_ICON } from './icons';

/**
 * The edit function describes the structure of your block in the
 * context of the editor. This represents what the editor will
 * render when the block is used.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/block-api/block-edit-save/#edit
 *
 * @param {Object} props               - The block props.
 * @param {Object} props.attributes    - The block attributes.
 * @param {Object} props.setAttributes - The function to set the block attributes.
 *
 * @return {Element} Element to render.
 */
export default function Edit( { attributes, setAttributes } ) {
	const {
		direction,
		speed,
		speedSmall,
		pauseOnHover,
		showPauseButton,
		gap,
		fadeEdges,
		verticalAlignment,
		hasMaxHeight,
		maxHeight,
		ariaLabel,
	} = attributes;
	const [ isPreviewingAnimation, setIsPreviewingAnimation ] =
		useState( false );
	const [ duration, setDuration ] = useState( 12 );
	const blockRef = useRef();

	// Speed is pixels per second, the same definition the view script uses.
	// The preview keyframe (editor.scss) moves the row by half of its own
	// width, so the duration is that distance divided by the speed. The row's
	// width can change after mount (sidebar, zoom, resize), so keep measuring
	// while the preview runs.
	useEffect( () => {
		const itemsContainer =
			blockRef.current?.querySelector( '.marquee-items' );
		if ( ! itemsContainer || ! isPreviewingAnimation || ! ( speed > 0 ) ) {
			return;
		}

		// The canvas's own window, so the Mobile preview counts as a small screen.
		const view = itemsContainer.ownerDocument.defaultView;
		const smallScreen = view?.matchMedia( SMALL_SCREEN_QUERY );
		const measure = () => {
			const width = itemsContainer.offsetWidth;
			if ( width > 0 ) {
				setDuration(
					( width * 0.5 ) /
						( ( smallScreen?.matches && speedSmall ) || speed )
				);
			}
		};
		measure();

		if ( ! view || ! view.ResizeObserver ) {
			return;
		}
		const observer = new view.ResizeObserver( measure );
		observer.observe( itemsContainer );
		// In a fixed-width parent, the row doesn't resize with the screen.
		smallScreen?.addEventListener( 'change', measure );
		return () => {
			observer.disconnect();
			smallScreen?.removeEventListener( 'change', measure );
		};
	}, [ speed, speedSmall, isPreviewingAnimation ] );

	const blockProps = useBlockProps( {
		ref: blockRef,
		className: `wp-block-a8csp-marquee direction-${ direction }${
			isPreviewingAnimation ? ' is-previewing' : ''
		}${ verticalAlignment ? ` align-${ verticalAlignment }` : '' }${
			hasMaxHeight ? ' has-max-height' : ''
		}`,
		style: {
			'--marquee-gap': `${ gap }px`,
			'--marquee-speed': speed,
			'--duration': `${ duration }s`,
			...( hasMaxHeight && {
				'--marquee-max-height': `${ maxHeight }px`,
			} ),
		},
	} );

	return (
		<>
			{ /* Same control as the Row block's toolbar; the sidebar copy below writes the same attribute. */ }
			<BlockControls group="block">
				<BlockVerticalAlignmentControl
					value={ verticalAlignment }
					onChange={ ( value ) =>
						setAttributes( {
							verticalAlignment: value || undefined,
						} )
					}
				/>
			</BlockControls>
			<InspectorControls>
				<PanelBody title={ __( 'Marquee Settings', 'marquee' ) }>
					<div style={ { marginBottom: '16px' } }>
						<Button
							variant={
								isPreviewingAnimation ? 'primary' : 'secondary'
							}
							onClick={ () =>
								setIsPreviewingAnimation(
									! isPreviewingAnimation
								)
							}
							style={ { width: '100%' } }
						>
							{ isPreviewingAnimation
								? __( 'Stop Preview', 'marquee' )
								: __( 'Preview Animation', 'marquee' ) }
						</Button>
					</div>
					<SelectControl
						label={ __( 'Scroll Direction', 'marquee' ) }
						value={ direction }
						options={ [
							{ label: __( 'Left', 'marquee' ), value: 'left' },
							{ label: __( 'Right', 'marquee' ), value: 'right' },
						] }
						onChange={ ( value ) =>
							setAttributes( { direction: value } )
						}
					/>
					<RangeControl
						label={ __( 'Speed', 'marquee' ) }
						value={ speed }
						onChange={ ( value ) =>
							setAttributes( { speed: value } )
						}
						min={ 10 }
						max={ 200 }
						step={ 0.5 }
					/>
					<RangeControl
						label={ __( 'Speed on small screens', 'marquee' ) }
						help={ __(
							'For screens narrower than 600px. Leave empty to use the same speed everywhere.',
							'marquee'
						) }
						value={ speedSmall }
						onChange={ ( value ) =>
							setAttributes( { speedSmall: value } )
						}
						min={ 10 }
						max={ 200 }
						step={ 0.5 }
						allowReset={ true }
					/>
					<RangeControl
						label={ __( 'Gap between items', 'marquee' ) }
						value={ gap }
						onChange={ ( value ) =>
							setAttributes( { gap: value } )
						}
						min={ 0 }
						max={ 200 }
						allowReset={ true }
						resetFallbackValue={ 20 }
					/>
					<ToggleControl
						label={ __( 'Pause on Hover', 'marquee' ) }
						checked={ pauseOnHover }
						onChange={ ( value ) =>
							setAttributes( { pauseOnHover: value } )
						}
					/>
					<ToggleControl
						label={ __( 'Show pause button', 'marquee' ) }
						help={ __(
							'Lets visitors stop the row, also by keyboard and touch. Accessibility guidelines ask for this when something moves for more than five seconds.',
							'marquee'
						) }
						checked={ showPauseButton }
						onChange={ ( value ) =>
							setAttributes( { showPauseButton: value } )
						}
					/>
					<ToggleControl
						label={ __( 'Fade Edges', 'marquee' ) }
						help={ __(
							'Add fade effect to left and right edges',
							'marquee'
						) }
						checked={ fadeEdges }
						onChange={ ( value ) =>
							setAttributes( { fadeEdges: value } )
						}
					/>
					<ToggleControl
						label={ __( 'Limit Height', 'marquee' ) }
						help={ __(
							'Cap the height of the marquee so items of different sizes fit inside a consistent band.',
							'marquee'
						) }
						checked={ hasMaxHeight }
						onChange={ ( value ) =>
							setAttributes( { hasMaxHeight: value } )
						}
					/>
					{ hasMaxHeight && (
						<RangeControl
							label={ __( 'Max Height (px)', 'marquee' ) }
							value={ maxHeight }
							onChange={ ( value ) =>
								setAttributes( {
									maxHeight: value ?? 200,
								} )
							}
							min={ 40 }
							max={ 800 }
							step={ 5 }
							allowReset={ true }
							resetFallbackValue={ 200 }
						/>
					) }
					<BaseControl __nextHasNoMarginBottom>
						<BaseControl.VisualLabel>
							{ __( 'Vertical Alignment', 'marquee' ) }
						</BaseControl.VisualLabel>
						<BlockVerticalAlignmentControl
							value={ verticalAlignment }
							onChange={ ( value ) =>
								setAttributes( {
									verticalAlignment: value || undefined,
								} )
							}
						/>
					</BaseControl>
				</PanelBody>
			</InspectorControls>
			<InspectorControls group="advanced">
				<TextControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Accessible name', 'marquee' ) }
					help={ __(
						'Tells screen reader users what the row holds, for example “Brands we have worked with”.',
						'marquee'
					) }
					value={ ariaLabel || '' }
					onChange={ ( value ) =>
						setAttributes( { ariaLabel: value || undefined } )
					}
				/>
			</InspectorControls>
			<div { ...blockProps }>
				{ showPauseButton && (
					// Shows where the button goes. The view script adds the real one.
					<span className="marquee-toggle" aria-hidden="true">
						<svg viewBox="0 0 24 24">
							<path d={ PAUSE_ICON } />
						</svg>
					</span>
				) }
				<div className="marquee-content">
					<div className="marquee-items">
						<InnerBlocks />
					</div>
				</div>
			</div>
		</>
	);
}
