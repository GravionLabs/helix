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
    disabledBorderColor: '{form.field.disabled.background}',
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
    checkedShadow: '0px 1px 2px 0px rgba(0, 0, 0, 0.02), 0px 1px 2px 0px rgba(0, 0, 0, 0.04)',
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
        checkedBackground: '{surface.100}',
        hoverBackground: '{surface.100}',
        borderColor: '{border.control}',
        color: '{surface.500}',
        hoverColor: '{surface.700}',
        checkedColor: '{surface.900}',
        checkedBorderColor: '{border.control}',
      },
      content: {
        checkedBackground: '{surface.0}',
      },
      icon: {
        color: '{surface.500}',
        hoverColor: '{surface.700}',
        checkedColor: '{surface.900}',
      },
    },
    dark: {
      root: {
        background: '{surface.950}',
        checkedBackground: '{surface.950}',
        hoverBackground: '{surface.950}',
        borderColor: '{border.control}',
        color: '{surface.400}',
        hoverColor: '{surface.300}',
        checkedColor: '{surface.0}',
        checkedBorderColor: '{border.control}',
      },
      content: {
        checkedBackground: '{surface.800}',
      },
      icon: {
        color: '{surface.400}',
        hoverColor: '{surface.300}',
        checkedColor: '{surface.0}',
      },
    },
  },
} satisfies TokenTree;
