import { ApplicationInitStatus, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HX_STORAGE_BACKEND,
  HxLayoutState,
  hxMemoryStorageBackend,
  provideHxLayoutState,
} from '@gravionlabs/helix-app';
import { HxAppShell } from '../app-shell/app-shell';
import { HxLayoutStateBinding } from './layout-state-binding';

@Component({
  imports: [HxAppShell, HxLayoutStateBinding],
  template: `
    <hx-app-shell
      #shell
      hxLayoutState
      [hxLayoutStateViews]="views()"
      panelResizable
      [maxWidth]="480"
      [minWidth]="160"
      [minBottomHeight]="80"
      [maxBottomHeight]="480"
      [minPanelWidth]="180"
      [maxPanelWidth]="640"
    />
  `,
})
class Host {
  readonly views = signal<readonly string[] | undefined>(undefined);
}

describe('HxLayoutStateBinding', () => {
  const backend = hxMemoryStorageBackend();

  async function create(
    stored?: Record<string, unknown>,
    shared = hxMemoryStorageBackend(stored ? { layout: stored } : {}),
  ) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: HX_STORAGE_BACKEND, useValue: shared }, provideHxLayoutState()],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const fixture: ComponentFixture<Host> = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    const shell = fixture.debugElement.children[0]!.injector.get(HxAppShell);
    return {
      fixture,
      shell,
      layout: TestBed.inject(HxLayoutState),
      backend: shared,
    };
  }

  it('restores a second fixture from what the first changed', async () => {
    const first = await create();
    first.shell.sidebarWidth.set(333);
    first.shell.collapsed.set(true);
    first.shell.activeId.set('files');
    first.shell.bottomOpen.set(true);
    first.shell.bottomHeight.set(222);
    first.shell.panelOpen.set(true);
    first.shell.panelWidth.set(400);
    first.shell.panelId.set('changes');
    first.fixture.detectChanges();
    await first.layout.flush();

    const second = await create(undefined, first.backend);
    expect(second.shell.sidebarWidth()).toBe(333);
    expect(second.shell.collapsed()).toBe(true);
    expect(second.shell.activeId()).toBe('files');
    expect(second.shell.bottomOpen()).toBe(true);
    expect(second.shell.bottomHeight()).toBe(222);
    expect(second.shell.panelOpen()).toBe(true);
    expect(second.shell.panelWidth()).toBe(400);
    expect(second.shell.panelId()).toBe('changes');
  });

  it('clamps a restored size to the limits and the service holds the clamped value', async () => {
    const { shell, layout } = await create({
      sidebarWidth: 2000,
      bottomHeight: 2000,
      panelWidth: 2000,
    });
    expect([shell.sidebarWidth(), shell.bottomHeight(), shell.panelWidth()]).toEqual([
      480, 480, 640,
    ]);
    expect([layout.sidebarWidth(), layout.bottomHeight(), layout.panelWidth()]).toEqual([
      480, 480, 640,
    ]);
  });

  it('clamps a restored size below the minimum', async () => {
    const { shell, layout } = await create({
      sidebarWidth: 1,
      bottomHeight: 1,
      panelWidth: 1,
    });
    expect([shell.sidebarWidth(), shell.bottomHeight(), shell.panelWidth()]).toEqual([
      160, 80, 180,
    ]);
    expect(layout.panelWidth()).toBe(180);
  });

  it('does not overwrite the stored layout with the defaults of the shell', async () => {
    const { layout, backend } = await create({
      collapsed: true,
      panelOpen: false,
    });
    await layout.flush();
    expect(layout.collapsed()).toBe(true);
    expect(layout.panelOpen()).toBe(false);
    const read = await backend.read('layout');
    expect(read.state === 'ok' && read.value['collapsed']).toBe(true);
  });

  it('collapses the shell when the service is changed from outside', async () => {
    const { fixture, shell, layout } = await create();
    layout.setCollapsed(true);
    fixture.detectChanges();
    expect(shell.collapsed()).toBe(true);
  });

  it('keeps a shell change made in the same tick as a change of the views', async () => {
    const { fixture, shell, layout } = await create({ activeId: 'a' });
    fixture.componentInstance.views.set(['a', 'b']);
    shell.showView('b');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(shell.activeId()).toBe('b');
    expect(layout.activeId()).toBe('b');
  });

  it('keeps a shell change made in the same tick as a change of the service', async () => {
    const { fixture, shell, layout } = await create({ activeId: 'a' });
    layout.setBottomOpen(true);
    shell.showView('b');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(shell.bottomOpen()).toBe(true);
    expect(shell.activeId()).toBe('b');
    expect(layout.activeId()).toBe('b');
  });

  it('keeps the active view of the shell when the stored one is not listed', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: HX_STORAGE_BACKEND,
          useValue: hxMemoryStorageBackend({ layout: { activeId: 'gone' } }),
        },
        provideHxLayoutState(),
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.views.set(['files', 'search']);
    fixture.detectChanges();
    const shell = fixture.debugElement.children[0]!.injector.get(HxAppShell);
    expect(shell.activeId()).toBeNull();
    expect(TestBed.inject(HxLayoutState).activeId()).toBeNull();
  });

  it('restores a listed active view', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: HX_STORAGE_BACKEND,
          useValue: hxMemoryStorageBackend({ layout: { activeId: 'search' } }),
        },
        provideHxLayoutState(),
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.views.set(['files', 'search']);
    fixture.detectChanges();
    expect(fixture.debugElement.children[0]!.injector.get(HxAppShell).activeId()).toBe('search');
  });

  it('restores the view of the right panel, also one that hxLayoutStateViews does not list', async () => {
    const { fixture, shell, layout } = await create({ panelId: 'changes' });
    fixture.componentInstance.views.set(['files']);
    fixture.detectChanges();
    expect(shell.panelId()).toBe('changes');
    expect(layout.panelId()).toBe('changes');
  });

  it('keeps the panel view of the shell when none is stored', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: HX_STORAGE_BACKEND,
          useValue: hxMemoryStorageBackend({ layout: { panelOpen: true } }),
        },
        provideHxLayoutState(),
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const fixture = TestBed.createComponent(Host);
    const shell = fixture.debugElement.children[0]!.injector.get(HxAppShell);
    shell.panelId.set('own');
    fixture.detectChanges();
    expect(shell.panelId()).toBe('own');
    expect(shell.panelOpen()).toBe(true);
    expect(TestBed.inject(HxLayoutState).panelId()).toBe('own');
  });

  it('brings a panel view set on the service to the shell before it opens the panel', async () => {
    const { fixture, shell, layout } = await create({ panelId: 'a', panelOpen: false });
    const seen: (string | null)[] = [];
    shell.panelOpen.subscribe(() => seen.push(shell.panelId()));
    layout.patch({ panelId: 'b', panelOpen: true });
    fixture.detectChanges();
    expect(seen).toEqual(['b']);
  });

  it('remembers what selectPanel does', async () => {
    const { fixture, shell, layout } = await create();
    shell.selectPanel('changes');
    fixture.detectChanges();
    expect([layout.panelId(), layout.panelOpen()]).toEqual(['changes', true]);
    shell.selectPanel('changes');
    fixture.detectChanges();
    expect([layout.panelId(), layout.panelOpen()]).toEqual(['changes', false]);
  });

  it('works on the root HxLayoutState without provideHxLayoutState', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: HX_STORAGE_BACKEND, useValue: backend }],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await TestBed.inject(HxLayoutState).load();
    fixture.detectChanges();
    const shell = fixture.debugElement.children[0]!.injector.get(HxAppShell);
    shell.sidebarWidth.set(300);
    fixture.detectChanges();
    expect(TestBed.inject(HxLayoutState).sidebarWidth()).toBe(300);
  });
});
