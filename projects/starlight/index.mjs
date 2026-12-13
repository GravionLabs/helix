// @gravionlabs/helix-starlight: a Starlight plugin that gives a site the look of the VitePress default theme
// (#1618). It registers the stylesheet and four component overrides through Starlight's plugin API, so the site
// copies no file; the options reach the components through the virtual module `virtual:helix-starlight/config`.

const NAME = '@gravionlabs/helix-starlight';
const VIRTUAL_ID = 'virtual:helix-starlight/config';
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_ID}`;

/** The components the plugin overrides, as package specifiers: Starlight imports them from the site root. */
export const COMPONENTS = {
  Hero: `${NAME}/components/Hero.astro`,
  SocialIcons: `${NAME}/components/SocialIcons.astro`,
  ThemeSelect: `${NAME}/components/ThemeSelect.astro`,
  Footer: `${NAME}/components/Footer.astro`,
};

/** The VitePress 404 page; the plugin injects it in place of Starlight's. */
export const NOT_FOUND_ROUTE = `${NAME}/routes/404.astro`;

/** The English UI strings of the VitePress footer (edit link, previous and next page). A site's own wins. */
export const TRANSLATIONS = {
  en: {
    'page.editLink': 'Edit this page on GitHub',
    'page.previousLink': 'Previous page',
    'page.nextLink': 'Next page',
  },
};

/** The stylesheet: the VitePress tokens mapped to Starlight's, and the rules on Starlight's markup. */
export const CSS = `${NAME}/styles/vitepress.css`;

/** Expressive Code as VitePress shows code blocks: GitHub themes, no frame, the VitePress block colors. */
export const EXPRESSIVE_CODE = {
  themes: ['github-dark', 'github-light'],
  useStarlightUiThemeColors: false,
  defaultProps: { frame: 'none' },
  styleOverrides: {
    borderRadius: '8px',
    borderWidth: '0px',
    codeBackground: 'var(--vp-code-block-bg)',
    codeFontFamily: 'var(--vp-font-family-mono)',
    codeFontSize: '0.875rem',
    codeLineHeight: '1.7',
    codePaddingBlock: '20px',
    codePaddingInline: '24px',
    frames: { shadowColor: 'transparent', frameBoxShadowCssValue: 'none' },
  },
};

// A CSS color value goes into a <style> element: no character that could end the declaration or the element.
const UNSAFE_CSS = /[;{}<>\\]/;

function assertColor(value, name) {
  if (typeof value !== 'string' || value.trim() === '' || UNSAFE_CSS.test(value)) {
    throw new Error(`${NAME}: \`${name}\` must be a CSS color, got ${JSON.stringify(value)}.`);
  }
  return value.trim();
}

/**
 * The custom properties of a brand color, read by `styles/vitepress.css` (`--helix-brand-*` for light,
 * `--helix-brand-dark-*` for dark). VitePress derives three steps and a soft tint from its indigo; the same steps
 * are mixed here from one color. `null` without a brand: the stylesheet keeps the VitePress indigo.
 *
 * @param {import('./index').HelixStarlightOptions['brand']} brand
 * @returns {string | null}
 */
export function brandCss(brand) {
  if (brand === undefined) return null;
  const light = assertColor(typeof brand === 'string' ? brand : brand?.light, 'brand.light');
  const dark =
    typeof brand === 'object' && brand.dark !== undefined
      ? assertColor(brand.dark, 'brand.dark')
      : `color-mix(in oklab, ${light} 45%, white)`;
  const vars = {
    '--helix-brand-1': light,
    '--helix-brand-2': `color-mix(in oklab, ${light} 88%, white)`,
    '--helix-brand-3': `color-mix(in oklab, ${light} 75%, white)`,
    '--helix-brand-soft': `color-mix(in srgb, ${light} 14%, transparent)`,
    '--helix-brand-low': `color-mix(in oklab, ${light} 12%, white)`,
    '--helix-brand-dark-1': dark,
    '--helix-brand-dark-2': `color-mix(in oklab, ${light} 80%, white)`,
    '--helix-brand-dark-3': light,
    '--helix-brand-dark-soft': `color-mix(in srgb, ${light} 16%, transparent)`,
    '--helix-brand-dark-low': `color-mix(in oklab, ${light} 30%, black)`,
  };
  return `:root{${Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';')}}`;
}

/** Checks the nav links: each needs a `text` and a `link`. */
function navOf(nav = []) {
  if (!Array.isArray(nav)) throw new Error(`${NAME}: \`nav\` must be an array of { text, link }.`);
  return nav.map((item, i) => {
    if (typeof item?.text !== 'string' || typeof item?.link !== 'string') {
      throw new Error(`${NAME}: \`nav[${i}]\` needs a \`text\` and a \`link\`.`);
    }
    return { text: item.text, link: item.link };
  });
}

/** The Vite plugin that serves the options to the components. */
function virtualConfig(config) {
  return {
    name: 'helix-starlight-config',
    resolveId: (id) => (id === VIRTUAL_ID ? RESOLVED_VIRTUAL_ID : undefined),
    load: (id) =>
      id === RESOLVED_VIRTUAL_ID ? `export default ${JSON.stringify(config)};` : undefined,
  };
}

/**
 * The Starlight plugin. Add it to `plugins` of `starlight()` in `astro.config.mjs`.
 *
 * @param {import('./index').HelixStarlightOptions} [options]
 * @returns {import('@astrojs/starlight/types').StarlightPlugin}
 */
export default function helixStarlight(options = {}) {
  const nav = navOf(options.nav);
  const footer = options.footer === undefined ? null : String(options.footer);
  const brand = brandCss(options.brand);
  return {
    name: NAME,
    hooks: {
      'config:setup'({ config, updateConfig, addIntegration }) {
        const update = {
          // the site's own overrides and stylesheets win: they come after the plugin's
          components: { ...COMPONENTS, ...config.components },
          customCss: [CSS, ...(config.customCss ?? [])],
        };
        if (brand) update.head = [...(config.head ?? []), { tag: 'style', content: brand }];
        if (options.logo !== undefined) {
          update.logo = typeof options.logo === 'string' ? { src: options.logo } : options.logo;
        }
        // VitePress' outline lists the h2 headings only
        if (config.tableOfContents === undefined) {
          update.tableOfContents = { minHeadingLevel: 2, maxHeadingLevel: 2 };
        }
        if (config.expressiveCode === undefined || config.expressiveCode === true) {
          update.expressiveCode = EXPRESSIVE_CODE;
        }
        // the VitePress 404 page; a site that turned off Starlight's own route keeps its page
        const notFound = !config.disable404Route;
        if (notFound) update.disable404Route = true;
        updateConfig(update);
        addIntegration({
          name: `${NAME}/config`,
          hooks: {
            'astro:config:setup'({ updateConfig: updateAstroConfig, injectRoute }) {
              updateAstroConfig({ vite: { plugins: [virtualConfig({ nav, footer })] } });
              if (notFound) {
                injectRoute({ pattern: '404', entrypoint: NOT_FOUND_ROUTE, prerender: true });
              }
            },
          },
        });
      },
      'i18n:setup'({ injectTranslations }) {
        injectTranslations(TRANSLATIONS);
      },
    },
  };
}
