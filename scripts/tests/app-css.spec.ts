import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The inset layout of HxAppShell (#1103): the stylesheet is plain CSS, so the rules are checked as text.
const strip = (file: string) =>
  readFileSync(resolve(__dirname, '../../projects/app/styles', file), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
const css = strip('workbench.css');
const mainCss = strip('styles.css');

/** The declarations of every rule whose selector list contains `selector`, joined. */
function declarations(selector: string, sheet = css): string {
  const found: string[] = [];
  for (const match of sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = match[1].split(',').map((s) => s.trim());
    if (selectors.includes(selector)) found.push(match[2]);
  }
  return found.join(';');
}

const PANELS = [
  '.hx-app-shell-body > .hx-activity-bar',
  '.hx-app-shell-sidebar',
  '.hx-app-shell-content',
  '.hx-app-shell-body > [slot="panel"]',
];

describe('obsolete name frame.css (#1733)', () => {
  const root = resolve(__dirname, '../..');
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

  it('is written with the rules of workbench.css, marked as obsolete', () => {
    const dist = mkdtempSync(join(tmpdir(), 'helix-frame-css-'));
    try {
      copyFileSync(join(root, 'projects/app/styles/workbench.css'), join(dist, 'workbench.css'));
      execFileSync(process.execPath, [join(root, 'scripts/write-frame-css.mjs'), dist]);
      const old = readFileSync(join(dist, 'frame.css'), 'utf8');
      const [note, ...rest] = old.split('\n');
      expect(note).toContain('@deprecated');
      expect(rest.join('\n')).toBe(readFileSync(join(dist, 'workbench.css'), 'utf8'));
    } finally {
      rmSync(dist, { recursive: true, force: true });
    }
  });

  it('is built and exported beside workbench.css', () => {
    const build: string = pkg.scripts['build:lib'];
    expect(build).toContain('write-frame-css.mjs dist/app');
    expect(build).toContain('add-css-export.mjs dist/app workbench.css frame.css');
    expect(build.indexOf('write-frame-css')).toBeLessThan(
      build.indexOf('add-css-export.mjs dist/app'),
    );
    expect(pkg.scripts['build:lib:css:app']).toContain('write-frame-css.mjs dist/app');
  });
});

describe('desktop stylesheet: UI font (#1247)', () => {
  it('gives the body the font family token in the base layer', () => {
    expect(css).toMatch(
      /@layer base \{\s*body \{\s*font-family: var\(--h-font-family-sans\);\s*\}\s*\}/,
    );
  });

  it('lets the font of the settings win, with an unlayered rule only while it is set', () => {
    expect(mainCss).toMatch(
      /html\[style\*="--hx-font-family"\] body \{\s*font-family: var\(--hx-font-family\);/,
    );
  });
});

describe('stylesheet split (ADR 0036)', () => {
  it('keeps every selector of the frame out of styles.css', () => {
    const selectors = [...mainCss.matchAll(/([^{}]+)\{/g)].flatMap((m) =>
      m[1].split(',').map((s) => s.trim()),
    );
    const frame =
      /^(?:\[[^\]]*\]\s*|button)?\.?(hx-app-shell|hx-app-toolbar|hx-activity-bar|hx-mobile-shell|hx-bottom-bar|hx-desktop-frame)/;
    expect(selectors.filter((s) => frame.test(s))).toEqual([]);
    expect(mainCss).not.toMatch(
      /\.hx-(app-shell|app-toolbar|activity-bar|mobile-shell|bottom-bar|desktop-frame)/,
    );
  });

  it('keeps the layer order in both files', () => {
    expect(mainCss).toContain('@layer theme, base, components, utilities;');
    expect(css).toContain('@layer theme, base, components, utilities;');
  });

  it('keeps the page-wide base rules out of styles.css', () => {
    expect(mainCss).not.toMatch(/scrollbar|@layer base/);
  });
});

describe('settings stylesheet: line length (#1243)', () => {
  const section = readFileSync(
    resolve(__dirname, '../../projects/app/src/lib/settings/settings-section.css'),
    'utf8',
  );

  it('keeps the section description at the measure token', () => {
    const rule = /\.hx-settings-description \{([^}]*)\}/.exec(section)?.[1];
    expect(rule).toContain('max-inline-size: var(--h-measure-text);');
    expect(rule).not.toMatch(/\dch/);
  });
});

describe('desktop stylesheet: touch targets of the mobile shell (#1246)', () => {
  it.each(['.hx-mobile-shell', '.hx-mobile-shell-drawer', '.hx-bottom-bar'])(
    'sets the minimum target size of %s to 44px',
    (selector) => {
      expect(declarations(selector)).toContain('--h-target-size-min: 44px');
    },
  );

  it('keeps the top bar as high as the token plus the safe area', () => {
    expect(declarations('.hx-mobile-shell-bar')).toContain(
      'min-height: calc(var(--h-target-size-min) + env(safe-area-inset-top, 0px))',
    );
  });

  it.each([
    '.hx-mobile-shell-menu',
    '.hx-mobile-shell-drawer-body button',
    '.hx-mobile-shell-drawer-body a',
    '.hx-mobile-shell-drawer-item',
    '.hx-bottom-bar-item',
  ])('sizes %s with the token', (selector) => {
    const rules = declarations(selector);
    expect(rules).toContain('min-width: var(--h-target-size-min)');
    expect(rules).toContain('min-height: var(--h-target-size-min)');
  });

  it('writes 44px only where it sets the token', () => {
    expect(css.match(/[\w-]+:[^;{}]*\b44px/g)).toEqual(['--h-target-size-min: 44px']);
  });
});

describe('desktop stylesheet: scrollbars (#1260)', () => {
  /** The `@supports` block of the standard properties, and its content. */
  const [block = '', standard] =
    /@supports \(scrollbar-color: auto\) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/.exec(css) ?? [];

  it('sets the standard color on the root and the width on every element', () => {
    expect(standard).toMatch(
      /:root \{\s*scrollbar-color: var\(--h-scrollbar-thumb-color\) var\(--h-scrollbar-track-color\);/,
    );
    expect(standard).toMatch(
      /:root,\s*:where\(\*\) \{\s*scrollbar-width: var\(--h-scrollbar-width\);/,
    );
  });

  it('sets the standard properties nowhere else, so WebKit keeps its own rules', () => {
    expect(css.replace(block, '')).not.toMatch(/scrollbar-(width|color)\s*:/);
  });

  it('gives the webkit scrollbar a token length in both directions', () => {
    const rules = declarations('::-webkit-scrollbar');
    expect(rules).toContain('width: var(--h-space-2)');
    expect(rules).toContain('height: var(--h-space-2)');
    expect(rules).not.toMatch(/\d(px|rem|em)\b/);
  });

  it('colors the webkit thumb and track with the tokens', () => {
    expect(declarations('::-webkit-scrollbar-thumb')).toContain(
      'background: var(--h-scrollbar-thumb-color)',
    );
    expect(declarations('::-webkit-scrollbar-track')).toContain(
      'background: var(--h-scrollbar-track-color)',
    );
  });

  it('states the layer order, so the component classes of helix-ui win', () => {
    expect(css).toContain('@layer theme, base, components, utilities;');
  });
});

describe('desktop stylesheet: inset layout of HxAppShell', () => {
  it('takes gap and radius from the helix-shell tokens, with fallbacks', () => {
    const shell = declarations('.hx-app-shell');
    expect(shell).toContain('--hx-panel-gap: var(--helix-panel-gap, 4px)');
    expect(shell).toContain('--hx-panel-radius: var(--helix-panel-radius, 6px)');
  });

  it.each(PANELS)('frames %s as an inset panel', (panel) => {
    const rules = declarations(panel);
    expect(rules).toContain('border: 1px solid var(--h-content-border-color)');
    expect(rules).toContain('border-radius: var(--hx-panel-radius)');
    expect(rules).toContain('background: var(--h-content-background');
  });

  it('keeps the gap to the window edge and between the panels', () => {
    expect(declarations('.hx-app-shell-body')).toContain('padding: var(--hx-panel-gap)');
    expect(declarations('.hx-app-shell-body > .hx-activity-bar')).toContain(
      'margin-inline-end: var(--hx-panel-gap)',
    );
    expect(declarations('.hx-app-shell-body > [slot="panel"]')).toContain(
      'margin-inline-start: var(--hx-panel-gap)',
    );
  });

  it('lets the resizer fill the gap between the sidebar and the content', () => {
    const resizer = declarations('.hx-app-shell-resizer');
    expect(resizer).toContain('--hx-splitter-size: var(--hx-panel-gap)');
    expect(resizer).not.toContain('margin');
  });

  it('lets the main column shrink, so a wide child does not widen the window (#1244)', () => {
    expect(declarations('.hx-app-shell-main')).toContain('min-inline-size: 0');
  });

  it('lays the status bar flat on the frame inside the shell', () => {
    expect(declarations('.hx-app-shell > .hx-status-bar')).toContain('border-block-start: 0');
  });

  it('uses only --h-* and the shell panel tokens, no colours of its own', () => {
    for (const panel of PANELS) {
      expect(declarations(panel)).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i);
    }
  });
});

describe('desktop stylesheet: active item of the activity bar (#1288)', () => {
  it('gives every item the same area, 36px wide and 40px high', () => {
    const item = declarations('.hx-activity-bar-item');
    expect(item).toContain('width: var(--hx-activity-bar-item-width)');
    expect(item).toContain('height: var(--hx-activity-bar-item-height)');
    const bar = declarations('.hx-activity-bar');
    expect(bar).toContain('--hx-activity-bar-item-width: 36px');
    expect(bar).toContain('--hx-activity-bar-item-height: 40px');
  });

  it('tints the active item, also while hovered, and keeps the text colour', () => {
    for (const selector of ['.hx-activity-bar-active', '.hx-activity-bar-active:hover']) {
      const rules = declarations(selector);
      expect(rules).toContain('color: var(--h-text-color)');
      expect(rules).toContain(
        'background: color-mix(in srgb, var(--h-primary-color) 12%, transparent)',
      );
    }
  });

  it('marks it with a straight pill, as high as the area, 2px beside it', () => {
    const pill = declarations('.hx-activity-bar-active::before');
    expect(pill).toContain('inset-block: 0');
    expect(pill).toContain('inset-inline-start: var(--hx-activity-bar-marker-offset)');
    expect(declarations('.hx-activity-bar')).toContain('--hx-activity-bar-marker-offset: -5px');
    expect(pill).toContain('width: 3px');
    expect(pill).toContain('border-radius: 2px');
    expect(pill).toContain('background: var(--h-primary-color)');
  });

  it('draws no inset shadow, which would bend around the corners of the item', () => {
    expect(declarations('.hx-activity-bar-active')).not.toContain('box-shadow');
  });
});

describe('status bar in styles.css (#1736)', () => {
  const rules = (selector: string) =>
    declarations(selector, mainCss)
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean);

  // The rules as workbench.css had them, so an app that loads both files sees the same bar.
  it.each([
    [
      '.hx-status-bar',
      'display: flex|align-items: center|justify-content: space-between|box-sizing: border-box|height: 22px|padding: 0 4px|background: var(--h-surface-frame)|border-block-start: 1px solid var(--h-content-border-color)|color: var(--h-text-muted-color)|font-size: 12px|line-height: 1',
    ],
    ['.hx-status-group', 'display: flex|align-items: center|gap: 2px|min-width: 0'],
    ['.hx-status-item', 'position: relative|display: inline-flex|align-items: center'],
    [
      '.hx-status-control',
      'display: inline-flex|align-items: center|height: 18px|padding: 0 6px|border: 0|border-radius: 3px|background: transparent|color: inherit|font: inherit|white-space: nowrap',
    ],
    [
      'button.hx-status-control:hover:not(:disabled)',
      'color: var(--h-text-color)|background: var(--h-content-hover-background)',
    ],
    ['button.hx-status-control:disabled', 'opacity: 0.5|cursor: default'],
    ['.hx-status-accent', 'color: var(--h-primary-color)'],
    [
      '.hx-status-channel',
      'padding: 1px 4px|border-radius: 3px|background: var(--h-primary-color)|color: var(--h-primary-contrast-color)|font-size: 10px',
    ],
  ])('keeps the rule of %s', (selector, expected) => {
    expect(rules(selector)).toEqual(expected.split('|'));
  });

  it('holds one line and ends a long text item in an ellipsis, the note first', () => {
    // Matched as text: `declarations` splits a selector list at every comma, also inside `:not()`.
    expect(mainCss.replace(/\s+/g, ' ')).toMatch(
      /span\.hx-status-control:not\(:has\(> :not\(a, strong, em, b, code\)\)\) \{ display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis;/,
    );
    expect(rules('.hx-status-start > .hx-status-item:last-child')).toEqual(['flex-shrink: 1000']);
    expect(rules('.hx-status-version')).toContain('flex: none');
  });

  it('clips no box that holds the popover', () => {
    for (const selector of ['.hx-status-bar', '.hx-status-group', '.hx-status-item']) {
      expect(rules(selector).join()).not.toContain('overflow');
    }
  });

  it('keeps the popover above the bar', () => {
    expect(rules('.hx-status-popover')).toContain('inset-block-end: 100%');
    expect(rules('.hx-status-popover')).toContain('color: var(--h-text-color)');
  });

  it('leaves in workbench.css only the rule of the bar inside the shell', () => {
    const status = [...css.matchAll(/([^{}]+)\{/g)]
      .map((m) => m[1].trim())
      .filter((s) => s.includes('hx-status'));
    expect(status).toEqual(['.hx-app-shell > .hx-status-bar']);
  });

  it('fills the bar in the classes the component sets', () => {
    expect(rules('.hx-status-bar-tinted')).toContain('background: var(--hx-status-bar-fill)');
    expect(rules('.hx-status-bar-tinted')).toContain('color: white');
  });

  it('gives a link the color of the bar, and a filled bar a focus ring that shows on it', () => {
    expect(rules('.hx-status-bar a:not(.hx-status-popover *)')).toEqual(['color: inherit']);
    expect(
      rules(
        '.hx-status-bar-tinted button.hx-status-control:focus-visible:not(.hx-status-popover *)',
      ),
    ).toEqual(['outline-color: white']);
  });
});
