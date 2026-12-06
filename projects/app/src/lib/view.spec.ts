import type { Type } from '@angular/core';
import {
  HX_BOTTOM_BAR_MAX_ITEMS,
  hxMobileViews,
  hxViewContent,
  hxViewsFor,
  type HelixView,
} from './view';

const base = { label: 'x', icon: 'x', placement: 'sidebar', position: 'top' } as const;
const v = (id: string, extra: Partial<HelixView> = {}): HelixView => ({ ...base, id, ...extra });
const ids = (views: readonly HelixView[]) => views.map((x) => x.id);

class Mobile {}
class Shared {}

describe('hxViewsFor', () => {
  const views = [
    v('all'),
    v('desk', { platforms: ['desktop'] }),
    v('phone', { platforms: ['ios'] }),
  ];

  it('keeps a desktop view on desktop platforms only', () => {
    for (const p of ['macos', 'windows', 'linux', 'desktop'] as const) {
      expect(ids(hxViewsFor(views, p))).toEqual(['all', 'desk']);
    }
    for (const p of ['ios', 'android', 'mobile', 'web'] as const) {
      expect(ids(hxViewsFor(views, p))).not.toContain('desk');
    }
  });

  it('keeps an ios view on ios only', () => {
    expect(ids(hxViewsFor(views, 'ios'))).toEqual(['all', 'phone']);
    expect(ids(hxViewsFor(views, 'android'))).toEqual(['all']);
  });

  it('matches web by its own kind', () => {
    expect(ids(hxViewsFor([v('w', { platforms: ['desktop', 'web'] })], 'web'))).toEqual(['w']);
  });
});

describe('hxMobileViews', () => {
  it('orders the bar, caps it and moves the rest to the drawer', () => {
    const views = [
      v('d1'),
      v('b3', { mobilePlacement: 'bar', barOrder: 3 }),
      v('bn', { mobilePlacement: 'bar' }),
      v('b1', { mobilePlacement: 'bar', barOrder: 1 }),
      v('b2', { mobilePlacement: 'bar', barOrder: 2 }),
      v('b4', { mobilePlacement: 'bar', barOrder: 4 }),
      v('b5', { mobilePlacement: 'bar', barOrder: 5 }),
      v('dr', { mobilePlacement: 'drawer' }),
      v('desk', { mobilePlacement: 'bar', platforms: ['desktop'] }),
    ];
    const { bar, drawer } = hxMobileViews(views, 'ios');
    expect(bar.length).toBe(HX_BOTTOM_BAR_MAX_ITEMS);
    expect(ids(bar)).toEqual(['b1', 'b2', 'b3', 'b4', 'b5']);
    expect(ids(drawer)).toEqual(['d1', 'bn', 'dr']);
  });
});

describe('hxViewContent', () => {
  const view = v('c', { content: Shared, platformContent: { mobile: Mobile } });

  it('prefers the content of the platform kind', () => {
    expect(hxViewContent(view, 'ios')).toBe(Mobile);
    expect(hxViewContent(view, 'macos')).toBe(Shared);
  });

  it('is undefined without content', () => {
    expect(hxViewContent(v('n'), 'ios')).toBeUndefined();
  });

  it('accepts a lazy loader', () => {
    const loader = (): Promise<Type<unknown>> => Promise.resolve(Shared);
    expect(hxViewContent(v('l', { content: loader }), 'web')).toBe(loader);
  });
});

describe('own fields', () => {
  interface AppView extends HelixView {
    readonly kind: string;
  }
  it('keep their type through the functions', () => {
    const views: AppView[] = [{ ...base, id: 'a', kind: 'k', mobilePlacement: 'bar' }];
    const kinds: string[] = [
      ...hxViewsFor(views, 'ios').map((x) => x.kind),
      ...hxMobileViews(views, 'ios').bar.map((x) => x.kind),
      ...hxMobileViews(views, 'ios').drawer.map((x) => x.kind),
    ];
    expect(kinds).toEqual(['k', 'k']);
  });
});
