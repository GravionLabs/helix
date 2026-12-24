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

  it('is what the obsolete /frame exports, symbol by symbol', () => {
    expect(Object.keys(frame).sort()).toEqual(Object.keys(api).sort());
    const old: Record<string, unknown> = { ...frame };
    for (const [name, symbol] of Object.entries(api)) {
      expect(old[name], name).toBe(symbol);
    }
  });
});
