// Component tokens of "togglebutton".
// Originally extracted from the Helix preset of the former helix-core; this file is the source now.
import type { TokenTree } from '../types.ts';

export const togglebutton = {
  root: {
    padding: '{space.1}',
    borderRadius: '{content.border.radius}',
    gap: '{space.2}',
    fontWeight: '500',
    disabledBackground: '{form.field.disabled.background}',
    disabledBorderColor: '{border.control.disabled}',
    disabledColor: '{form.field.disabled.color}',
    invalidBorderColor: '{form.field.invalid.border.color}',
    focusRing: {
      width: '{focus.ring.width}',
      style: '{focus.ring.style}',
      color: '{focus.ring.color}',
      offset: '{focus.ring.offset}',
      shadow: '{focus.ring.shadow}',
    },
    transitionDuration: '{form.field.transition.duration}',
    sm: {
      fontSize: '{form.field.sm.font.size}',
      padding: '{space.1}',
    },
    lg: {
      fontSize: '{form.field.lg.font.size}',
      padding: '{space.1}',
    },
  },
  icon: {
    disabledColor: '{form.field.disabled.color}',
  },
  content: {
    padding: '0.25rem 0.75rem',
    borderRadius: '{content.border.radius}',
    checkedShadow: 'none',
    sm: {
      padding: '0.25rem 0.75rem',
    },
    lg: {
      padding: '0.25rem 0.75rem',
    },
  },
  colorScheme: {
    light: {
      root: {
        background: '{surface.100}',
        checkedBackground: '{primary.color}',
        checkedDisabledBackground: '{surface.400}',
        checkedDisabledColor: '{surface.0}',
        hoverBackground: '{surface.100}',
        borderColor: '{border.control}',
        color: '{surface.500}',
        hoverColor: '{surface.700}',
        checkedColor: '{primary.contrast.color}',
        checkedBorderColor: '{primary.color}',
      },
      content: {
        checkedBackground: 'transparent',
      },
      icon: {
        color: '{surface.500}',
        hoverColor: '{surface.700}',
        checkedColor: '{primary.contrast.color}',
      },
    },
    dark: {
      root: {
        background: '{surface.950}',
        checkedBackground: '{primary.color}',
        checkedDisabledBackground: '{surface.500}',
        checkedDisabledColor: '{surface.950}',
        hoverBackground: '{surface.950}',
        borderColor: '{border.control}',
        color: '{surface.400}',
        hoverColor: '{surface.300}',
        checkedColor: '{primary.contrast.color}',
        checkedBorderColor: '{primary.color}',
      },
      content: {
        checkedBackground: 'transparent',
      },
      icon: {
        color: '{surface.400}',
        hoverColor: '{surface.300}',
        checkedColor: '{primary.contrast.color}',
      },
    },
  },
} satisfies TokenTree;
