// The shape of every token module: nested records whose leaves are CSS values or `{path}` references to
// other tokens (`{primary.600}`). Data only: no functions, no imports of any styling engine.
export interface TokenTree {
  [key: string]: string | number | TokenTree;
}

/** The steps of the type scale (`--h-font-size-*`, ADR 0009). */
export type FontSizeStep = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';

/** The steps of the spacing scale (`--h-space-*`, ADR 0009): multiples of 0.25rem. */
export type SpaceStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type FontSizeScale = Record<FontSizeStep, string>;

export type SpaceScale = Record<SpaceStep, string>;

/** The font families (`--h-font-family-*`, ADR 0018): one for the UI, one for code. */
export type FontFamilyTokens = Record<'sans' | 'mono', string>;

/** The line lengths (`--h-measure-*`, ADR 0025): `text` is the widest running text. */
export type MeasureTokens = Record<'text', string>;

/** The target sizes (`--h-target-size-*`, ADR 0026): `min` is the smallest height and width of an interactive target. */
export type TargetSizeTokens = Record<'min', string>;

/** The scrollbar width (`--h-scrollbar-width`, ADR 0027): a `scrollbar-width` keyword. */
export type ScrollbarTokens = Record<'width', 'auto' | 'thin' | 'none'>;

/** The scrollbar colors of a color scheme (`--h-scrollbar-*-color`, ADR 0027). */
export type ScrollbarColorTokens = Record<'thumbColor' | 'trackColor', string>;
