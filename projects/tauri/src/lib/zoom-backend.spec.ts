import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { HX_ZOOM_BACKEND, HxZoom } from '@gravionlabs/helix-app';
import { clearMocks, mockIPC, mockWindows } from '@tauri-apps/api/mocks';
import { provideHxTauriZoom, tauriZoomBackend } from './zoom-backend';

const flush = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('Tauri zoom backend', () => {
  afterEach(() => {
    clearMocks();
    Reflect.deleteProperty(window, '__TAURI_INTERNALS__');
    document.documentElement.style.removeProperty('zoom');
  });

  it('sets the webview zoom once, without a CSS zoom', async () => {
    const calls: { cmd: string; args: unknown }[] = [];
    mockWindows('main');
    mockIPC((cmd, args) => {
      calls.push({ cmd, args });
    });
    TestBed.configureTestingModule({ providers: [provideHxTauriZoom()] });
    const zoom = TestBed.inject(HxZoom);
    const zoomCalls = () => calls.filter((c) => c.cmd === 'plugin:webview|set_webview_zoom');
    // `load` does not wait for the zoom it applies, and the first one imports the Tauri module.
    await zoom.load();
    await vi.waitFor(() => expect(zoomCalls()).toHaveLength(1));
    calls.length = 0;
    zoom.set(120);
    await vi.waitFor(() => expect(zoomCalls()).not.toHaveLength(0));
    await flush();
    const set = zoomCalls();
    expect(set).toHaveLength(1);
    expect(set[0].args).toMatchObject({ value: 1.2 });
    expect(TestBed.inject(DOCUMENT).documentElement.style.zoom).toBe('');
  });

  it('is the CSS backend outside Tauri', () => {
    TestBed.configureTestingModule({ providers: [provideHxTauriZoom()] });
    const backend = TestBed.inject(HX_ZOOM_BACKEND);
    void backend.apply(150);
    expect(document.documentElement.style.getPropertyValue('zoom')).toBe('1.5');
  });

  it('rejects with the message of Tauri', async () => {
    mockWindows('main');
    mockIPC(() => {
      throw 'webview.set_webview_zoom not allowed';
    });
    await expect(tauriZoomBackend().apply(120)).rejects.toThrow(
      'webview.set_webview_zoom not allowed',
    );
  });
});
