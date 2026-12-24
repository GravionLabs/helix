import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHxAppInfo } from '@gravionlabs/helix-app';
import { HxStatusAppVersion } from './status-app-version';

@Component({ imports: [HxStatusAppVersion], template: '<hx-status-app-version />' })
class VersionHost {}

describe('HxStatusAppVersion', () => {
  const render = (version: string) => {
    TestBed.configureTestingModule({ providers: [provideHxAppInfo({ version })] });
    const f = TestBed.createComponent(VersionHost);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  };

  it('shows the RC badge on an RC build', () => {
    const el = render('1.5.0-rc.1');
    expect(el.querySelector('.hx-status-channel')?.textContent?.trim()).toBe('RC');
  });

  it('shows no badge on stable', () => {
    const el = render('1.5.0');
    expect(el.querySelector('.hx-status-version-text')?.textContent).toContain('v1.5.0');
    expect(el.querySelector('.hx-status-channel')).toBeNull();
  });
});
