import { ApplicationInitStatus, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { hxMemoryStorageBackend } from '../storage/memory-storage-backend';
import { HX_STORAGE_BACKEND } from '../storage/storage-backend';
import type { HxStorageBackend, HxStorageRead } from '../storage/storage-model';
import { type HxLayoutStateOptions, HxLayoutState, provideHxLayoutState } from './layout-state';

const DEFAULTS = {
  sidebarWidth: 260,
  collapsed: false,
  activeId: null,
  bottomOpen: false,
  bottomHeight: 200,
  panelOpen: false,
  panelWidth: 320,
  panelId: null,
};

const handleError = vi.fn<ErrorHandler['handleError']>();

/** A new injector; it runs the app initializer without waiting for it. */
function create(backend: HxStorageBackend, options: HxLayoutStateOptions = {}): HxLayoutState {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: HX_STORAGE_BACKEND, useValue: backend },
      { provide: ErrorHandler, useValue: { handleError } },
      provideHxLayoutState(options),
    ],
  });
  return TestBed.inject(HxLayoutState);
}

async function createLoaded(
  backend: HxStorageBackend,
  options: HxLayoutStateOptions = {},
): Promise<HxLayoutState> {
  const layout = create(backend, options);
  await TestBed.inject(ApplicationInitStatus).donePromise;
  return layout;
}

function values(layout: HxLayoutState) {
  return {
    sidebarWidth: layout.sidebarWidth(),
    collapsed: layout.collapsed(),
    activeId: layout.activeId(),
    bottomOpen: layout.bottomOpen(),
    bottomHeight: layout.bottomHeight(),
    panelOpen: layout.panelOpen(),
    panelWidth: layout.panelWidth(),
    panelId: layout.panelId(),
  };
}

/** A read that ends when the test says so. */
function deferredRead() {
  let resolve!: (document: HxStorageRead) => void;
  const promise = new Promise<HxStorageRead>((done) => (resolve = done));
  return { promise, resolve };
}

describe('HxLayoutState', () => {
  beforeEach(() => handleError.mockReset());

  it('remembers all values for the next injector', async () => {
    const backend = hxMemoryStorageBackend();
    const layout = await createLoaded(backend);
    layout.setSidebarWidth(300);
    layout.setCollapsed(true);
    layout.setActiveId('search');
    layout.setBottomOpen(true);
    layout.setBottomHeight(240);
    layout.setPanelOpen(true);
    layout.setPanelWidth(400);
    layout.setPanelId('changes');
    await layout.flush();

    const next = await createLoaded(backend);
    expect(values(next)).toEqual({
      sidebarWidth: 300,
      collapsed: true,
      activeId: 'search',
      bottomOpen: true,
      bottomHeight: 240,
      panelOpen: true,
      panelWidth: 400,
      panelId: 'changes',
    });
  });

  describe('loading', () => {
    it('starts with the defaults when nothing is stored and writes nothing', async () => {
      const backend = hxMemoryStorageBackend();
      const write = vi.spyOn(backend, 'write');
      const layout = await createLoaded(backend);
      await layout.flush();
      expect(values(layout)).toEqual(DEFAULTS);
      expect(write).not.toHaveBeenCalled();
    });

    it('takes any subset of the defaults from the options', async () => {
      const layout = await createLoaded(hxMemoryStorageBackend(), {
        defaults: { sidebarWidth: 300, activeId: 'files', panelWidth: undefined },
      });
      expect(values(layout)).toEqual({ ...DEFAULTS, sidebarWidth: 300, activeId: 'files' });
    });

    it('replaces only the stored values that are not valid', async () => {
      const backend = hxMemoryStorageBackend({
        layout: { sidebarWidth: 'wide', bottomHeight: -5, collapsed: true },
      });
      expect(values(await createLoaded(backend))).toEqual({ ...DEFAULTS, collapsed: true });
    });

    it.each([
      ['sidebarWidth', 0],
      ['panelWidth', null],
      ['panelWidth', Infinity],
      ['bottomHeight', NaN],
      ['collapsed', 'true'],
      ['bottomOpen', 1],
      ['panelOpen', null],
      ['activeId', 5],
      ['panelId', 5],
    ])('takes the default for a stored %s of %j', async (key, value) => {
      const backend: HxStorageBackend = {
        read: async () => ({ state: 'ok', value: { [key]: value } }),
        write: async () => {},
      };
      expect(values(await createLoaded(backend))).toEqual(DEFAULTS);
    });

    it('starts with the defaults on a damaged document and replaces it with the next write', async () => {
      const backend = hxMemoryStorageBackend();
      backend.damage('layout');
      const layout = await createLoaded(backend);
      expect(values(layout)).toEqual(DEFAULTS);
      expect(await backend.read('layout')).toEqual({ state: 'damaged' });

      layout.setCollapsed(true);
      await layout.flush();
      expect(await backend.read('layout')).toEqual({
        state: 'ok',
        value: { ...DEFAULTS, collapsed: true },
      });
    });

    it('uses the key and the backend of the options', async () => {
      const injected = hxMemoryStorageBackend({ main: { sidebarWidth: 1 } });
      const backend = hxMemoryStorageBackend({ main: { sidebarWidth: 350 } });
      const layout = await createLoaded(injected, { key: 'main', backend });
      expect(layout.sidebarWidth()).toBe(350);
      layout.setSidebarWidth(360);
      await layout.flush();
      expect(await backend.read('main')).toMatchObject({ value: { sidebarWidth: 360 } });
      expect(await backend.read('layout')).toEqual({ state: 'missing' });
      expect(await injected.read('main')).toMatchObject({ value: { sidebarWidth: 1 } });
    });

    it('makes the app initializer wait, and reads once', async () => {
      const read = deferredRead();
      const backend = {
        read: vi.fn<HxStorageBackend['read']>(() => read.promise),
        write: vi.fn<HxStorageBackend['write']>(async () => {}),
      };
      const layout = create(backend);
      const status = TestBed.inject(ApplicationInitStatus);
      await Promise.resolve();
      expect(status.done).toBe(false);

      read.resolve({ state: 'ok', value: { sidebarWidth: 300 } });
      await status.donePromise;
      expect(status.done).toBe(true);
      expect(layout.sidebarWidth()).toBe(300);
      expect(layout.load()).toBe(layout.load());
      expect(backend.read).toHaveBeenCalledTimes(1);
    });

    it('keeps what is changed while it loads, on top of the stored values', async () => {
      const read = deferredRead();
      const write = vi.fn<HxStorageBackend['write']>(async () => {});
      const layout = create({ read: () => read.promise, write });
      layout.setSidebarWidth(400);
      layout.setCollapsed(false); // the default, but the stored value differs
      expect(layout.sidebarWidth()).toBe(400);
      expect(write).not.toHaveBeenCalled();

      read.resolve({
        state: 'ok',
        value: { sidebarWidth: 300, collapsed: true, panelWidth: 500 },
      });
      await layout.flush();
      const expected = { ...DEFAULTS, sidebarWidth: 400, panelWidth: 500 };
      expect(values(layout)).toEqual(expected);
      expect(write.mock.calls).toEqual([['layout', expected]]);
    });

    it('writes nothing for an invalid value that is set while it loads', async () => {
      const read = deferredRead();
      const write = vi.fn<HxStorageBackend['write']>(async () => {});
      const layout = create({ read: () => read.promise, write });
      layout.setSidebarWidth(NaN);
      read.resolve({ state: 'damaged' });
      await layout.flush();
      expect(write).not.toHaveBeenCalled();
    });

    it('reports a failed read once, starts with the defaults and still writes', async () => {
      const error = new Error('no read');
      const write = vi.fn<HxStorageBackend['write']>(async () => {});
      const layout = await createLoaded({ read: () => Promise.reject(error), write });
      expect(values(layout)).toEqual(DEFAULTS);
      expect(handleError.mock.calls).toEqual([[error]]);
      layout.setCollapsed(true);
      await layout.flush();
      expect(write).toHaveBeenCalledWith('layout', { ...DEFAULTS, collapsed: true });
    });
  });

  describe('changes', () => {
    it('patches several values with one write', async () => {
      const backend = hxMemoryStorageBackend();
      const write = vi.spyOn(backend, 'write');
      const layout = await createLoaded(backend);
      layout.patch({ bottomOpen: true, bottomHeight: 240 });
      expect(values(layout)).toEqual({ ...DEFAULTS, bottomOpen: true, bottomHeight: 240 });
      await layout.flush();
      expect(write).toHaveBeenCalledTimes(1);
    });

    it('loads a layout stored without panelId unchanged and writes nothing', async () => {
      const { panelId: _, ...stored } = { ...DEFAULTS, collapsed: true, panelOpen: true };
      const backend = hxMemoryStorageBackend({ layout: stored });
      const write = vi.spyOn(backend, 'write');
      const layout = await createLoaded(backend);
      await layout.flush();
      expect(values(layout)).toEqual({ ...stored, panelId: null });
      expect(write).not.toHaveBeenCalled();
    });

    it('can set the view of the right panel back to null', async () => {
      const layout = await createLoaded(hxMemoryStorageBackend({ layout: { panelId: 'a' } }));
      layout.setPanelId(null);
      expect(layout.panelId()).toBeNull();
    });

    it('can set the active view back to null', async () => {
      const layout = await createLoaded(hxMemoryStorageBackend({ layout: { activeId: 'a' } }));
      layout.setActiveId(null);
      expect(layout.activeId()).toBeNull();
    });

    it('ignores values that are not valid and writes nothing for an unchanged one', async () => {
      const backend = hxMemoryStorageBackend();
      const write = vi.spyOn(backend, 'write');
      const layout = await createLoaded(backend);
      layout.setSidebarWidth(NaN);
      layout.setBottomHeight(-1);
      layout.patch({ panelWidth: undefined });
      layout.setCollapsed(false);
      await layout.flush();
      expect(values(layout)).toEqual(DEFAULTS);
      expect(write).not.toHaveBeenCalled();
    });

    it('changes the signal before it writes', async () => {
      let atWrite = 0;
      const layout = await createLoaded({
        read: async () => ({ state: 'missing' }),
        write: async () => {
          atWrite = layout.sidebarWidth();
        },
      });
      layout.setSidebarWidth(300);
      expect(atWrite).toBe(300);
    });

    it('brings many changes of one tick to a slow backend with two writes, never two at a time', async () => {
      const backend = hxMemoryStorageBackend();
      const original = backend.write.bind(backend);
      let running = 0;
      let overlapped = false;
      const write = vi.spyOn(backend, 'write').mockImplementation(async (key, value) => {
        overlapped ||= ++running > 1;
        await new Promise((resolve) => setTimeout(resolve, 5));
        await original(key, value);
        running--;
      });
      const layout = await createLoaded(backend);
      for (let i = 1; i <= 20; i++) layout.setSidebarWidth(300 + i);
      await layout.flush();
      expect(write.mock.calls.length).toBeLessThanOrEqual(2);
      expect(overlapped).toBe(false);
      expect(await backend.read('layout')).toMatchObject({ value: { sidebarWidth: 320 } });
    });

    it('keeps the new values when writes fail and reports one error', async () => {
      // an unhandled rejection makes Vitest fail the run
      const error = new Error('disk full');
      const layout = await createLoaded({
        read: async () => ({ state: 'missing' }),
        write: () => Promise.reject(error),
      });
      layout.setSidebarWidth(300);
      await layout.flush();
      layout.setCollapsed(true);
      await layout.flush();
      await new Promise((resolve) => setTimeout(resolve));
      expect(values(layout)).toEqual({ ...DEFAULTS, sidebarWidth: 300, collapsed: true });
      expect(handleError.mock.calls).toEqual([[error]]);
    });

    it('says whether the last write was saved', async () => {
      let fail = true;
      const layout = await createLoaded({
        read: async () => ({ state: 'missing' }),
        write: () => (fail ? Promise.reject(new Error('full')) : Promise.resolve()),
      });
      await expect(layout.saved()).resolves.toBe(true);
      layout.setCollapsed(true);
      await expect(layout.saved()).resolves.toBe(false);
      fail = false;
      layout.setCollapsed(false);
      await expect(layout.saved()).resolves.toBe(true);
    });

    it('counts the last write when an earlier one that still ran is rejected', async () => {
      let rejectFirst: (error: unknown) => void = () => {};
      const write = vi
        .fn<HxStorageBackend['write']>(async () => {})
        .mockImplementationOnce(() => new Promise((_, reject) => (rejectFirst = reject)));
      const layout = await createLoaded({ read: async () => ({ state: 'missing' }), write });
      layout.setCollapsed(true);
      layout.setCollapsed(false);
      const saved = layout.saved();
      await vi.waitFor(() => expect(write).toHaveBeenCalledTimes(1));
      rejectFirst(new Error('full'));
      await expect(saved).resolves.toBe(true);
      expect(write).toHaveBeenCalledTimes(2);
    });
  });
});
