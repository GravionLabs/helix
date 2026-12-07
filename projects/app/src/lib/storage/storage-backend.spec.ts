import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HX_STORAGE_BACKEND } from './storage-backend';

describe('HX_STORAGE_BACKEND', () => {
  beforeEach(() => localStorage.clear());

  it('is localStorage in the browser', async () => {
    await TestBed.inject(HX_STORAGE_BACKEND).write('a', { x: 1 });
    expect(localStorage.getItem('a')).toBe('{"x":1}');
  });

  it('is the memory on the server', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const backend = TestBed.inject(HX_STORAGE_BACKEND);
    await backend.write('a', { x: 1 });
    expect(await backend.read('a')).toEqual({ state: 'ok', value: { x: 1 } });
    expect(localStorage.length).toBe(0);
  });
});
