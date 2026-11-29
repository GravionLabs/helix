import {
  ApplicationInitStatus,
  createEnvironmentInjector,
  EnvironmentInjector,
  PLATFORM_ID,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HX_SURFACES } from './surfaces';
import {
  HX_COLOR_MODES,
  HX_PRIMARY_COLORS,
  HX_SURFACE_NAMES,
  HX_THEME_OPTIONS,
  HxTheme,
  type HxThemeOptions,
  parseDarkSelector,
  provideHxTheme,
} from './theme';

const html = document.documentElement;
/** The CSS the service wrote: its constructed style sheet where the DOM has them (jsdom 31), else its `<style>`. */
const sheet = (): string | null => {
  const adopted = document.adoptedStyleSheets;
  if (adopted?.length) {
    // the CSSOM pretty-prints the rules; the service writes them without spaces
    return adopted
      .map((s) => Array.from(s.cssRules, (r) => r.cssText).join(''))
      .join('')
      .replace(/\s*([{}:;])\s*/g, '$1');
  }
  return document.querySelector('style[data-hx-theme]')?.textContent ?? null;
};

/** A `prefers-color-scheme` query the test can change: jsdom has no matchMedia. */
function mockSystem(dark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const queries: string[] = [];
  const media = {
    matches: dark,
    addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.delete(listener),
  };
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => {
      queries.push(query);
      return media;
    },
  });
  return {
    listeners,
    queries,
    change(matches: boolean) {
      media.matches = matches;
      for (const listener of listeners) listener({ matches } as MediaQueryListEvent);
      TestBed.tick();
    },
  };
}

function setup(options: HxThemeOptions = {}, platform: 'browser' | 'server' = 'browser') {
  TestBed.configureTestingModule({
    providers: [
      { provide: HX_THEME_OPTIONS, useValue: options },
      { provide: PLATFORM_ID, useValue: platform },
    ],
  });
  const theme = TestBed.inject(HxTheme);
  TestBed.tick();
  return theme;
}

describe('HxTheme', () => {
  afterEach(() => {
    html.classList.remove('app-dark');
    html.removeAttribute('data-theme');
    document.querySelectorAll('style[data-hx-theme]').forEach((el) => {
      el.remove();
    });
    localStorage.clear();
    Reflect.deleteProperty(window, 'matchMedia');
    vi.restoreAllMocks();
  });

  it('starts with the look of the preset: light, no colour override', () => {
    const theme = setup();
    expect(theme.dark()).toBe(false);
    expect(theme.primary()).toBeNull();
    expect(theme.surface()).toBeNull();
    expect(theme.density()).toBe('comfortable');
    expect(theme.css()).toBe('');
    expect(html.classList).not.toContain('app-dark');
  });

  describe('dark mode', () => {
    it('is the app-dark class on <html>', () => {
      const theme = setup();
      theme.setDark(true);
      TestBed.tick();
      expect(html.classList).toContain('app-dark');
      theme.toggleDark();
      TestBed.tick();
      expect(theme.dark()).toBe(false);
      expect(html.classList).not.toContain('app-dark');
    });

    it('can be an attribute instead, or another class', () => {
      TestBed.resetTestingModule();
      const theme = setup({ darkSelector: '[data-theme="dark"]' });
      theme.setDark(true);
      TestBed.tick();
      expect(html.getAttribute('data-theme')).toBe('dark');
      theme.setDark(false);
      TestBed.tick();
      expect(html.hasAttribute('data-theme')).toBe(false);
    });

    it('is left to the host app with manageDark: false', () => {
      TestBed.resetTestingModule();
      const theme = setup({ manageDark: false });
      theme.setDark(false);
      TestBed.tick();
      expect(theme.dark()).toBe(false);
      expect(html.classList).not.toContain('app-dark');
      theme.setDark(true);
      TestBed.tick();
      expect(theme.dark()).toBe(true);
      expect(html.classList).not.toContain('app-dark');
      expect(html.hasAttribute('data-theme')).toBe(false);
    });

    it('still scopes the colour overrides to the dark selector with manageDark: false', () => {
      TestBed.resetTestingModule();
      const theme = setup({ manageDark: false });
      theme.setSurface('zinc');
      theme.setDark(true);
      TestBed.tick();
      expect(theme.dark()).toBe(true);
      expect(theme.css()).toContain('app-dark');
      expect(sheet()).toBe(theme.css());
      expect(html.classList).not.toContain('app-dark');
    });

    it('does not write an attribute dark selector with manageDark: false', () => {
      TestBed.resetTestingModule();
      const theme = setup({ manageDark: false, darkSelector: '[data-theme="dark"]' });
      theme.setSurface('zinc');
      theme.setDark(true);
      TestBed.tick();
      expect(theme.dark()).toBe(true);
      expect(html.hasAttribute('data-theme')).toBe(false);
      expect(theme.css()).toContain('[data-theme="dark"]');
    });

    it('still writes the dark class when manageDark is true', () => {
      TestBed.resetTestingModule();
      setup({ manageDark: true, dark: true });
      expect(html.classList).toContain('app-dark');
    });

    it('cross-fades with the View Transitions API when asked to, but not at start-up', () => {
      const start = vi.fn<(update: () => void) => void>((update) => update());
      Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start });
      try {
        const theme = setup({ viewTransition: true, dark: true });
        expect(start).not.toHaveBeenCalled(); // the start-up state
        expect(html.classList).toContain('app-dark');
        theme.setDark(false);
        TestBed.tick();
        expect(start).toHaveBeenCalledTimes(1);
        expect(html.classList).not.toContain('app-dark');
      } finally {
        Reflect.deleteProperty(document, 'startViewTransition');
      }
    });

    it('does not use view transitions unless asked to', () => {
      const start = vi.fn<(update: () => void) => void>((update) => update());
      Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start });
      try {
        const theme = setup();
        theme.setDark(true);
        TestBed.tick();
        expect(start).not.toHaveBeenCalled();
        expect(html.classList).toContain('app-dark');
      } finally {
        Reflect.deleteProperty(document, 'startViewTransition');
      }
    });

    it('follows the system setting when nothing says otherwise, and the option when given', () => {
      mockSystem(true);
      expect(setup().dark()).toBe(true);
      TestBed.resetTestingModule();
      expect(setup({ dark: false }).dark()).toBe(false);
    });
  });

  describe('color mode', () => {
    it('offers light, dark and system', () => {
      expect(HX_COLOR_MODES).toEqual(['light', 'dark', 'system']);
    });

    it('is system by default, light where the browser has no media queries', () => {
      const theme = setup();
      expect(theme.mode()).toBe('system');
      expect(theme.dark()).toBe(false);
    });

    it('system follows the media query, also when it changes later', () => {
      const system = mockSystem(true);
      const theme = setup({ mode: 'light' });
      expect(theme.dark()).toBe(false);
      theme.setMode('system');
      TestBed.tick();
      expect(system.queries).toContain('(prefers-color-scheme: dark)');
      expect(theme.dark()).toBe(true);
      expect(html.classList).toContain('app-dark');
      system.change(false);
      expect(theme.dark()).toBe(false);
      expect(html.classList).not.toContain('app-dark');
      system.change(true);
      expect(theme.dark()).toBe(true);
      expect(html.classList).toContain('app-dark');
      expect(theme.mode()).toBe('system');
    });

    it('a fixed mode ignores the system, and system picks up what changed meanwhile', () => {
      const system = mockSystem(false);
      const theme = setup({ mode: 'dark' });
      system.change(true);
      system.change(false);
      expect(theme.dark()).toBe(true);
      theme.setMode('light');
      system.change(true);
      expect(theme.dark()).toBe(false);
      theme.setMode('system');
      expect(theme.dark()).toBe(true);
    });

    it('setDark sets a fixed mode', () => {
      const system = mockSystem(false);
      const theme = setup();
      theme.setDark(true);
      expect(theme.mode()).toBe('dark');
      theme.setDark(false);
      expect(theme.mode()).toBe('light');
      system.change(true);
      expect(theme.dark()).toBe(false);
    });

    it('toggleDark in system switches to the opposite of what is shown', () => {
      mockSystem(true);
      const theme = setup();
      theme.toggleDark();
      expect(theme.mode()).toBe('light');
      expect(theme.dark()).toBe(false);
    });

    it('starts from the option, and mode wins over dark', () => {
      expect(setup({ mode: 'dark' }).mode()).toBe('dark');
      TestBed.resetTestingModule();
      expect(setup({ dark: true }).mode()).toBe('dark');
      TestBed.resetTestingModule();
      expect(setup({ dark: false }).mode()).toBe('light');
      TestBed.resetTestingModule();
      expect(setup({ mode: 'system', dark: true }).mode()).toBe('system');
    });

    it('refuses an unknown mode', () => {
      expect(() => setup({ mode: 'auto' as never })).toThrow(/unknown color mode "auto"/);
      TestBed.resetTestingModule();
      const theme = setup({ mode: 'dark' });
      expect(() => theme.setMode('auto' as never)).toThrow(/unknown color mode/);
      expect(theme.mode()).toBe('dark');
    });

    it('remembers the mode, and the saved one wins over the option', () => {
      const system = mockSystem(false);
      for (const mode of HX_COLOR_MODES) {
        TestBed.resetTestingModule();
        localStorage.clear();
        setup({ storageKey: 'mode' }).setMode(mode);
        TestBed.tick();
        expect(JSON.parse(localStorage.getItem('mode') ?? '').mode).toBe(mode);
        TestBed.resetTestingModule();
        const other = mode === 'light' ? 'dark' : 'light';
        expect(setup({ storageKey: 'mode', mode: other }).mode()).toBe(mode);
      }
      // the last one is system: it is the mode that is remembered, not what it showed
      system.change(true);
      expect(TestBed.inject(HxTheme).dark()).toBe(true);
    });

    it('setDark(true) is remembered as the mode dark', () => {
      setup({ storageKey: 'set' }).setDark(true);
      TestBed.tick();
      expect(JSON.parse(localStorage.getItem('set') ?? '').mode).toBe('dark');
      TestBed.resetTestingModule();
      expect(setup({ storageKey: 'set' }).mode()).toBe('dark');
    });

    it('loads a state remembered before there was a mode', () => {
      localStorage.setItem('old', '{"dark":true}');
      const theme = setup({ storageKey: 'old', mode: 'light' });
      expect(theme.mode()).toBe('dark');
      expect(theme.dark()).toBe(true);
      expect(JSON.parse(localStorage.getItem('old') ?? '').mode).toBe('dark');
      TestBed.resetTestingModule();
      mockSystem(true);
      localStorage.setItem('old', '{"dark":false}');
      expect(setup({ storageKey: 'old' }).mode()).toBe('light');
    });

    it('keeps what others store under the same key and drops the old dark', () => {
      localStorage.setItem('shared', '{"dark":true,"uiFontSize":16}');
      setup({ storageKey: 'shared' }).setMode('light');
      TestBed.tick();
      const saved = JSON.parse(localStorage.getItem('shared') ?? '');
      expect(saved).toMatchObject({ mode: 'light', uiFontSize: 16 });
      expect(saved).not.toHaveProperty('dark');
    });

    it('writes nothing more after stopRemembering, and keeps what it loaded', () => {
      localStorage.setItem('stop', '{"mode":"dark"}');
      const theme = setup({ storageKey: 'stop' });
      TestBed.tick();
      const before = localStorage.getItem('stop');
      theme.stopRemembering();
      theme.setMode('light');
      theme.setDensity('compact');
      TestBed.tick();
      expect(theme.mode()).toBe('light');
      expect(localStorage.getItem('stop')).toBe(before);
    });

    it('ignores a damaged saved mode', () => {
      localStorage.setItem('odd', '{"mode":"auto"}');
      expect(setup({ storageKey: 'odd', mode: 'dark' }).mode()).toBe('dark');
    });

    it('stops listening to the system when it is destroyed', () => {
      const system = mockSystem(false);
      TestBed.configureTestingModule({});
      const child = createEnvironmentInjector(
        [HxTheme, { provide: HX_THEME_OPTIONS, useValue: {} }],
        TestBed.inject(EnvironmentInjector),
      );
      child.get(HxTheme);
      expect(system.listeners.size).toBe(1);
      child.destroy();
      expect(system.listeners.size).toBe(0);
    });

    it('does not ask the system on the server', () => {
      const system = mockSystem(true);
      const theme = setup({}, 'server');
      expect(theme.dark()).toBe(false);
      expect(system.queries).toEqual([]);
    });
  });

  describe('primary colour', () => {
    it('points the primary scale at another colour scale', () => {
      const theme = setup();
      theme.setPrimary('emerald');
      TestBed.tick();
      for (const step of [50, 500, 950]) {
        expect(theme.css()).toContain(`--h-primary-${step}:var(--h-emerald-${step});`);
      }
      expect(sheet()).toBe(theme.css());
      expect(sheet()).toContain(':root:root{');
      expect(sheet()).not.toContain('--h-primary-color'); // the roles (600 light, 400 dark) stay the tokens'
    });

    it('offers every colour of the configurator, and noir', () => {
      expect(HX_PRIMARY_COLORS).toHaveLength(17);
      expect(HX_PRIMARY_COLORS).toContain('noir');
      const theme = setup();
      for (const color of HX_PRIMARY_COLORS) {
        theme.setPrimary(color);
        expect(theme.css(), color).toContain('--h-primary-500:');
      }
    });

    it('noir uses the surface scale, with its own roles per colour scheme', () => {
      const theme = setup();
      theme.setPrimary('noir');
      const css = theme.css();
      expect(css).toContain('--h-primary-500:var(--h-surface-500);');
      expect(css).toMatch(/:root:root\{[^}]*--h-primary-color:var\(--h-primary-950\);/);
      expect(css).toMatch(/:root:root\.app-dark\{[^}]*--h-primary-color:var\(--h-primary-50\);/);
      expect(css).toContain('--h-highlight-background:var(--h-primary-950);');
    });

    it('goes back to the preset with null, and refuses an unknown colour', () => {
      const theme = setup();
      theme.setPrimary('rose');
      theme.setPrimary(null);
      expect(theme.css()).toBe('');
      expect(() => theme.setPrimary('chartreuse' as never)).toThrow(/unknown primary colour/);
    });
  });

  describe('surface', () => {
    it('writes the whole scale for both colour schemes', () => {
      const theme = setup();
      theme.setSurface('zinc');
      TestBed.tick();
      const css = theme.css();
      for (const step of [0, 50, 500, 950]) {
        const value = (HX_SURFACES.zinc as Record<number, string>)[step];
        expect(css).toContain(`--h-surface-${step}:${value};`);
      }
      expect(css.match(/--h-surface-0:/g)).toHaveLength(2);
      expect(css).toContain(':root:root.app-dark{');
      expect(sheet()).toBe(css);
    });

    it('offers the scales of the configurator', () => {
      expect(HX_SURFACE_NAMES).toEqual([
        'slate',
        'gray',
        'zinc',
        'neutral',
        'stone',
        'soho',
        'viva',
        'ocean',
      ]);
      for (const name of HX_SURFACE_NAMES) expect(Object.keys(HX_SURFACES[name])).toHaveLength(12);
    });

    it('goes back to the preset with null, and refuses an unknown scale', () => {
      const theme = setup();
      theme.setSurface('stone');
      theme.setSurface(null);
      expect(theme.css()).toBe('');
      expect(() => theme.setSurface('mud' as never)).toThrow(/unknown surface/);
    });
  });

  describe('presets', () => {
    const own = {
      primary: 'teal',
      surface: 'stone',
      density: 'compact',
    } as const;

    it('is helix by default: no override at all', () => {
      const theme = setup();
      expect(theme.preset()).toBe('helix');
      expect(theme.presetNames).toEqual(['helix', 'vitepress', 'compact']);
      expect(theme.css()).toBe('');
      expect(theme.density()).toBe('comfortable');
      expect(theme.activePrimary()).toBe('indigo');
    });

    it('vitepress writes its own 11-step primary scale and nothing else', () => {
      const theme = setup({ preset: 'vitepress' });
      const css = theme.css();
      expect(css).toContain('--h-primary-600:#3451b2;');
      expect(css).toContain('--h-primary-400:#a8b1ff;');
      expect(css.match(/--h-primary-\d+:/g)).toHaveLength(11);
      expect(css).not.toContain('font-size');
      expect(css).not.toContain('--h-surface-');
      expect(theme.activePrimary()).toBeNull(); // a scale, not a named colour
      expect(theme.primary()).toBeNull(); // not the user's choice
    });

    it('compact is helix with the compact density', () => {
      const theme = setup({ preset: 'compact' });
      expect(theme.density()).toBe('compact');
      expect(theme.css()).toContain('font-size:13px');
      expect(theme.css()).not.toContain('--h-primary-');
      expect(theme.activePrimary()).toBe('indigo');
    });

    it('there is no poimen preset, and an unknown name is refused', () => {
      expect(() => setup({ preset: 'poimen' })).toThrow(/unknown preset "poimen"/);
      TestBed.resetTestingModule();
      const theme = setup();
      expect(() => theme.setPreset('poimen')).toThrow(/unknown preset/);
      expect(theme.preset()).toBe('helix');
    });

    it('the choices in the options win over the preset', () => {
      const theme = setup({ preset: 'vitepress', ...own });
      expect(theme.activePrimary()).toBe('teal');
      expect(theme.activeSurface()).toBe('stone');
      expect(theme.density()).toBe('compact');
      expect(theme.css()).toContain('--h-primary-500:var(--h-teal-500)');
      expect(theme.css()).not.toContain('#3451b2');
    });

    it('a choice made after selecting a preset wins over it, selecting a preset starts over', () => {
      const theme = setup();
      theme.setPrimary('rose');
      theme.setDensity('compact');
      theme.setPreset('vitepress');
      expect(theme.primary()).toBeNull();
      expect(theme.density()).toBe('comfortable');
      expect(theme.css()).toContain('#3451b2');
      theme.setPrimary('rose');
      expect(theme.css()).toContain('--h-primary-500:var(--h-rose-500)');
      expect(theme.css()).not.toContain('#3451b2');
      theme.setPreset('compact');
      expect(theme.density()).toBe('compact');
      theme.setDensity('comfortable'); // the user's own choice beats the preset's density
      expect(theme.density()).toBe('comfortable');
      expect(theme.css()).not.toContain('font-size');
    });

    it('going back to indigo after vitepress writes the indigo scale again', () => {
      const theme = setup({ preset: 'vitepress' });
      theme.setPrimary('indigo');
      expect(theme.css()).toContain('--h-primary-500:var(--h-indigo-500)');
    });

    it('an app defines its own preset, with options only (no token fork)', () => {
      const theme = setup({
        presets: { forest: { primary: 'emerald', surface: 'stone', density: 'compact' } },
        preset: 'forest',
      });
      expect(theme.presetNames).toEqual(['helix', 'vitepress', 'compact', 'forest']);
      expect(theme.css()).toContain('--h-primary-500:var(--h-emerald-500)');
      expect(theme.css()).toContain('--h-surface-500:#78716c');
      expect(theme.density()).toBe('compact');
    });

    it('an app preset can carry a primary scale of its own, and replace a bundled name', () => {
      const scale = {
        50: '#fff',
        100: '#eee',
        200: '#ddd',
        300: '#ccc',
        400: '#bbb',
        500: '#aaa',
        600: '#999',
        700: '#888',
        800: '#777',
        900: '#666',
        950: '#555',
      };
      const theme = setup({
        presets: { compact: { primary: scale, surface: null, density: 'comfortable' } },
        preset: 'compact',
      });
      expect(theme.css()).toContain('--h-primary-600:#999;');
      expect(theme.density()).toBe('comfortable');
    });

    it('remembers the preset, and the saved one wins over the option', () => {
      const theme = setup({ storageKey: 'pre' });
      theme.setPreset('vitepress');
      TestBed.tick();
      expect(JSON.parse(localStorage.getItem('pre') ?? '').preset).toBe('vitepress');
      TestBed.resetTestingModule();
      const next = setup({ storageKey: 'pre', preset: 'compact' });
      expect(next.preset()).toBe('vitepress');
    });

    it('a saved preset that no longer exists falls back to the option', () => {
      localStorage.setItem('gone', '{"preset":"retired"}');
      expect(setup({ storageKey: 'gone', preset: 'compact' }).preset()).toBe('compact');
    });
  });

  describe('density', () => {
    it('comfortable is the default and writes nothing', () => {
      const theme = setup();
      theme.setDensity('comfortable');
      TestBed.tick();
      expect(theme.density()).toBe('comfortable');
      expect(theme.css()).toBe('');
    });

    it('compact sets the 13 px root and the shell sizes', () => {
      const theme = setup();
      theme.setDensity('compact');
      TestBed.tick();
      const css = sheet() ?? '';
      expect(css).toContain('font-size:13px');
      expect(css).toContain('--helix-layout-gap:1rem;');
      expect(css).not.toContain('--helix-panel-gap');
      expect(css).toContain('--helix-control-height:28px;');
      expect(css).toContain('--helix-status-bar-height:24px;');
      theme.setDensity('comfortable');
      TestBed.tick();
      expect(sheet()).toBe('');
    });

    it('starts from the option and refuses an unknown density', () => {
      const theme = setup({ density: 'compact' });
      expect(theme.density()).toBe('compact');
      expect(() => theme.setDensity('tiny' as never)).toThrow(/unknown density/);
      expect(theme.density()).toBe('compact');
    });

    it('is saved and wins over the option at the next start; a bad saved value is ignored', () => {
      const theme = setup({ storageKey: 'dens' });
      theme.setDensity('compact');
      TestBed.tick();
      expect(JSON.parse(localStorage.getItem('dens') ?? '').density).toBe('compact');
      TestBed.resetTestingModule();
      expect(setup({ storageKey: 'dens', density: 'comfortable' }).density()).toBe('compact');
      TestBed.resetTestingModule();
      localStorage.setItem('dens', '{"density":"huge"}');
      expect(setup({ storageKey: 'dens' }).density()).toBe('comfortable');
    });
  });

  it('keeps both overrides side by side and updates one style sheet, not several', () => {
    const theme = setup();
    theme.setPrimary('teal');
    theme.setSurface('slate');
    TestBed.tick();
    expect(sheet()).toContain('--h-primary-500:var(--h-teal-500)');
    expect(sheet()).toContain('--h-surface-500:#64748b');
    theme.setPrimary('pink');
    TestBed.tick();
    expect(
      document.querySelectorAll('style[data-hx-theme]').length + document.adoptedStyleSheets.length,
    ).toBe(1);
    expect(sheet()).toContain('--h-primary-500:var(--h-pink-500)');
    expect(sheet()).not.toContain('teal');
  });

  describe('persistence', () => {
    it('remembers nothing without a storage key', () => {
      const theme = setup();
      theme.setPrimary('lime');
      TestBed.tick();
      expect(localStorage.length).toBe(0);
    });

    it('saves the choice and reads it at the next start', () => {
      const theme = setup({ storageKey: 'my-theme' });
      theme.setDark(true);
      theme.setPrimary('violet');
      theme.setSurface('ocean');
      TestBed.tick();
      expect(JSON.parse(localStorage.getItem('my-theme') ?? '')).toEqual({
        mode: 'dark',
        preset: 'helix',
        primary: 'violet',
        surface: 'ocean',
        density: null, // not chosen: the preset's
      });

      TestBed.resetTestingModule();
      html.classList.remove('app-dark');
      const next = setup({ storageKey: 'my-theme', dark: false, primary: 'rose' });
      expect(next.dark()).toBe(true); // what was saved wins over the options
      expect(next.primary()).toBe('violet');
      expect(next.surface()).toBe('ocean');
      expect(html.classList).toContain('app-dark');
    });

    it('starts from the defaults when the saved value is damaged or storage fails', () => {
      localStorage.setItem('bad', '{not json');
      expect(setup({ storageKey: 'bad' }).primary()).toBeNull();
      TestBed.resetTestingModule();
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('quota');
      });
      const theme = setup({ storageKey: 'full' });
      expect(() => {
        theme.setPrimary('sky');
        TestBed.tick();
      }).not.toThrow();
    });
  });

  it('does not touch the DOM on the server, but still knows its style text', () => {
    const theme = setup({ dark: true, primary: 'emerald' }, 'server');
    theme.setSurface('gray');
    TestBed.tick();
    expect(html.classList).not.toContain('app-dark');
    expect(sheet()).toBeNull();
    expect(theme.css()).toContain('--h-primary-500:var(--h-emerald-500)');
    expect(theme.css()).toContain('--h-surface-500:#6b7280');
  });

  it('removes its style sheet when it is destroyed (an instance that is not the root one)', () => {
    TestBed.configureTestingModule({});
    const child = createEnvironmentInjector(
      [HxTheme, { provide: HX_THEME_OPTIONS, useValue: {} }],
      TestBed.inject(EnvironmentInjector),
    );
    const theme = child.get(HxTheme);
    theme.setPrimary('cyan');
    TestBed.tick();
    expect(sheet()).toContain('--h-primary-500:var(--h-cyan-500)');
    child.destroy();
    expect(sheet()).toBeNull();
  });

  it('is created at start-up by provideHxTheme, with its options', async () => {
    localStorage.setItem('boot', JSON.stringify({ dark: true }));
    TestBed.configureTestingModule({ providers: [provideHxTheme({ storageKey: 'boot' })] });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    TestBed.tick();
    expect(html.classList).toContain('app-dark');
  });
});

describe('parseDarkSelector', () => {
  it('reads a class and an attribute selector', () => {
    const el = document.createElement('div');
    parseDarkSelector('.night').apply(el, true);
    expect(el.classList).toContain('night');
    parseDarkSelector('[data-mode=dark]').apply(el, true);
    expect(el.getAttribute('data-mode')).toBe('dark');
    parseDarkSelector('[data-dark]').apply(el, true);
    expect(el.getAttribute('data-dark')).toBe('');
  });

  it('refuses anything else', () => {
    expect(() => parseDarkSelector('@media (prefers-color-scheme: dark)')).toThrow(
      /class .* or an attribute/,
    );
    expect(() => parseDarkSelector('body .dark')).toThrow(/class .* or an attribute/);
  });
});
