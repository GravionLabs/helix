// Component tokens of "tree".
// Originally extracted from the Helix preset of the former helix-core; this file is the source now.
import type { TokenTree } from '../types.ts';

export const tree = {
  root: {
    background: '{content.background}',
    color: '{content.color}',
    padding: '{space.4}',
    gap: '2px',
    indent: '{space.4}',
    transitionDuration: '{transition.duration}',
  },
  node: {
    padding: '0.25rem 0.5rem',
    borderRadius: '{content.border.radius}',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{highlight.background}',
    color: '{text.color}',
    hoverColor: '{text.hover.color}',
    selectedColor: '{highlight.color}',
    // `inherit` and `0px`: a selected row has no weight and no bar of its own until a theme or a host sets them
    selectedFontWeight: 'inherit',
    selectedIndicatorColor: '{primary.color}',
    selectedIndicatorWidth: '0px',
    focusRing: {
      width: '{focus.ring.width}',
      style: '{focus.ring.style}',
      color: '{focus.ring.color}',
      offset: '-1px',
      shadow: '{focus.ring.shadow}',
    },
    gap: '{space.1}',
  },
  nodeIcon: {
    color: '{text.muted.color}',
    hoverColor: '{text.hover.muted.color}',
    selectedColor: '{highlight.color}',
  },
  nodeToggleButton: {
    borderRadius: '50%',
    size: '1.75rem',
    hoverBackground: '{content.hover.background}',
    selectedHoverBackground: '{content.background}',
    color: '{text.muted.color}',
    hoverColor: '{text.hover.muted.color}',
    selectedHoverColor: '{primary.color}',
    focusRing: {
      width: '{focus.ring.width}',
      style: '{focus.ring.style}',
      color: '{focus.ring.color}',
      offset: '{focus.ring.offset}',
      shadow: '{focus.ring.shadow}',
    },
  },
  loadingIcon: {
    size: '2rem',
  },
  filter: {
    margin: '0 0 0.5rem 0',
  },
  css: '\n    .h-tree-mask.h-overlay-mask {\n        --px-mask-background: light-dark(rgba(255,255,255,0.5),rgba(0,0,0,0.3));\n    }\n',
} satisfies TokenTree;
