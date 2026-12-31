/**
 * Front-end behavior for the Marquee block.
 *
 * Enqueued via the `viewScript` property in `block.json`.
 *
 * Responsibilities:
 * - Measure one copy of the marquee content and duplicate it enough times to
 *   fill (and overflow) the visible track, so the CSS animation loops seamlessly.
 * - Publish `--marquee-translate` and `--duration` for the `marquee` keyframes.
 * - Support any number of instances per page, including instances that are
 *   hidden at load time (modals, tabs, accordions) or injected later.
 * - Let visitors stop the row: on hover, with keyboard focus, or with a pause
 *   button when the block has one.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/block-api/block-metadata/#view-script
 */

import { __ } from '@wordpress/i18n';

import { PAUSE_ICON, PLAY_ICON } from './icons';
import { SMALL_SCREEN_QUERY } from './small-screen';

const MARQUEE_SELECTOR = '.wp-block-a8csp-marquee';
const CONTENT_SELECTOR = '.marquee-content';
const ITEMS_SELECTOR = '.marquee-items';

/**
 * Hard ceiling on the number of copies of the original content.
 *
 * This is defense in depth only: the measurement guard in `update()` is what
 * actually prevents a runaway loop. If we ever hit this cap something is wrong
 * with the measurement, so it warns rather than failing silently.
 *
 * @type {number}
 */
const MAX_COPIES = 60;

/**
 * Elements a keyboard can reach. Copies take these out of the tab order.
 *
 * @type {string}
 */
const FOCUSABLE_SELECTOR = [
	'a[href]',
	'area[href]',
	'button',
	'input',
	'select',
	'textarea',
	'iframe',
	'summary',
	'audio[controls]',
	'video[controls]',
	'[contenteditable]',
	'[tabindex]',
].join( ',' );

/**
 * Visitors who prefer reduced motion get a still row: the CSS stops the
 * animation, and the track keeps a single copy of the content so no repeats
 * are visible.
 *
 * @type {MediaQueryList|null}
 */
const reducedMotion = window.matchMedia
	? window.matchMedia( '(prefers-reduced-motion: reduce)' )
	: null;

/**
 * Whether the screen is small enough for the block's own small-screen speed.
 *
 * @type {MediaQueryList|null}
 */
const smallScreen = window.matchMedia
	? window.matchMedia( SMALL_SCREEN_QUERY )
	: null;

/** @type {WeakMap<Element, Object>} Per-instance state, keyed by the block root. */
const instances = new WeakMap();

/** @type {WeakMap<Element, Element>} Observed child -> owning block root. */
const marqueeOf = new WeakMap();

/** @type {Set<Element>} Instances awaiting a measure pass on the next frame. */
const pending = new Set();

let frameRequest = 0;

/**
 * Logs a namespaced warning.
 *
 * @param {string}  message The message to log.
 * @param {Element} element The element the message relates to.
 */
function warn( message, element ) {
	// eslint-disable-next-line no-console
	console.warn( `[a8csp/marquee] ${ message }`, element );
}

/**
 * A width is only usable if it is a real, positive number. Anything else means
 * the element is not laid out yet (display:none, zero-width parent, empty
 * content) and must be treated as "measure again later", never as a loop bound.
 *
 * @param {number} value The measured value.
 *
 * @return {boolean} True when the value can be used for layout math.
 */
function isUsableSize( value ) {
	return Number.isFinite( value ) && value > 0;
}

/**
 * Queues an instance for measurement on the next animation frame. Multiple
 * signals (resize, image load, injection) collapse into a single pass.
 *
 * @param {Element} marquee The block root.
 */
function scheduleUpdate( marquee ) {
	pending.add( marquee );

	if ( frameRequest ) {
		return;
	}

	frameRequest = window.requestAnimationFrame( () => {
		frameRequest = 0;
		const batch = Array.from( pending );
		pending.clear();
		batch.forEach( update );
	} );
}

/**
 * Applies the play state derived from visibility and what the visitor stopped.
 *
 * @param {Object} state The instance state.
 */
function updatePlayState( state ) {
	state.itemsContainer.style.setProperty(
		'--play-state',
		state.visible && ! state.hovered && ! state.focused && ! state.paused
			? 'running'
			: 'paused'
	);
}

/**
 * Adds the pause button. It comes before the row, so a keyboard reaches it
 * before the items it stops.
 *
 * @param {Element} marquee The block root.
 * @param {Object}  state   The instance state.
 */
function addPauseButton( marquee, state ) {
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.className = 'marquee-toggle';
	button.innerHTML =
		'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path/></svg>';

	const render = () => {
		button.setAttribute(
			'aria-label',
			state.paused
				? __( 'Play animation', 'marquee' )
				: __( 'Pause animation', 'marquee' )
		);
		button
			.querySelector( 'path' )
			.setAttribute( 'd', state.paused ? PLAY_ICON : PAUSE_ICON );
	};
	render();

	button.addEventListener( 'click', () => {
		state.paused = ! state.paused;
		// The pointer is on the button, and after a tap it stays there. Pause on
		// Hover would keep the row still after Play.
		state.hovered = false;
		render();
		updatePlayState( state );
	} );

	marquee.prepend( button );
}

/**
 * Stops the row while the keyboard is in it. The row goes back to its start,
 * because an item the animation has moved past the edge can't be scrolled to.
 *
 * @param {Element} marquee The block root.
 * @param {Object}  state   The instance state.
 */
function stopOnFocus( marquee, state ) {
	const { content } = state;

	content.addEventListener( 'focusin', ( { target } ) => {
		// With motion reduced the row is still, and the visitor scrolls it. A
		// mouse press focuses a link too, and moving the row then would take the
		// link away from the pointer before the click.
		if (
			( reducedMotion && reducedMotion.matches ) ||
			! target.matches( ':focus-visible' )
		) {
			return;
		}
		state.focused = true;
		marquee.classList.add( 'is-focused' );
		updatePlayState( state );
		target.scrollIntoView( { block: 'nearest', inline: 'nearest' } );
	} );

	content.addEventListener( 'focusout', ( { relatedTarget } ) => {
		if ( ! state.focused || content.contains( relatedTarget ) ) {
			return;
		}
		state.focused = false;
		marquee.classList.remove( 'is-focused' );
		content.scrollLeft = 0;
		updatePlayState( state );
	} );
}

/**
 * With motion reduced, content wider than the block is scrolled by hand.
 * Safari doesn't make scroll containers keyboard-focusable, so expose the row
 * as a focusable, labelled region while it can scroll, and remove that again
 * when motion is allowed or the content fits.
 *
 * @param {Object} state The instance state.
 */
function updateScrollRegion( state ) {
	const { content } = state;
	if ( ! content ) {
		return;
	}

	const scrollable =
		!! reducedMotion &&
		reducedMotion.matches &&
		content.scrollWidth > content.clientWidth;

	if ( scrollable === state.scrollable ) {
		return;
	}
	state.scrollable = scrollable;

	if ( scrollable ) {
		content.setAttribute( 'tabindex', '0' );
	} else {
		content.removeAttribute( 'tabindex' );
	}

	// A name set in the editor stays, whether or not the row can scroll.
	if ( state.named ) {
		return;
	}

	if ( scrollable ) {
		content.setAttribute( 'role', 'region' );
		content.setAttribute( 'aria-label', __( 'Marquee', 'marquee' ) );
	} else {
		content.removeAttribute( 'role' );
		content.removeAttribute( 'aria-label' );
	}
}

/**
 * Core lazy-loads images, and a browser only loads a lazy image once it is
 * close to the viewport and, in Safari, inside the row's clip. Images past the
 * edge of the row would stay blank until the animation dragged them in, so
 * load every image in the row as soon as the row itself is near the viewport.
 *
 * @param {Object} state The instance state.
 */
function loadImages( state ) {
	if ( state.imagesRequested ) {
		return;
	}
	state.imagesRequested = true;

	// The template too, so copies added later are not lazy either.
	[ state.itemsContainer, state.template ].forEach( ( root ) =>
		root.querySelectorAll( 'img[loading="lazy"]' ).forEach( ( img ) => {
			img.loading = 'eager';
		} )
	);
}

/**
 * Prepares an item for use as a copy. A copy repeats what the original already
 * says, so it is hidden from assistive technology and taken out of the tab
 * order. It is not made inert: most of the visible row is copies, and a link
 * in a copy must still respond to a click.
 *
 * @param {Element} item A clone of an original item.
 *
 * @return {Element} The same item.
 */
function hideCopy( item ) {
	item.setAttribute( 'aria-hidden', 'true' );

	if ( item.matches( FOCUSABLE_SELECTOR ) ) {
		item.setAttribute( 'tabindex', '-1' );
	}
	item.querySelectorAll( FOCUSABLE_SELECTOR ).forEach( ( element ) => {
		element.setAttribute( 'tabindex', '-1' );
	} );

	return item;
}

/**
 * Grows or shrinks the track to the requested number of copies of the original
 * content. The original nodes are never re-parsed: copies are cloned from a
 * template captured at init, so images stay cached and item identity is kept.
 *
 * @param {Object} state  The instance state.
 * @param {number} copies Total number of copies the track should contain.
 */
function applyCopies( state, copies ) {
	const { itemsContainer, template, originalCount } = state;

	if ( copies > state.copies ) {
		const fragment = document.createDocumentFragment();
		for ( let i = state.copies; i < copies; i++ ) {
			fragment.appendChild( template.cloneNode( true ) );
		}
		itemsContainer.appendChild( fragment );
	} else if ( copies < state.copies ) {
		const keep = copies * originalCount;
		while ( itemsContainer.children.length > keep ) {
			itemsContainer.removeChild( itemsContainer.lastElementChild );
		}
	}

	state.copies = copies;
}

/**
 * Measures one copy of the content, decides how many copies are needed, and
 * publishes the animation custom properties. Safe to call any number of times.
 *
 * @param {Element} marquee The block root.
 */
function update( marquee ) {
	const state = instances.get( marquee );

	if ( ! state || ! marquee.isConnected ) {
		return;
	}

	const { itemsContainer, originalCount } = state;

	// Measure only the pristine first copy; appending copies must not feed back
	// into the measurement.
	const items = Array.prototype.slice.call(
		itemsContainer.children,
		0,
		originalCount
	);

	const gap =
		parseFloat(
			window.getComputedStyle( itemsContainer ).getPropertyValue( 'gap' )
		) || 0;

	const itemsWidth = items.reduce(
		( sum, item ) => sum + item.offsetWidth,
		0
	);
	const totalWidth = itemsWidth + gap * items.length;
	const containerWidth = marquee.offsetWidth;

	// The guard. Zero/NaN/Infinity widths are a reason to stop, not to loop:
	// `containerWidth * 2 / 0` is `Infinity`, and `i < Infinity` never ends.
	// The ResizeObserver calls us back as soon as the element has a real size.
	if ( ! isUsableSize( totalWidth ) || ! isUsableSize( containerWidth ) ) {
		if ( isUsableSize( containerWidth ) && ! state.warnedZeroWidth ) {
			state.warnedZeroWidth = true;
			warn(
				'Marquee content measured 0px wide while the block is visible; animation is on hold until the items report a size.',
				marquee
			);
		}
		return;
	}

	state.warnedZeroWidth = false;

	const minTotal = containerWidth * 2;
	let copies =
		reducedMotion && reducedMotion.matches
			? 1
			: Math.max( 2, Math.ceil( minTotal / totalWidth ) );

	if ( copies > MAX_COPIES ) {
		warn(
			`Marquee needed ${ copies } copies to fill the track (content ${ totalWidth }px, track ${ containerWidth }px); capping at ${ MAX_COPIES }. The loop may visibly restart.`,
			marquee
		);
		copies = MAX_COPIES;
	}

	// Nothing measurable changed, so leave the running animation alone.
	const speed =
		( smallScreen && smallScreen.matches && state.speedSmall ) ||
		state.speed;
	const signature = `${ totalWidth }:${ copies }:${ speed }`;
	if ( state.signature === signature ) {
		updateScrollRegion( state );
		return;
	}
	state.signature = signature;

	applyCopies( state, copies );

	itemsContainer.style.setProperty(
		'--marquee-translate',
		`${ totalWidth }px`
	);

	// Speed is pixels per second. One loop moves the track by one copy of the
	// content, so the duration depends only on that copy, never on how many
	// copies were needed to fill the track. The editor preview uses the same
	// definition, so the two run at the same speed.
	const duration = totalWidth / speed;
	itemsContainer.style.setProperty( '--duration', `${ duration }s` );

	updateScrollRegion( state );
}

/**
 * Re-measures whenever the block or its track changes size: window resizes,
 * images finishing loading, and — critically — a hidden instance (modal, tab)
 * gaining a real size for the first time.
 */
const resizeObserver = window.ResizeObserver
	? new window.ResizeObserver( ( entries ) => {
			entries.forEach( ( entry ) => {
				const marquee = instances.has( entry.target )
					? entry.target
					: marqueeOf.get( entry.target );

				if ( marquee ) {
					scheduleUpdate( marquee );
				}
			} );
	  } )
	: null;

/**
 * Pauses off-screen instances so a page full of marquees does not keep the
 * compositor busy animating things nobody can see.
 */
const visibilityObserver = window.IntersectionObserver
	? new window.IntersectionObserver(
			( entries ) => {
				entries.forEach( ( entry ) => {
					const state = instances.get( entry.target );
					if ( ! state ) {
						return;
					}
					state.visible = entry.isIntersecting;
					if ( state.visible ) {
						loadImages( state );
					}
					updatePlayState( state );
				} );
			},
			{ rootMargin: '200px' }
	  )
	: null;

/**
 * Reads a speed from one of the block's classes.
 *
 * @param {Element} marquee The block root.
 * @param {string}  prefix  The part of the class before the number.
 *
 * @return {number} The speed, or 0 when there is no usable one.
 */
function readSpeed( marquee, prefix ) {
	const speedClass = Array.from( marquee.classList ).find( ( cls ) =>
		cls.startsWith( prefix )
	);
	const speed = speedClass
		? parseFloat( speedClass.slice( prefix.length ) )
		: 0;

	return isUsableSize( speed ) ? speed : 0;
}

/**
 * Sets up a single marquee instance.
 *
 * @param {Element} marquee The block root.
 */
function initMarquee( marquee ) {
	if ( instances.has( marquee ) ) {
		return;
	}

	const itemsContainer = marquee.querySelector( ITEMS_SELECTOR );
	if ( ! itemsContainer ) {
		warn( `Could not find ${ ITEMS_SELECTOR } container.`, marquee );
		return;
	}

	const originalItems = Array.from( itemsContainer.children );
	if ( ! originalItems.length ) {
		warn( 'Marquee has no items to scroll.', marquee );
		return;
	}

	// Speeds are set by classes: speed-50 means 50, and small-speed-30 means 30
	// on small screens.
	const speed = readSpeed( marquee, 'speed-' ) || 50;
	const speedSmall = readSpeed( marquee, 'small-speed-' );

	// The template only ever produces copies, so hide its items once here.
	const template = document.createDocumentFragment();
	originalItems.forEach( ( item ) => {
		template.appendChild( hideCopy( item.cloneNode( true ) ) );
	} );

	const content = marquee.querySelector( CONTENT_SELECTOR );

	const state = {
		content,
		named: !! content && content.hasAttribute( 'aria-label' ),
		itemsContainer,
		template,
		originalCount: originalItems.length,
		copies: 1,
		speed,
		speedSmall,
		signature: '',
		visible: true,
		hovered: false,
		focused: false,
		paused: false,
		warnedZeroWidth: false,
		scrollable: false,
		imagesRequested: false,
	};

	instances.set( marquee, state );
	marqueeOf.set( itemsContainer, marquee );

	if ( marquee.classList.contains( 'has-pause-button' ) ) {
		addPauseButton( marquee, state );
	}

	if ( content ) {
		stopOnFocus( marquee, state );
	}

	if ( marquee.classList.contains( 'has-pause-on-hover' ) ) {
		const onEnter = () => {
			state.hovered = true;
			updatePlayState( state );
		};
		marquee.addEventListener( 'mouseenter', onEnter );
		// Also when the pointer comes from the pause button, after Play.
		content?.addEventListener( 'mouseenter', onEnter );

		marquee.addEventListener( 'mouseleave', () => {
			state.hovered = false;
			updatePlayState( state );
		} );
	}

	if ( resizeObserver ) {
		// The block root tracks the available width; the items track tracks
		// content width (late-loading images, web fonts, injected items).
		resizeObserver.observe( marquee );
		resizeObserver.observe( itemsContainer );

		// The track's own box stops growing once it is wider than the row, so
		// watch the measured items too. Otherwise an image that loads after
		// the first measurement leaves the loop distance too short.
		originalItems.forEach( ( item ) => {
			marqueeOf.set( item, marquee );
			resizeObserver.observe( item );
		} );
	} else {
		window.addEventListener( 'resize', () => scheduleUpdate( marquee ) );
		window.addEventListener( 'load', () => scheduleUpdate( marquee ) );
	}

	if ( visibilityObserver ) {
		visibilityObserver.observe( marquee );
	} else {
		loadImages( state );
	}

	scheduleUpdate( marquee );
}

/**
 * Initializes every marquee inside a root node. Non-element nodes (text nodes
 * from a MutationObserver, for instance) are ignored.
 *
 * @param {Element|Document} root The node to search.
 */
function initWithin( root ) {
	if ( ! root || typeof root.querySelectorAll !== 'function' ) {
		return;
	}

	if ( typeof root.closest === 'function' ) {
		// Covers both the node itself and content injected into a marquee that
		// was empty (and therefore skipped) at init time.
		const owner = root.closest( MARQUEE_SELECTOR );
		if ( owner ) {
			initMarquee( owner );
		}
	}

	root.querySelectorAll( MARQUEE_SELECTOR ).forEach( initMarquee );
}

/**
 * Picks up marquees injected after load (modals, AJAX, block previews).
 */
function watchForNewMarquees() {
	if ( ! window.MutationObserver ) {
		return;
	}

	new window.MutationObserver( ( mutations ) => {
		mutations.forEach( ( mutation ) => {
			mutation.addedNodes.forEach( initWithin );
		} );
	} ).observe( document.body, { childList: true, subtree: true } );
}

let started = false;

function start() {
	if ( started ) {
		return;
	}
	started = true;

	initWithin( document.body );
	watchForNewMarquees();

	// Re-measure every marquee if the reduced motion preference changes. When
	// motion is allowed again, drop any manual scroll offset first: the row
	// keeps it under `overflow: hidden`, which would shift the restarted
	// animation.
	if ( reducedMotion && reducedMotion.addEventListener ) {
		reducedMotion.addEventListener( 'change', () =>
			document
				.querySelectorAll( MARQUEE_SELECTOR )
				.forEach( ( marquee ) => {
					const content = marquee.querySelector( CONTENT_SELECTOR );
					if ( content && ! reducedMotion.matches ) {
						content.scrollLeft = 0;
					}
					scheduleUpdate( marquee );
				} )
		);
	}

	// A marquee with a fixed width doesn't change size with the screen.
	if ( smallScreen && smallScreen.addEventListener ) {
		smallScreen.addEventListener( 'change', () =>
			document
				.querySelectorAll( MARQUEE_SELECTOR )
				.forEach( ( marquee ) => scheduleUpdate( marquee ) )
		);
	}
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', start );
} else {
	start();
}
