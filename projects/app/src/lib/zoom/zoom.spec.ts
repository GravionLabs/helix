import { ApplicationInitStatus, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { hxMemoryStorageBackend } from '../storage/memory-storage-backend';
import type { HxStorageBackend } from '../storage/storage-model';
import { HX_ZOOM_BACKEND, hxCssZoomBackend, type HxZoomBackend } from './zoom-backend';
import { HxZoom, type HxZoomOptions, provideHxZoom } from './zoom';

const handleError = vi.fn<ErrorHandler['handleError']>();

async function create(
  storage: HxStorageBackend,
  backend: HxZoomBackend = { apply: vi.fn<(percent: number) => void>() },
  options: HxZoomOptions = {},
): Promise<HxZoom> {
  handleError.mockClear();
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: ErrorHandler, useValue: { handleError } },
      { provide: HX_ZOOM_BACKEND, useValue: backend },
      provideHxZoom({ storage, ...options }),
    ],
  });
  const zoom = TestBed.inject(HxZoom);
  await TestBed.inject(ApplicationInitStatus).donePromise;
  return zoom;
}

describe('HxZoom', () => {
  it('zooms in by a step and applies it', async () => {
    const backend = { apply: vi.fn<(percent: number) => void>() };
    const zoom = await create(hxMemoryStorageBackend(), backend);
    zoom.zoomIn();
    expect(zoom.value()).toBe(110);
    expect(backend.apply).toHaveBeenLastCalledWith(110);
  });

  it('stops at max and min', async () => {
    const backend = { apply: vi.fn<(percent: number) => void>() };
    const zoom = await create(hxMemoryStorageBackend(), backend);
    zoom.set(200);
    backend.apply.mockClear();
    zoom.zoomIn();
    expect(zoom.value()).toBe(200);
    expect(zoom.canZoomIn()).toBe(false);
    expect(zoom.canZoomOut()).toBe(true);
    expect(backend.apply).not.toHaveBeenCalled();
    zoom.set(50);
    expect(zoom.canZoomOut()).toBe(false);
  });

  it('resets', async () => {
    const zoom = await create(hxMemoryStorageBackend(), undefined, { reset: 120 });
    zoom.set(60);
    zoom.reset();
    expect(zoom.value()).toBe(120);
  });

  it('rounds and clamps', async () => {
    const zoom = await create(hxMemoryStorageBackend());
    zoom.set(137.4);
    expect(zoom.value()).toBe(137);
    zoom.set(1000);
    expect(zoom.value()).toBe(zoom.max);
  });

  it('remembers the value for a new injector, applied before the first render', async () => {
    const storage = hxMemoryStorageBackend();
    const zoom = await create(storage);
    zoom.set(130);
    await zoom.flush();
    const backend = { apply: vi.fn<(percent: number) => void>() };
    const next = await create(storage, backend);
    expect(next.value()).toBe(130);
    expect(backend.apply).toHaveBeenCalledWith(130);
  });

  it('uses the reset value for a stored non-number and clamps a stored 900', async () => {
    expect((await create(hxMemoryStorageBackend({ zoom: { value: 'big' } }))).value()).toBe(100);
    expect((await create(hxMemoryStorageBackend({ zoom: { value: 900 } }))).value()).toBe(200);
  });

  it('registers no keydown listener', async () => {
    const add = vi.spyOn(document, 'addEventListener');
    await create(hxMemoryStorageBackend());
    expect(add.mock.calls.filter(([type]) => type === 'keydown')).toEqual([]);
    add.mockRestore();
  });

  it('keeps the value and reports once when the backend throws or rejects', async () => {
    const throwing = await create(hxMemoryStorageBackend(), {
      apply: () => {
        throw new Error('no');
      },
    });
    throwing.zoomIn();
    throwing.zoomIn();
    expect(throwing.value()).toBe(120);
    expect(handleError).toHaveBeenCalledTimes(1);

    const rejecting = await create(hxMemoryStorageBackend(), {
      apply: () => Promise.reject(new Error('no')),
    });
    rejecting.zoomIn();
    rejecting.zoomIn();
    await Promise.resolve();
    expect(rejecting.value()).toBe(120);
    expect(handleError).toHaveBeenCalledTimes(1);
  });

  it('keeps a value set before the stored one was read', async () => {
    const storage = hxMemoryStorageBackend({ zoom: { value: 150 } });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: HX_ZOOM_BACKEND, useValue: { apply: vi.fn<(percent: number) => void>() } },
        provideHxZoom({ storage }),
      ],
    });
    const zoom = TestBed.inject(HxZoom);
    zoom.set(80);
    await zoom.load();
    expect(zoom.value()).toBe(80);
    await zoom.flush();
    expect((await storage.read('zoom')).state === 'ok' && (await storage.read('zoom'))).toEqual({
      state: 'ok',
      value: { value: 80 },
    });
  });
});

describe('hxCssZoomBackend', () => {
  it('sets the zoom of the root element and removes it at 100', () => {
    const root = document.createElement('html');
    const backend = hxCssZoomBackend(root);
    void backend.apply(110);
    expect(root.style.getPropertyValue('zoom')).toBe('1.1');
    void backend.apply(100);
    expect(root.style.getPropertyValue('zoom')).toBe('');
  });

  it('does nothing without an element', () => {
    expect(() => hxCssZoomBackend(null).apply(110)).not.toThrow();
  });
});
