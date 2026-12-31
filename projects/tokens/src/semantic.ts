// Semantic tokens: what the primitives mean (primary, surface, text, form field, overlay …), with the light and dark colour schemes.
// Originally extracted from the Helix preset of the former helix-core; this file is the source now.
import type {
  FontFamilyTokens,
  FontSizeScale,
  MeasureTokens,
  ScrollbarColorTokens,
  ScrollbarTokens,
  SpaceScale,
  TargetSizeTokens,
  TokenTree,
} from './types.ts';

export const semantic = {
  transitionDuration: '0.2s',
  focusRing: {
    width: '1px',
    style: 'solid',
    color: '{primary.color}',
    offset: '2px',
    shadow: 'none',
  },
  disabledOpacity: '0.6',
  iconSize: '1rem',
  anchorGutter: '2px',
  // one family for the UI and one for code (ADR 0018); the Inter file is loaded by the application
  fontFamily: {
    sans: '"Inter Variable", "Inter", ui-sans-serif, system-ui, sans-serif',
    mono: 'ui-monospace, "SF Mono", menlo, monaco, consolas, monospace',
  } satisfies FontFamilyTokens,
  // the type scale and the spacing scale (ADR 0009): rem, so the density scales them
  fontSize: {
    xs: '0.75rem',
    sm: '0.875rem',
    md: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '2rem',
  } satisfies FontSizeScale,
  space: {
    1: '0.25rem',
    2: '0.5rem',
    3: '0.75rem',
    4: '1rem',
    5: '1.25rem',
    6: '1.5rem',
    7: '1.75rem',
    8: '2rem',
  } satisfies SpaceScale,
  // the widest running text (ADR 0025): `ch`, so it follows the font size of the element that uses it
  measure: {
    text: '80ch',
  } satisfies MeasureTokens,
  // the smallest interactive target (ADR 0026): px, so the compact density cannot shrink it
  targetSize: {
    min: '24px',
  } satisfies TargetSizeTokens,
  // the scrollbars of a desktop app (ADR 0028): applied by the helix-app stylesheet
  scrollbar: {
    width: 'thin',
  } satisfies ScrollbarTokens,
  primary: {
    50: '{indigo.50}',
    100: '{indigo.100}',
    200: '{indigo.200}',
    300: '{indigo.300}',
    400: '{indigo.400}',
    500: '{indigo.500}',
    600: '{indigo.600}',
    700: '{indigo.700}',
    800: '{indigo.800}',
    900: '{indigo.900}',
    950: '{indigo.950}',
  },
  formField: {
    paddingX: '{space.3}',
    paddingY: '{space.2}',
    sm: {
      fontSize: '{fontSize.sm}',
      paddingX: '0.625rem',
      paddingY: '0.375rem',
    },
    lg: {
      fontSize: '{fontSize.lg}',
      paddingX: '0.875rem',
      paddingY: '0.625rem',
    },
    borderRadius: '{border.radius.md}',
    focusRing: {
      width: '0',
      style: 'none',
      color: 'transparent',
      offset: '0',
      shadow: 'none',
    },
    transitionDuration: '{transition.duration}',
  },
  list: {
    padding: '0.25rem 0.25rem',
    gap: '2px',
    header: {
      padding: '0.5rem 1rem 0.25rem 1rem',
    },
    option: {
      padding: '0.5rem 0.75rem',
      borderRadius: '{border.radius.sm}',
    },
    optionGroup: {
      padding: '0.5rem 0.75rem',
      fontWeight: '600',
    },
  },
  content: {
    borderRadius: '{border.radius.md}',
  },
  mask: {
    transitionDuration: '0.3s',
  },
  navigation: {
    list: {
      padding: '0.25rem 0.25rem',
      gap: '2px',
    },
    item: {
      padding: '0.5rem 0.75rem',
      borderRadius: '{border.radius.sm}',
      gap: '{space.2}',
    },
    submenuLabel: {
      padding: '0.5rem 0.75rem',
      fontWeight: '600',
    },
    submenuIcon: {
      size: '0.875rem',
    },
  },
  overlay: {
    select: {
      borderRadius: '{border.radius.md}',
      shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
    },
    popover: {
      borderRadius: '{border.radius.md}',
      padding: '{space.3}',
      shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
    },
    modal: {
      borderRadius: '{border.radius.xl}',
      padding: '{space.5}',
      shadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
    },
    navigation: {
      shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
    },
  },
  colorScheme: {
    light: {
      surface: {
        0: '#ffffff',
        50: '#f6f6f7',
        100: '#ebebef',
        200: '#e2e2e3',
        300: '#c2c2c4',
        400: '#98989f',
        500: '#67676c',
        600: '#3c3c43',
        700: '#2e2e32',
        800: '#202127',
        900: '#1b1b1f',
        950: '#161618',
        frame: '{surface.50}',
        panel: '{surface.0}',
        card: '{surface.0}',
        overlay: '{surface.0}',
        hover: '{surface.100}',
      },
      border: {
        panel: '{surface.200}',
        divider: '{surface.100}',
        // what makes a control recognizable: 3:1 on panel, card and overlay with every surface scale (ADR 0053)
        control: 'color-mix(in srgb, {surface.400} 30%, {surface.500})',
        controlHover: '{surface.500}',
        controlDisabled: '{surface.300}',
      },
      primary: {
        color: '{primary.600}',
        contrastColor: '#ffffff',
        hoverColor: '{primary.700}',
        activeColor: '{primary.800}',
      },
      highlight: {
        background: '{primary.50}',
        focusBackground: '{primary.100}',
        color: '{primary.700}',
        focusColor: '{primary.800}',
      },
      scrollbar: {
        thumbColor: '{surface.400}',
        trackColor: '{surface.50}',
      } satisfies ScrollbarColorTokens,
      mask: {
        background: 'rgba(0,0,0,0.4)',
        color: '{surface.200}',
      },
      formField: {
        background: '{surface.0}',
        disabledBackground: '{surface.200}',
        filledBackground: '{surface.50}',
        filledHoverBackground: '{surface.50}',
        filledFocusBackground: '{surface.50}',
        borderColor: '{border.control}',
        hoverBorderColor: '{border.control.hover}',
        focusBorderColor: '{primary.color}',
        invalidBorderColor: '{red.600}',
        color: '{surface.600}',
        disabledColor: '{surface.500}',
        placeholderColor: '{surface.500}',
        invalidPlaceholderColor: '{red.600}',
        floatLabelColor: '{surface.500}',
        floatLabelFocusColor: '{primary.color}',
        floatLabelActiveColor: '{surface.500}',
        floatLabelInvalidColor: '{form.field.invalid.placeholder.color}',
        iconColor: '{surface.400}',
        shadow: '0 0 #0000, 0 0 #0000, 0 1px 2px 0 rgba(18, 18, 23, 0.05)',
      },
      text: {
        color: '{surface.600}',
        hoverColor: '{surface.700}',
        mutedColor: '{surface.500}',
        hoverMutedColor: '{surface.600}',
      },
      content: {
        background: '{surface.panel}',
        hoverBackground: '{surface.hover}',
        borderColor: '{border.panel}',
        color: '{text.color}',
        hoverColor: '{text.hover.color}',
      },
      overlay: {
        select: {
          background: '{surface.overlay}',
          borderColor: '{border.panel}',
          color: '{text.color}',
        },
        popover: {
          background: '{surface.overlay}',
          borderColor: '{border.panel}',
          color: '{text.color}',
        },
        modal: {
          background: '{surface.overlay}',
          borderColor: '{border.panel}',
          color: '{text.color}',
        },
      },
      list: {
        option: {
          focusBackground: '{surface.hover}',
          selectedBackground: '{highlight.background}',
          selectedFocusBackground: '{highlight.focus.background}',
          color: '{text.color}',
          focusColor: '{text.hover.color}',
          selectedColor: '{highlight.color}',
          selectedFocusColor: '{highlight.focus.color}',
          icon: {
            color: '{surface.400}',
            focusColor: '{surface.500}',
          },
        },
        optionGroup: {
          background: 'transparent',
          color: '{text.muted.color}',
        },
      },
      navigation: {
        item: {
          focusBackground: '{surface.hover}',
          activeBackground: '{surface.hover}',
          color: '{text.color}',
          focusColor: '{text.hover.color}',
          activeColor: '{text.hover.color}',
          icon: {
            color: '{surface.400}',
            focusColor: '{surface.500}',
            activeColor: '{surface.500}',
          },
        },
        submenuLabel: {
          background: 'transparent',
          color: '{text.muted.color}',
        },
        submenuIcon: {
          color: '{surface.400}',
          focusColor: '{surface.500}',
          activeColor: '{surface.500}',
        },
      },
    },
    dark: {
      surface: {
        0: '#ffffff',
        50: '#f6f6f7',
        100: '#ebebef',
        200: '#e2e2e3',
        300: '#c2c2c4',
        400: '#98989f',
        500: '#67676c',
        600: '#3c3c43',
        700: '#2e2e32',
        800: '#202127',
        900: '#1b1b1f',
        950: '#161618',
        frame: '{surface.950}',
        panel: '{surface.900}',
        card: '{surface.800}',
        overlay: '{surface.800}',
        hover: '{surface.700}',
      },
      border: {
        panel: '{surface.700}',
        divider: '{surface.700}',
        control: 'color-mix(in srgb, {surface.400} 60%, {surface.500})',
        controlHover: '{surface.400}',
        controlDisabled: '{surface.600}',
      },
      primary: {
        color: '{primary.400}',
        contrastColor: '{surface.950}',
        hoverColor: '{primary.300}',
        activeColor: '{primary.200}',
      },
      highlight: {
        background: 'color-mix(in srgb, {primary.400}, transparent 84%)',
        focusBackground: 'color-mix(in srgb, {primary.400}, transparent 76%)',
        color: 'rgba(255,255,255,.87)',
        focusColor: 'rgba(255,255,255,.87)',
      },
      scrollbar: {
        thumbColor: '{surface.500}',
        trackColor: '{surface.900}',
      } satisfies ScrollbarColorTokens,
      mask: {
        background: 'rgba(0,0,0,0.6)',
        color: '{surface.200}',
      },
      formField: {
        background: '{surface.950}',
        disabledBackground: '{surface.700}',
        filledBackground: '{surface.800}',
        filledHoverBackground: '{surface.800}',
        filledFocusBackground: '{surface.800}',
        borderColor: '{border.control}',
        hoverBorderColor: '{border.control.hover}',
        focusBorderColor: '{primary.color}',
        invalidBorderColor: '{red.300}',
        color: '{text.color}',
        disabledColor: '{surface.400}',
        placeholderColor: '{surface.400}',
        invalidPlaceholderColor: '{red.400}',
        floatLabelColor: '{surface.400}',
        floatLabelFocusColor: '{primary.color}',
        floatLabelActiveColor: '{surface.400}',
        floatLabelInvalidColor: '{form.field.invalid.placeholder.color}',
        iconColor: '{surface.400}',
        shadow: '0 0 #0000, 0 0 #0000, 0 1px 2px 0 rgba(18, 18, 23, 0.05)',
      },
      text: {
        color: '#dfdfd6',
        hoverColor: '{surface.50}',
        mutedColor: '{surface.400}',
        hoverMutedColor: '{surface.300}',
      },
      content: {
        background: '{surface.panel}',
        hoverBackground: '{surface.hover}',
        borderColor: '{border.panel}',
        color: '{text.color}',
        hoverColor: '{text.hover.color}',
      },
      overlay: {
        select: {
          background: '{surface.overlay}',
          borderColor: '{border.panel}',
          color: '{text.color}',
          shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -2px rgba(0, 0, 0, 0.4)',
        },
        popover: {
          background: '{surface.overlay}',
          borderColor: '{border.panel}',
          color: '{text.color}',
          shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -2px rgba(0, 0, 0, 0.4)',
        },
        modal: {
          background: '{surface.overlay}',
          borderColor: '{border.panel}',
          color: '{text.color}',
          shadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.4)',
        },
        navigation: {
          shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -2px rgba(0, 0, 0, 0.4)',
        },
      },
      list: {
        option: {
          focusBackground: '{surface.hover}',
          selectedBackground: '{highlight.background}',
          selectedFocusBackground: '{highlight.focus.background}',
          color: '{text.color}',
          focusColor: '{text.hover.color}',
          selectedColor: '{highlight.color}',
          selectedFocusColor: '{highlight.focus.color}',
          icon: {
            color: '{surface.500}',
            focusColor: '{surface.400}',
          },
        },
        optionGroup: {
          background: 'transparent',
          color: '{text.muted.color}',
        },
      },
      navigation: {
        item: {
          focusBackground: '{surface.hover}',
          activeBackground: '{surface.hover}',
          color: '{text.color}',
          focusColor: '{text.hover.color}',
          activeColor: '{text.hover.color}',
          icon: {
            color: '{surface.500}',
            focusColor: '{surface.400}',
            activeColor: '{surface.400}',
          },
        },
        submenuLabel: {
          background: 'transparent',
          color: '{text.muted.color}',
        },
        submenuIcon: {
          color: '{surface.500}',
          focusColor: '{surface.400}',
          activeColor: '{surface.400}',
        },
      },
    },
  },
} satisfies TokenTree;
