import * as api from './public_api';

describe('@gravionlabs/helix-app/frame', () => {
  it('exports exactly these names', () => {
    expect(Object.keys(api).sort()).toEqual([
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
    ]);
  });
});
