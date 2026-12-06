/**
 * The smallest width of a desktop window in CSS px. From this width up `hx-app-shell`, with the sidebar at its
 * default width, lays out without horizontal scroll. A Tauri app sets at least this as `minWidth` of its main window.
 */
export const HX_WINDOW_MIN_WIDTH = 720;

/** The smallest height of a desktop window in CSS px: at least the `minHeight` of a Tauri app's main window. */
export const HX_WINDOW_MIN_HEIGHT = 480;
