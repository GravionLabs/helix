import { effect, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { HxSettingItem, HxSettingsGroupWithPages, HxSettingsPage } from './settings-model';
import {
  HX_SETTINGS_GROUP_APPEARANCE,
  HX_SETTINGS_GROUP_GENERAL,
  HxSettingsRegistry,
  hxFilterSettings,
} from './settings-registry';

function item(id: string, label: string, extra: Partial<HxSettingItem> = {}): HxSettingItem {
  return {
    id,
    label,
    kind: 'action',
    buttonLabel: 'Run',
    run: () => {},
    ...extra,
  } as HxSettingItem;
}

function page(id: string, group: string, extra: Partial<HxSettingsPage> = {}): HxSettingsPage {
  return { id, group, title: id, sections: () => [], ...extra };
}

/** `group/page/section/item` for every item, `group/page` for a page without sections. */
function paths(groups: readonly HxSettingsGroupWithPages[]): string[] {
  return groups.flatMap((g) =>
    g.pages.flatMap((p) => {
      const sections = p.sections();
      if (!sections.length) return [`${g.id}/${p.id}`];
      return sections.flatMap((s) => s.items.map((i) => `${g.id}/${p.id}/${s.id}/${i.id}`));
    }),
  );
}

describe('HxSettingsRegistry', () => {
  let registry: HxSettingsRegistry;
  const groupIds = () => registry.groups().map((g) => g.id);
  const pageIds = () => registry.groups().flatMap((g) => g.pages.map((p) => p.id));

  beforeEach(() => {
    registry = TestBed.inject(HxSettingsRegistry);
  });

  it('starts with the shared groups, without pages', () => {
    expect(registry.groups()).toEqual([
      { id: 'appearance-behavior', title: 'Appearance & Behavior', order: 0, pages: [] },
      { id: 'general', title: 'General', order: 1000, pages: [] },
    ]);
  });

  it('sorts groups by order, then title, whatever the registration order', () => {
    registry.registerGroup({ id: 'zeta', title: 'Zeta', order: 50 });
    registry.registerGroup({ id: 'unordered', title: 'Unordered' });
    registry.registerGroup({ id: 'beta', title: 'Beta', order: 50 });
    registry.registerGroup({ id: 'late', title: 'Late', order: 200 });

    expect(groupIds()).toEqual([
      'appearance-behavior',
      'beta',
      'zeta',
      'unordered',
      'late',
      'general',
    ]);
  });

  it('sorts the pages of a group by order, then title', () => {
    registry.registerPage(page('c', HX_SETTINGS_GROUP_GENERAL));
    registry.registerPage(page('b', HX_SETTINGS_GROUP_GENERAL, { order: 10 }));
    registry.registerPage(page('a', HX_SETTINGS_GROUP_GENERAL));
    registry.registerPage(page('d', HX_SETTINGS_GROUP_APPEARANCE));

    expect(pageIds()).toEqual(['d', 'b', 'a', 'c']);
  });

  it('replaces a group with the same id and keeps its pages', () => {
    registry.registerPage(page('network', HX_SETTINGS_GROUP_GENERAL));
    registry.registerGroup({ id: HX_SETTINGS_GROUP_GENERAL, title: 'Common', order: 1000 });

    expect(registry.groups().map((g) => g.title)).toEqual(['Appearance & Behavior', 'Common']);
    expect(pageIds()).toEqual(['network']);
  });

  it('replaces a page with the same id, also in another group', () => {
    registry.registerPage(page('theme', HX_SETTINGS_GROUP_GENERAL, { title: 'Old' }));
    registry.registerPage(page('theme', HX_SETTINGS_GROUP_APPEARANCE, { title: 'New' }));

    expect(pageIds()).toEqual(['theme']);
    expect(registry.groups()[0].pages[0].title).toBe('New');
  });

  it('unregisters a page and a group', () => {
    const removeGroup = registry.registerGroup({ id: 'tools', title: 'Tools' });
    const removePage = registry.registerPage(page('git', 'tools'));

    removePage();
    expect(pageIds()).toEqual([]);

    removeGroup();
    expect(groupIds()).toEqual(['appearance-behavior', 'general']);
  });

  it('keeps the replacement when the replaced registration is removed', () => {
    const removeOldGroup = registry.registerGroup({ id: 'tools', title: 'Old' });
    registry.registerGroup({ id: 'tools', title: 'New' });
    const removeOldPage = registry.registerPage(page('git', 'tools'));
    registry.registerPage(page('git', 'tools', { title: 'Git 2' }));

    removeOldGroup();
    removeOldPage();

    expect(registry.groups().find((g) => g.id === 'tools')?.title).toBe('New');
    expect(pageIds()).toEqual(['git']);
  });

  it('hides the pages of a removed group until it is registered again', () => {
    const remove = registry.registerGroup({ id: 'tools', title: 'Tools' });
    registry.registerPage(page('git', 'tools'));

    remove();
    expect(pageIds()).toEqual([]);

    registry.registerGroup({ id: 'tools', title: 'Tools' });
    expect(pageIds()).toEqual(['git']);
  });

  it('rejects a page of an unregistered group', () => {
    expect(() => registry.registerPage(page('git', 'tools'))).toThrowError(
      /page "git" names the unregistered group "tools"/,
    );
    expect(pageIds()).toEqual([]);
  });

  it('can register from inside an effect without running it again', () => {
    let runs = 0;
    TestBed.runInInjectionContext(() =>
      effect(() => {
        runs++;
        registry.registerPage(page('git', HX_SETTINGS_GROUP_GENERAL));
      }),
    );

    TestBed.tick();
    registry.registerPage(page('other', HX_SETTINGS_GROUP_GENERAL));
    TestBed.tick();

    expect(runs).toBe(1);
  });

  describe('resolve', () => {
    beforeEach(() => {
      registry.registerPage(page('network', HX_SETTINGS_GROUP_GENERAL));
      registry.registerPage(page('theme', HX_SETTINGS_GROUP_APPEARANCE));
    });

    it('gives the page of the id', () => {
      expect(registry.resolve('network')?.id).toBe('network');
    });

    it('falls back to the first listed page', () => {
      expect(registry.resolve('unknown')?.id).toBe('theme');
      expect(registry.resolve('')?.id).toBe('theme');
    });

    it('follows retired ids, also over several steps', () => {
      registry.retire('proxy', 'connection');
      registry.retire('connection', 'network');

      expect(registry.resolve('proxy')?.id).toBe('network');
      expect(registry.resolve('connection')?.id).toBe('network');
    });

    it('falls back when the replacement is not registered', () => {
      registry.retire('proxy', 'gone');

      expect(registry.resolve('proxy')?.id).toBe('theme');
    });

    it('ends on ids retired in a circle', () => {
      registry.retire('a', 'b');
      registry.retire('b', 'a');

      expect(registry.resolve('a')?.id).toBe('theme');
    });

    it('gives undefined while there is no page', () => {
      TestBed.resetTestingModule();

      expect(TestBed.inject(HxSettingsRegistry).resolve('network')).toBeUndefined();
    });
  });
});

describe('hxFilterSettings', () => {
  const groups: readonly HxSettingsGroupWithPages[] = [
    {
      id: 'look',
      title: 'Appearance',
      pages: [
        page('theme', 'look', {
          title: 'Theme',
          sections: () => [
            {
              id: 'colors',
              title: 'Colors',
              items: [
                item('mode', 'Color mode', { description: 'Light or dark' }),
                item('accent', 'Accent', { keywords: ['highlight'] }),
              ],
            },
            { id: 'type', title: 'Typography', items: [item('size', 'Font size')] },
          ],
        }),
        page('about', 'look', { title: 'About' }),
      ],
    },
    {
      id: 'general',
      title: 'General',
      pages: [
        page('network', 'general', {
          title: 'Network',
          sections: () => [{ id: 'proxy', items: [item('url', 'Proxy URL')] }],
        }),
      ],
    },
  ];
  const search = (query: string) => paths(hxFilterSettings(groups, query));

  it.each(['', '   '])('keeps everything for the empty query "%s"', (query) => {
    expect(search(query)).toEqual([
      'look/theme/colors/mode',
      'look/theme/colors/accent',
      'look/theme/type/size',
      'look/about',
      'general/network/proxy/url',
    ]);
  });

  it.each([
    ['item label', 'font', ['look/theme/type/size']],
    ['description', 'dark', ['look/theme/colors/mode']],
    ['keywords', 'highlight', ['look/theme/colors/accent']],
    ['section title', 'typography', ['look/theme/type/size']],
    ['group title', 'general', ['general/network/proxy/url']],
    ['part of a word, ignoring case', 'PROX', ['general/network/proxy/url']],
  ])('matches the %s', (_field, query, expected) => {
    expect(search(query)).toEqual(expected);
  });

  it('needs every word, across fields and in any order', () => {
    expect(search('  dark   APPEARANCE theme ')).toEqual(['look/theme/colors/mode']);
    expect(search('dark highlight')).toEqual([]);
  });

  it('keeps all items of a page whose title matches', () => {
    expect(search('theme')).toEqual([
      'look/theme/colors/mode',
      'look/theme/colors/accent',
      'look/theme/type/size',
    ]);
  });

  it('keeps a page without items when its title matches', () => {
    expect(search('about')).toEqual(['look/about']);
  });

  it('returns nothing when nothing matches', () => {
    expect(hxFilterSettings(groups, 'zzz')).toEqual([]);
  });

  it('keeps the form of a filtered section and leaves the input unchanged', () => {
    const form = { dirty: signal(false), save: () => {} };
    const sections = [{ id: 'limits', form, items: [item('min', 'Minimum'), item('max', 'Max')] }];
    const input = [
      {
        id: 'general',
        title: 'General',
        pages: [page('limits', 'general', { title: 'Retention', sections: () => sections })],
      },
    ];

    const [filtered] = hxFilterSettings(input, 'minimum')[0].pages[0].sections();

    expect(filtered.form).toBe(form);
    expect(filtered.items.map((i) => i.id)).toEqual(['min']);
    expect(input[0].pages[0].sections()[0].items).toHaveLength(2);
  });
});
