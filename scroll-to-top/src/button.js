/**
 * The button's inline styles, shared by the editor and the saved markup.
 *
 * With every setting at its default, the result has to stay the same as in earlier versions: a saved
 * button that no longer matches is reported as invalid in the editor.
 *
 * @param {Object} attributes The block attributes.
 *
 * @return {Object} The inline styles.
 */
export function getButtonStyle( attributes ) {
	const {
		borderColor,
		borderRadius,
		borderWidth,
		buttonPosition,
		buttonAlignment,
		buttonFloatingRight,
		buttonFloatingBottom,
	} = attributes;
	const style = {
		borderColor,
		borderRadius: `${ borderRadius }px`,
		borderWidth: `${ borderWidth }px`,
	};

	if ( buttonPosition !== 'fixed' ) {
		return {
			...style,
			position: 'relative',
			right: 'auto',
			bottom: 'auto',
		};
	}

	const side = `${ buttonFloatingRight }px`;
	const horizontal = {
		left: { right: 'auto', left: side },
		center: {
			right: '0px',
			left: '0px',
			width: 'fit-content',
			margin: '0 auto',
		},
		right: { right: side },
	};

	return {
		...style,
		position: 'fixed',
		...( horizontal[ buttonAlignment ] || horizontal.right ),
		bottom: `${ buttonFloatingBottom }px`,
	};
}

/**
 * The styles for the text and the icon's hover color. Empty unless one of those is used.
 *
 * @param {Object} attributes The block attributes.
 *
 * @return {string} The CSS.
 */
export function getForegroundStyles( attributes ) {
	const { label, iconColor, iconColorHover } = attributes;
	let css = '';

	if ( label ) {
		css += `.scroll-to-top-button { color: ${ iconColor }; }`;
	}

	if ( iconColorHover ) {
		css += `.scroll-to-top-button:hover { color: ${ iconColorHover }; } .scroll-to-top-button:hover path { fill: ${ iconColorHover }; }`;
	}

	return css;
}
