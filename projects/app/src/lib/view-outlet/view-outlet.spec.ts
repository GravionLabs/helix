import { Component, signal, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { HelixView, HelixViewContent } from '../view';
import type { HxPlatform } from '../platform';
import { HxViewOutlet, type HxViewLoadFailure } from './view-outlet';

@Component({ selector: 'app-shared', template: 'shared' })
class Shared {}
@Component({ selector: 'app-mobile', template: 'mobile' })
class Mobile {}
@Component({ selector: 'app-a', template: 'A' })
class A {}
@Component({ selector: 'app-b', template: 'B' })
class B {}

const view = (id: string, extra: Partial<HelixView> = {}): HelixView => ({
  id,
  label: id,
  icon: id,
  placement: 'sidebar',
  position: 'top',
  ...extra,
});

@Component({
  imports: [HxViewOutlet],
  template: `
    <hx-view-outlet [views]="views()" [activeId]="activeId()" [platform]="platform()" (loadFailed)="failures.push($event)">
      <p id="placeholder">Placeholder</p>
    </hx-view-outlet>
  `,
})
class Host {
  readonly views = signal<HelixView[]>([]);
  readonly activeId = signal<string | null>(null);
  readonly platform = signal<HxPlatform>('macos');
  readonly failures: HxViewLoadFailure[] = [];
}

type Loader = () => Promise<Type<unknown>>;

function deferred() {
  let resolve!: (type: Type<unknown>) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<Type<unknown>>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('HxViewOutlet', () => {
  const setup = (views: HelixView[], activeId: string | null, platform: HxPlatform = 'macos') => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    host.views.set(views);
    host.activeId.set(activeId);
    host.platform.set(platform);
    const root = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      for (let i = 0; i < 5; i++) await Promise.resolve();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    fixture.detectChanges();
    return { host, root, settle };
  };
  const text = (root: HTMLElement) => root.querySelector('hx-view-outlet')?.textContent?.trim();

  it('renders the mobile content on ios and the shared content on macos', () => {
    const views = [view('v', { content: Shared, platformContent: { mobile: Mobile } })];
    expect(text(setup(views, 'v', 'ios').root)).toBe('mobile');
    TestBed.resetTestingModule();
    expect(text(setup(views, 'v', 'macos').root)).toBe('shared');
  });

  it('renders a lazy component once and does not call the loader again', async () => {
    const d = deferred();
    const loader = vi.fn<Loader>(() => d.promise);
    const views = [view('v', { content: loader as HelixViewContent }), view('w', { content: B })];
    const { host, root, settle } = setup(views, 'v');
    expect(text(root)).toBe('Placeholder');
    d.resolve(A);
    await settle();
    expect(text(root)).toBe('A');
    host.activeId.set('w');
    await settle();
    expect(text(root)).toBe('B');
    host.activeId.set('v');
    await settle();
    expect(text(root)).toBe('A');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('never renders a view whose loader resolves after activeId moved on', async () => {
    const d = deferred();
    const views = [
      view('a', { content: (() => d.promise) as HelixViewContent }),
      view('b', { content: B }),
    ];
    const { host, root, settle } = setup(views, 'a');
    host.activeId.set('b');
    await settle();
    expect(text(root)).toBe('B');
    d.resolve(A);
    await settle();
    expect(text(root)).toBe('B');
  });

  it('shows only the placeholder for a view not on the platform, without content or unknown', () => {
    const views = [view('d', { content: A, platforms: ['desktop'] }), view('n')];
    expect(text(setup(views, 'd', 'ios').root)).toBe('Placeholder');
    TestBed.resetTestingModule();
    expect(text(setup(views, 'n').root)).toBe('Placeholder');
    TestBed.resetTestingModule();
    expect(text(setup(views, 'missing').root)).toBe('Placeholder');
    TestBed.resetTestingModule();
    expect(text(setup(views, null).root)).toBe('Placeholder');
  });

  it('emits loadFailed for a rejected loader, shows the placeholder and retries on the next activation', async () => {
    const first = deferred();
    const second = deferred();
    const loader = vi
      .fn<Loader>()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const views = [view('v', { content: loader as HelixViewContent }), view('w', { content: B })];
    const { host, root, settle } = setup(views, 'w');
    expect(text(root)).toBe('B');
    host.activeId.set('v');
    await settle();
    const error = new Error('nope');
    first.reject(error);
    await settle();
    expect(host.failures).toEqual([{ id: 'v', error }]);
    expect(text(root)).toBe('Placeholder');
    host.activeId.set('w');
    await settle();
    host.activeId.set('v');
    await settle();
    expect(loader).toHaveBeenCalledTimes(2);
    second.resolve(A);
    await settle();
    expect(text(root)).toBe('A');
  });

  it('emits loadFailed when the loader throws', async () => {
    const error = new Error('sync');
    const views = [
      view('v', {
        content: (() => {
          throw error;
        }) as HelixViewContent,
      }),
    ];
    const { host, settle } = setup(views, 'v');
    await settle();
    expect(host.failures).toEqual([{ id: 'v', error }]);
  });
});
