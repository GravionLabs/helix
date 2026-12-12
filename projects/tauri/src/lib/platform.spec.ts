import { EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { setHxPlatform } from '@gravionlabs/helix-app';
import { detectHxOs, providePlatform } from './platform';

describe('providePlatform', () => {
  it('detects web outside Tauri', () => {
    expect(detectHxOs('Mozilla/5.0 (Macintosh)', false)).toBe('web');
  });

  it('detects the operating system inside Tauri', () => {
    expect(detectHxOs('Mozilla/5.0 (Macintosh; Intel Mac OS X)', true, 0)).toBe('macos');
    expect(detectHxOs('Mozilla/5.0 (Windows NT 10.0)', true, 0)).toBe('windows');
    expect(detectHxOs('Mozilla/5.0 (X11; Linux x86_64)', true, 0)).toBe('linux');
    expect(detectHxOs('Mozilla/5.0 (iPhone; CPU iPhone OS 17)', true, 5)).toBe('ios');
    expect(detectHxOs('Mozilla/5.0 (Linux; Android 14)', true, 5)).toBe('android');
  });

  it('detects an iPad with a Mac user agent by its touch points', () => {
    const iPadUa = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15';
    expect(detectHxOs(iPadUa, true, 5)).toBe('ios');
    expect(detectHxOs(iPadUa, true, 1)).toBe('macos');
    expect(detectHxOs(iPadUa, true, 0)).toBe('macos');
  });

  it('sets data-platform on the root element', () => {
    TestBed.configureTestingModule({ providers: [providePlatform('linux')] });
    TestBed.inject(EnvironmentInjector);
    expect(document.documentElement.getAttribute('data-platform')).toBe('linux');
    setHxPlatform('web');
  });

  it('falls back to web in a browser', () => {
    TestBed.configureTestingModule({ providers: [providePlatform()] });
    TestBed.inject(EnvironmentInjector);
    expect(document.documentElement.getAttribute('data-platform')).toBe('web');
  });
});
