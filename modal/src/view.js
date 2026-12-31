/**
 * WordPress dependencies
 */
import { store, getContext, getElement, withSyncEvent } from '@wordpress/interactivity';

// Where the last press started. A drag, such as one that selects text, ends in a click on whatever
// element holds both of its ends, and that can be an empty wrapper.
let pressed = null;

document.addEventListener(
	'pointerdown',
	( event ) => {
		pressed = event.target;
	},
	true
);

const { actions, state, helpers } = store( 'a8csp/modal', {
	state: {
		get isModalOpen() {
			const { id } = getContext();
			return state.selected === id;
		},
		clickedButton: null,
	},
	actions: {
		focusOpen() {
			const { id } = getContext();
			const modal = helpers.getModal( id );
			const focusElements = [ ...modal.querySelectorAll(
				'a[href], button, textarea, input, select, [tabindex]:not([tabindex="-1"]'
				) ].filter( element => ! element.hasAttribute( 'disabled' ) && ! element.getAttribute('aria-hidden') );
			const focusElement = focusElements[ 0 ] || null;
			const closeBtn = helpers.getCloseBtn( modal );
	
			if ( focusElement ) {
				focusElement.focus();
			} else {
				closeBtn.focus();
			}

			if ( helpers.hasTransition( modal ) ) {
				modal.removeEventListener( 'transitionend', actions.focusOpen );
			}
		},
		focusClose() {
			const { id } = getContext();
			const modal = helpers.getModal( id );
			const button = helpers.getButton( state.clickedButton );
			button.focus();

			if ( helpers.hasTransition( modal ) ) {
				modal.removeEventListener( 'transitionend', actions.focusOpen );
			}
		},
		closeModal() {
			const { id } = getContext();
			const modal = helpers.getModal( id );
			const body = helpers.getBody();

			state.selected = null;

			helpers.stopMedia( modal );
			actions.togglePageFocus( false );

			// This is needed as the focus cannot be set until the modal is fully visible.
			if ( helpers.hasTransition( modal ) ) {
				modal.addEventListener( 'transitionend', actions.focusClose, false );
			} else {
				actions.focusClose();
			}

			body.classList.remove( 'modal-open' );
		},
		openModal( event ) {
			const { id } = getContext();
			const modal = helpers.getModal( id );

			// The button's template part was deleted or renamed.
			if ( ! modal ) {
				return;
			}

			const body = helpers.getBody();

			// Opening a modal from inside another one hides the first without closing it.
			if ( state.selected && state.selected !== id ) {
				helpers.stopMedia( helpers.getModal( state.selected ) );
			}

			state.selected = id;

			// Don't return focus to the clicked button if it is inside a modal.
			if ( event.target.closest(".wp-block-a8csp-modal-container") === null ) {
				state.clickedButton = event.target.id;
			}

			actions.togglePageFocus( true );

			// This is needed as the focus cannot be set until the modal is fully visible.
			if ( helpers.hasTransition( modal ) ) {
				modal.addEventListener( 'transitionend', actions.focusOpen, false );
			} else {
				actions.focusOpen();
			}

			body.classList.add( 'modal-open' );
		},
		handleModalKeydown( event ) {
			// If Escape close the menu.
			if ( event?.key === 'Escape' ) {
				actions.closeModal();
			}
		},
		togglePageFocus( toggle ) {
			const siteContainer = helpers.getSiteContainer();
			const skipLink = helpers.getSkipLink();

			if ( toggle ) {
				siteContainer?.setAttribute( 'inert', 'true' );
				skipLink?.setAttribute( 'inert', 'true' );
			} else {
				siteContainer?.removeAttribute( 'inert' );
				skipLink?.removeAttribute( 'inert' );
			}
		},
	},
	callbacks: {
		handleModalOutsideClick: withSyncEvent( ( event ) => {
			const { id } = getContext();

			if ( state.selected !== id ) {
				return;
			}

			// The click that opened a modal, from a Modal button with any classes.
			if ( event.target.closest( '.wp-block-a8csp-modal' ) ) {
				return;
			}

			// A click from the keyboard has no detail, and no press before it.
			if ( event.detail && event.target !== pressed ) {
				return;
			}

			const modal = helpers.getModal( id );

			if ( helpers.isBackdropClick( modal, event.target ) ) {
				actions.closeModal();
			}
		} ),
	},
	helpers: {
		getButton: ( button ) => {
			return document.getElementById( button );
		},
		getModal: ( id ) => {
			return document.getElementById( id );
		},
		getSiteContainer: () => {
			return document.getElementsByClassName( 'wp-site-blocks' ) ? document.getElementsByClassName( 'wp-site-blocks' )[ 0 ] : null;
		},
		getSkipLink: () => {
			return document.getElementsByClassName( 'skip-link' ) ? document.getElementsByClassName( 'skip-link' )[ 0 ] : null;
		},
		getCloseBtn: ( modal ) => {
			return modal.getElementsByClassName( 'close-modal' )[ 0 ];
		},
		stopMedia( modal ) {
			modal.querySelectorAll( 'video, audio' ).forEach( ( media ) => {
				// A background video, such as a Cover block's, has no controls to start it again.
				if ( ! ( media.autoplay && media.muted ) ) {
					media.pause();
				}
			} );

			// A player in an iframe can't be paused from here. A new copy stops it, whoever the provider is.
			// Setting its src again can add a step to the browser history.
			modal
				.querySelectorAll( '.wp-block-embed iframe[src]' )
				.forEach( ( iframe ) => {
					iframe.replaceWith( iframe.cloneNode() );
				} );
		},
		hasTransition( element ) {
			return parseFloat( getComputedStyle(element)['transitionDuration'] );
		},
		getBody() {
			return document.body;
		},
		/*
		 * The inner container is full width, and so is a layout wrapper such as a Group with a
		 * content width, so a click beside narrower content lands on one of them. Treat a click as
		 * a backdrop click unless the clicked element, or one of its ancestors inside the modal
		 * content, paints something there: text, media, a control, a background, a border or a shadow.
		 */
		isBackdropClick( modal, target ) {
			const modalInner = modal.querySelector(
				'.wp-block-a8csp-modal-container--inner'
			);

			if ( ! modalInner.contains( target ) ) {
				return true;
			}

			const hasText = [ ...target.childNodes ].some(
				( node ) =>
					node.nodeType === node.TEXT_NODE && node.textContent.trim()
			);

			if ( hasText ) {
				return false;
			}

			for (
				let element = target;
				element !== modalInner;
				element = element.parentElement
			) {
				if ( helpers.paintsContent( element ) ) {
					return false;
				}
			}

			return true;
		},
		paintsContent( element ) {
			if (
				element.matches(
					'a, button, label, input, select, textarea, img, svg, video, audio, iframe, canvas'
				)
			) {
				return true;
			}

			const style = window.getComputedStyle( element );

			return (
				style.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
				style.backgroundImage !== 'none' ||
				style.boxShadow !== 'none' ||
				[ 'Top', 'Right', 'Bottom', 'Left' ].some(
					( side ) =>
						parseFloat( style[ `border${ side }Width` ] ) > 0
				)
			);
		},
	},
} );
