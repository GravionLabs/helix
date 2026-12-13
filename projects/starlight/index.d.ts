import type { StarlightPlugin, StarlightUserConfig } from '@astrojs/starlight/types';

/** A link of the top navigation, before the theme switch and the social icons. */
export interface HelixNavLink {
  text: string;
  /** A path from the site root (`/guide/`, the `base` is added) or an absolute URL. */
  link: string;
}

export interface HelixStarlightOptions {
  /**
   * The brand color: one CSS color (the dark steps are mixed from it) or a color per scheme.
   * Without it the site keeps the VitePress indigo.
   */
  brand?: string | { light: string; dark?: string };
  /** The logo next to the title: a path (`./src/assets/logo.svg`) or Starlight's own `logo` object. */
  logo?: string | StarlightUserConfig['logo'];
  /** The nav links of the header. */
  nav?: HelixNavLink[];
  /** The footer message of the home page (`template: splash`), e.g. "Released under the MIT license." */
  footer?: string;
}

/** The Starlight plugin of the Helix theme. */
export default function helixStarlight(options?: HelixStarlightOptions): StarlightPlugin;

/** The component overrides the plugin registers. */
export declare const COMPONENTS: Record<'Hero' | 'SocialIcons' | 'ThemeSelect' | 'Footer', string>;
/** The stylesheet the plugin registers. */
export declare const CSS: string;
/** The Expressive Code config the plugin sets when the site sets none. */
export declare const EXPRESSIVE_CODE: NonNullable<
  Exclude<StarlightUserConfig['expressiveCode'], boolean>
>;
/** The custom properties of a brand color, or `null` without one. */
export declare function brandCss(brand: HelixStarlightOptions['brand']): string | null;
/** The VitePress 404 page the plugin injects in place of Starlight's (unless the site sets `disable404Route`). */
export declare const NOT_FOUND_ROUTE: string;
/** The English footer strings the plugin injects (edit link, previous and next page); a site's own strings win. */
export declare const TRANSLATIONS: {
  en: Record<'page.editLink' | 'page.previousLink' | 'page.nextLink', string>;
};
