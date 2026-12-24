import * as main from '@gravionlabs/helix-app';
import * as frame from '@gravionlabs/helix-app/frame';
import * as api from './public_api';

const names = [
  'HX_BOTTOM_BAR_MAX_ITEMS',
  'HxActivityBar',
  'HxAppShell',
  'HxAppToolbar',
  'HxBottomBar',
  'HxLayoutStateBinding',
  'HxMobileShell',
  'HxStatusAppVersion',
  'HxStatusBar',
  'HxStatusItem',
  'HxStatusPopover',
  'HxStatusUpdate',
  'HxStatusVersion',
  'HxStatusZoom',
];

describe('@gravionlabs/helix-app/workbench', () => {
  it('exports exactly these names', () => {
    expect(Object.keys(api).sort()).toEqual(names);
  });

  it('exports the status bar of the main entry, symbol by symbol', () => {
    const own: Record<string, unknown> = { ...main };
    const here: Record<string, unknown> = { ...api };
    const bar = names.filter((name) => name.startsWith('HxStatus'));
    expect(bar).toHaveLength(7);
    for (const name of bar) {
      expect(here[name], name).toBeDefined();
      expect(own[name], name).toBe(here[name]);
    }
  });

  it('is what the obsolete /frame exports, symbol by symbol', () => {
    expect(Object.keys(frame).sort()).toEqual(Object.keys(api).sort());
    const old: Record<string, unknown> = { ...frame };
    for (const [name, symbol] of Object.entries(api)) {
      expect(old[name], name).toBe(symbol);
    }
  });
});
