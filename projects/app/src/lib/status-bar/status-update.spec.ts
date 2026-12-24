import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { HxUpdateBackend } from '../update/update-backend';
import { HX_UPDATE_BACKEND, HxUpdateService } from '../update/update.service';
import { provideHxAppInfo } from '../app-info';
import { setHxPlatform } from '../platform';
import { HxStatusUpdate } from './status-update';

const info = { version: '1.5.0', notes: 'Fixes', date: null };

function fake(over: Partial<HxUpdateBackend> = {}): HxUpdateBackend & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    check: () => {
      calls.push('check');
      return Promise.resolve(info);
    },
    install: () => {
      calls.push('install');
      return Promise.resolve();
    },
    relaunch: () => {
      calls.push('relaunch');
      return Promise.resolve();
    },
    ...over,
  };
}

@Component({ imports: [HxStatusUpdate], template: '<hx-status-update />' })
class Host {}

@Component({ imports: [HxStatusUpdate], template: '<hx-status-update [alwaysVisible]="true" />' })
class AlwaysHost {}

describe('HxStatusUpdate', () => {
  afterEach(() => setHxPlatform('web'));

  const setup = async (backend: HxUpdateBackend, version = '1.4.0') => {
    TestBed.configureTestingModule({
      providers: [{ provide: HX_UPDATE_BACKEND, useValue: backend }, provideHxAppInfo({ version })],
    });
    const fixture = TestBed.createComponent(Host);
    const svc = TestBed.inject(HxUpdateService);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, svc, root, q: (s: string) => root.querySelector(s) as HTMLElement | null };
  };

  it('renders nothing while idle or current', async () => {
    const { fixture, svc, q } = await setup(fake({ check: () => Promise.resolve(null) }));
    expect(q('hx-status-item')).toBeNull();
    await svc.check();
    fixture.detectChanges();
    expect(q('hx-status-item')).toBeNull();
  });

  it('shows checking', async () => {
    const { fixture, svc, q } = await setup(fake({ check: () => new Promise(() => undefined) }));
    void svc.check();
    fixture.detectChanges();
    expect(q('hx-status-item')?.textContent).toContain('Checking for updates');
  });

  it('shows the update with details and installs from the popover', async () => {
    const b = fake();
    const { fixture, svc, q } = await setup(b);
    await svc.check();
    fixture.detectChanges();
    expect(q('hx-status-item')?.textContent).toContain('Update 1.5.0');
    q('.hx-status-control')!.click();
    fixture.detectChanges();
    expect(q('.hx-update-version')?.textContent).toContain('1.5.0');
    expect(q('.hx-update-notes')?.textContent).toContain('Fixes');
    const install = q('.hx-update-action') as HTMLButtonElement;
    expect(install.textContent).toContain('Install and restart');
    install.click();
    await fixture.whenStable();
    expect(b.calls).toEqual(['check', 'install', 'relaunch']);
  });

  it('shows installing with a disabled button', async () => {
    const { fixture, svc, q } = await setup(fake({ install: () => new Promise(() => undefined) }));
    await svc.check();
    void svc.installAndRestart();
    fixture.detectChanges();
    q('.hx-status-control')!.click();
    fixture.detectChanges();
    expect(q('hx-status-item')?.textContent).toContain('Installing update');
    expect((q('.hx-update-action') as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows an error with the step and retries', async () => {
    const { fixture, svc, q } = await setup(fake({ check: () => Promise.reject(new Error('x')) }));
    await svc.check();
    fixture.detectChanges();
    expect(q('hx-status-item')?.classList).toContain('hx-status-error');
    q('.hx-status-control')!.click();
    fixture.detectChanges();
    expect(q('.hx-update-message')?.textContent).toContain('check: x');
    expect(q('.hx-update-action')?.textContent).toContain('Try again');
  });

  it('shows the download percent while installing', async () => {
    const { fixture, svc, q } = await setup(
      fake({
        install: (onProgress) => {
          onProgress?.(42);
          return new Promise(() => undefined);
        },
      }),
    );
    await svc.check();
    void svc.installAndRestart();
    await Promise.resolve();
    fixture.detectChanges();
    expect(q('hx-status-item')?.textContent).toContain('Installing update 42%');
  });

  it('leaves no empty popover frame when the state goes from available to installing', async () => {
    const { fixture, svc, root, q } = await setup(
      fake({ install: () => new Promise(() => undefined) }),
    );
    await svc.check();
    fixture.detectChanges();
    q('.hx-status-control')!.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('.hx-status-popover')).toHaveLength(1);
    void svc.installAndRestart();
    fixture.detectChanges();
    const frames = Array.from(root.querySelectorAll('.hx-status-popover'));
    expect(frames).toHaveLength(1);
    expect(frames[0].textContent?.trim()).not.toBe('');
  });

  it('with alwaysVisible shows "Check for updates" in idle and runs a manual check on a click', async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: HX_UPDATE_BACKEND, useValue: fake({ check: () => Promise.resolve(null) }) },
        provideHxAppInfo({ version: '1.4.0' }),
      ],
    });
    const fixture = TestBed.createComponent(AlwaysHost);
    const svc = TestBed.inject(HxUpdateService);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('hx-status-item')?.textContent).toContain('Check for updates');
    expect(root.querySelector('.hx-status-popover')).toBeNull();
    (root.querySelector('.hx-status-control') as HTMLElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(svc.state().status).toBe('current');
    expect(root.querySelector('hx-status-item')?.textContent).toContain('Up to date');
  });

  it('is not rendered on mobile', async () => {
    setHxPlatform('ios');
    const { fixture, svc, q } = await setup(fake());
    await svc.check();
    fixture.detectChanges();
    expect(svc.state().status).toBe('available');
    expect(q('hx-status-item')).toBeNull();
  });
});
