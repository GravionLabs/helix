import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as sass from 'sass';
import { describe, expect, it } from 'vitest';
import { buildStyles, buildTokens, componentStyles, undefinedVariables } from '../build-ui-css.mjs';

const ROOT = resolve(__dirname, '../..');

describe('helix-ui styles', () => {
  const styles = componentStyles();
  const css = buildStyles(styles);

  it('has a stylesheet per component, in the components layer', () => {
    expect(styles.map((s) => s.name)).toContain('button');
    expect(css).toMatch(/@layer components \{/);
    expect(css.match(/@layer \w+ \{/g)).toHaveLength(1);
    expect(css).toContain('@layer theme, base, components, utilities;');
  });

  it('reads only --h-* tokens or its own --hx-* locals, never an engine class or helix-core name', () => {
    for (const { name, css: source } of styles) {
      const vars = new Set([...source.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]));
      // --helix-layout-gap is the one --helix-* variable of the themes: HxTheme of this package sets it per density
      for (const v of vars)
        expect({ name, v, ok: /^--(h|hx)-/.test(v) || v === '--helix-layout-gap' }).toEqual({
          name,
          v,
          ok: true,
        });
      expect(source).not.toMatch(/\.h-[a-z]/); // core's class prefix
      expect(source).not.toMatch(/p-component|primeng|primeuix/i);
    }
  });

  it('takes the width of each dialog size from its token', () => {
    const css = styles.find((s) => s.name === 'dialog')?.css ?? '';
    for (const size of ['sm', 'md', 'lg']) {
      expect(css).toContain(
        `.hx-dialog-size-${size} {\n  width: var(--h-dialog-${size}-width);\n}`,
      );
    }
  });

  it('keeps the text of a message at a readable line length (#1243)', () => {
    const message = styles.find((s) => s.name === 'message')?.css ?? '';
    expect(message).toMatch(/\.hx-message-text \{[^}]*max-inline-size: var\(--h-measure-text\)/);
  });

  describe('minimum target size (#1246)', () => {
    /** The declarations of the rule with exactly this selector. */
    const rule = (name: string, selector: string) => {
      const source = styles.find((s) => s.name === name)?.css ?? '';
      const escaped = selector.replace(/[.[\]]/g, '\\$&');
      return new RegExp(`(?:^|\\})\\s*${escaped} \\{([^}]*)\\}`, 'm').exec(source)?.[1] ?? '';
    };

    it('makes every button at least as high as the token', () => {
      expect(rule('button', '.hx-button')).toContain('min-block-size: var(--h-target-size-min);');
    });

    it('makes an icon-only button at least as wide as the token too', () => {
      expect(rule('button', '.hx-button-icon-only')).toContain(
        'min-inline-size: var(--h-target-size-min);',
      );
    });

    it('lets no size of the button lower the minimum', () => {
      const button = styles.find((s) => s.name === 'button')?.css ?? '';
      expect(button.match(/min-(block|inline)-size:[^;]*;/g)).toHaveLength(2);
      expect(button).not.toMatch(/min-(height|width):/);
    });

    it('keeps the default button above the minimum: padding and type are unchanged', () => {
      expect(rule('button', '.hx-button')).toContain(
        'padding: var(--h-button-padding-y) var(--h-button-padding-x);',
      );
      expect(rule('button', '.hx-button')).toContain('font-size: 1rem;');
      expect(rule('button', '.hx-button')).not.toMatch(/(?<!-)(height|block-size):/);
    });

    it('makes every list row at least as high as the token', () => {
      expect(rule('list', '.hx-list-row')).toContain('min-block-size: var(--h-target-size-min);');
    });
  });

  it('lets the select panel fill the overlay pane, which is a flex row', () => {
    const select = styles.find((s) => s.name === 'select')?.css ?? '';
    expect(select).toMatch(/\.hx-select-panel \{[^}]*flex: 1 1 auto/);
  });

  it('sizes an SVG of a select button option with the font, without specificity', () => {
    const selectButton = styles.find((s) => s.name === 'select-button')?.css ?? '';
    expect(selectButton).toMatch(
      /:where\(\.hx-select-button-content svg\) \{[^}]*width: 1em;\s*height: 1em;/,
    );
  });

  // every class a directive can put on its host must be styled by the stylesheet of its component
  it.each([
    ['accordion', 'accordion/accordion.ts'],
    ['button', 'button/button.ts'],
    ['input', 'input/input.ts'],
    ['card', 'card/card.ts'],
    ['carousel', 'carousel/carousel.ts'],
    ['galleria', 'galleria/galleria.ts'],
    ['image', 'image/image.ts'],
    // the chart is the secondary entry point @gravionlabs/helix-ui/chart, outside src/lib
    ['chart', '../../chart/chart.ts'],
    ['checkbox', 'checkbox/checkbox.ts'],
    ['button-group', 'button-group/button-group.ts'],
    ['chip', 'chip/chip.ts'],
    ['chips-input', 'chips-input/chips-input.ts'],
    ['progress', 'progress/progress.ts'],
    ['popover', 'popover/popover.ts'],
    ['radio', 'radio/radio.ts'],
    ['avatar', 'avatar/avatar.ts'],
    ['badge', 'badge/badge.ts'],
    ['breadcrumb', 'breadcrumb/breadcrumb.ts'],
    ['paginator', 'paginator/paginator.ts'],
    ['confirm', 'confirm/confirm.ts'],
    ['dialog', 'dialog/dialog.ts'],
    ['divider', 'divider/divider.ts'],
    ['float-label', 'float-label/float-label.ts'],
    ['drawer', 'drawer/drawer.ts'],
    ['fieldset', 'fieldset/fieldset.ts'],
    ['icon-field', 'icon-field/icon-field.ts'],
    ['list', 'list/list.ts'],
    ['listbox', 'listbox/listbox.ts'],
    ['quick-pick', 'quick-pick/quick-pick.ts'],
    ['menu', 'menu/menu.ts'],
    ['menu', 'menu/menu-panel.ts'],
    ['menubar', 'menubar/menubar.ts'],
    ['message', 'message/message.ts'],
    ['multi-select', 'multi-select/multi-select.ts'],
    ['auto-complete', 'auto-complete/auto-complete.ts'],
    ['date-picker', 'date-picker/date-picker.ts'],
    ['time-picker', 'time-picker/time-picker.ts'],
    ['date-time-picker', 'date-time-picker/date-time-picker.ts'],
    ['date-time-range-picker', 'date-time-range-picker/date-time-range-picker.ts'],
    ['date-range-quick-select', 'date-range-quick-select/date-range-quick-select.ts'],
    ['file-upload', 'file-upload/file-upload.ts'],
    ['input-group', 'input-group/input-group.ts'],
    ['input-number', 'input-number/input-number.ts'],
    ['panel', 'panel/panel.ts'],
    ['password', 'password/password.ts'],
    ['select', 'select/select.ts'],
    ['rating', 'rating/rating.ts'],
    ['shortcut-recorder', 'shortcut-recorder/shortcut-recorder.ts'],
    ['select-button', 'select-button/select-button.ts'],
    ['skeleton', 'skeleton/skeleton.ts'],
    ['slider', 'slider/slider.ts'],
    ['toggle-button', 'toggle-button/toggle-button.ts'],
    ['toolbar', 'toolbar/toolbar.ts'],
    ['split-button', 'split-button/split-button.ts'],
    ['stepper', 'stepper/stepper.ts'],
    ['tag', 'tag/tag.ts'],
    ['table', 'table/table.ts'],
    ['tab-bar', 'tab-bar/tab-bar.ts'],
    ['tabs', 'tabs/tabs.ts'],
    ['timeline', 'timeline/timeline.ts'],
    ['tree', 'tree/tree.ts'],
    ['toast', 'toast/toast.ts'],
    ['kbd', 'kbd/kbd.ts'],
    ['tooltip', 'tooltip/tooltip.ts'],
    ['switch', 'switch/switch.ts'],
  ])('styles every class the %s directive sets', (name, file) => {
    const directive = readFileSync(resolve(ROOT, 'projects/ui/src/lib', file), 'utf8');
    const classes = new Set([
      ...[...directive.matchAll(/'\[class\.(hx-[\w-]+)\]'/g)].map((m) => m[1]),
      ...[...directive.matchAll(/\bclass: '(hx-[\w-]+)'/g)].map((m) => m[1]),
    ]);
    // `hx-filled` is the shared "holds a value" state; `float-label.scss` styles it
    classes.delete('hx-filled');
    expect(classes.size).toBeGreaterThan(0);
    const sheet = styles.find((s) => s.name === name)?.css ?? '';
    for (const c of classes) {
      expect({ c, styled: new RegExp(`\\.${c}(?![\\w-])`).test(sheet) }).toEqual({
        c,
        styled: true,
      });
    }
  });
});

describe('list rows', () => {
  it('colours the meta slot without specificity, so a badge in it keeps its own colours', () => {
    const css = (componentStyles().find((s) => s.name === 'list')?.css ?? '').replace(
      /\/\*[\s\S]*?\*\//g,
      '',
    );
    const selectors = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, selector, body]) => selector.includes('-meta') && /(?<![\w-])color:/.test(body))
      .map(([, selector]) => selector.trim());
    expect(selectors).toHaveLength(2);
    // every compound selector of both rules sits inside `:where()`
    for (const selector of selectors) {
      expect(selector).toMatch(/^:where\([\s\S]*\)(\s*>\s*:where\([^)]*\))?$/);
    }
  });

  describe('marker of the current row (#1667)', () => {
    const css = () =>
      (componentStyles().find((s) => s.name === 'list')?.css ?? '').replace(
        /\/\*[\s\S]*?\*\//g,
        '',
      );
    /** The declarations of the rules with exactly this selector. */
    const rules = (selector: string) =>
      [...css().matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter(([, found]) => found.trim() === selector)
        .flatMap(([, , body]) => body.split(';'))
        .map((declaration) => declaration.trim())
        .filter(Boolean);

    it('draws a straight bar of its own at the start edge', () => {
      expect(rules('.hx-list-row-current::before')).toEqual([
        'content: ""',
        'position: absolute',
        'inset-block: 0',
        'inset-inline-start: 0',
        'width: var(--h-list-row-current-indicator-width)',
        'border-radius: 2px',
        'background: var(--h-list-row-current-indicator-color)',
      ]);
    });

    it('places the bar in the row, without overriding a row the app positions itself', () => {
      expect(rules(':where(.hx-list-row-current)')).toEqual(['position: relative']);
    });

    it('draws no inset shadow, which would bend around the corners of the row', () => {
      expect(rules('.hx-list-row-current')).toEqual([
        'background: var(--h-list-row-current-background)',
        'color: var(--h-list-row-current-color)',
        'font-weight: var(--h-list-row-current-font-weight)',
      ]);
      expect(css()).not.toContain('box-shadow');
    });

    it('mirrors by logical properties, with no rule of its own for right-to-left', () => {
      expect(css()).not.toContain(':dir(rtl)');
    });
  });
});

describe('helix-ui tokens', () => {
  it('defines every token the styles read, light and dark', async () => {
    const styles = componentStyles();
    const tokens = buildTokens(styles);
    expect(undefinedVariables(buildStyles(styles), tokens)).toEqual([]);
    expect(tokens).toContain(':root,:host{--h-');
    expect(tokens).toContain('.app-dark');
    expect(tokens).toMatch(/--h-button-primary-background:/);
    for (const step of ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl']) {
      expect(tokens).toContain(`--h-font-size-${step}:`);
    }
    for (let step = 1; step <= 8; step++) {
      expect(tokens).toContain(`--h-space-${step}:${step / 4}rem;`);
    }
    expect(tokens).toContain(
      '--h-font-family-sans:"Inter Variable", "Inter", ui-sans-serif, system-ui, sans-serif;',
    );
    expect(tokens).toContain(
      '--h-font-family-mono:ui-monospace, "SF Mono", menlo, monaco, consolas, monospace;',
    );
    expect(tokens).toContain('--h-measure-text:80ch;');
    expect(tokens).toContain('--h-target-size-min:24px;');
    expect(tokens).toContain('--h-scrollbar-width:thin;');
    expect(tokens).toContain('--h-scrollbar-thumb-color:var(--h-surface-400);');
    expect(tokens).toContain('--h-scrollbar-track-color:var(--h-surface-50);');
  });
});

describe('font families of the Helix stylesheets (ADR 0018)', () => {
  /** The `font-family` and `font` values of a stylesheet that name a family instead of a variable. */
  const literalFamilies = (source: string) =>
    [
      ...source
        .replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '')
        .matchAll(/(?<![\w-])(font-family|font)\s*:\s*([^;{}]+)/g),
    ]
      .map(([, property, value]) => `${property}: ${value.trim()}`)
      .filter((declaration) => !/: (inherit|var\(--[\w-]+\))$/.test(declaration));

  it('finds a literal stack, also as a fallback of a variable and in the shorthand', () => {
    expect(
      literalFamilies(`a { font-family: monospace; }
        b { font-family: var(--h-font-family-mono, ui-monospace, monospace); }
        c { font: 12px sans-serif; }
        d { font: inherit; font-family: var(--h-font-family-sans); font-size: 1rem; }`),
    ).toEqual([
      'font-family: monospace',
      'font-family: var(--h-font-family-mono, ui-monospace, monospace)',
      'font: 12px sans-serif',
    ]);
  });

  it('leave no literal font stack in projects/*/styles/** or projects/*/src/**/*.scss', () => {
    const files = globSync(['projects/*/styles/**/*.{css,scss}', 'projects/*/**/src/**/*.scss'], {
      cwd: ROOT,
    });
    expect(files).toContain('projects/ui/styles/kbd.scss');
    expect(files).toContain('projects/code/git/src/changed-files/changed-files.scss');
    const found = files.flatMap((file) =>
      literalFamilies(readFileSync(resolve(ROOT, file), 'utf8')).map((d) => `${file}: ${d}`),
    );
    expect(found).toEqual([]);
  });
});

describe('helix-ui icons (styles/_icons.scss)', () => {
  const STYLES = resolve(ROOT, 'projects/ui/styles');
  const compile = (source: string) =>
    sass.compileString(`@use 'icons' as *;\n${source}`, { loadPaths: [STYLES] }).css;
  const iconSource = readFileSync(resolve(STYLES, '_icons.scss'), 'utf8');
  const iconMap = iconSource.slice(iconSource.indexOf('$hx-icons: ('), iconSource.indexOf('\n);'));
  const names = [...iconMap.matchAll(/^ {2}([a-z-]+):(?: |$)/gm)].map((m) => m[1]);

  it('is a partial: it is no component stylesheet and emits no CSS of its own', () => {
    expect(componentStyles().map((s) => s.name)).not.toContain('icons');
    expect(compile('')).toBe('');
  });

  it('knows the icons the components need', () => {
    for (const icon of [
      'chevron-down',
      'chevron-up',
      'chevron-left',
      'chevron-right',
      'check',
      'close',
      'plus',
      'minus',
      'search',
      'calendar',
      'eye',
      'eye-off',
      'upload',
      'spinner',
      'info',
      'success',
      'warn',
      'error',
      'star',
      'star-filled',
      'bars',
    ]) {
      expect(names).toContain(icon);
    }
  });

  it.each(names)('draws %s as a mask in the given colour', (name) => {
    const out = compile(`.i { @include hx-icon(${name}, 2rem, red, 2.5); }`);
    expect(out).toContain('width: 2rem');
    expect(out).toContain('background: red');
    expect(out).toMatch(
      /mask: url\("data:image\/svg\+xml,%3Csvg[^"]+"\) center\/contain no-repeat/,
    );
    expect(out).toMatch(/-webkit-mask: url\(/);
    expect(out).not.toMatch(/[<>#]/); // a data URI must be escaped
  });

  it('fills solid icons and strokes the others with the requested width', () => {
    expect(compile('.i { @include hx-icon(star-filled); }')).toContain("fill='black'");
    expect(compile('.i { @include hx-icon(check, 1em, red, 3.4); }')).toContain(
      "stroke-width='3.4'",
    );
  });

  it('fails on an unknown icon, naming the known ones', () => {
    expect(() => compile('.i { @include hx-icon(nope); }')).toThrow(
      /Unknown helix-ui icon `nope`.*chevron-down/,
    );
  });
});
