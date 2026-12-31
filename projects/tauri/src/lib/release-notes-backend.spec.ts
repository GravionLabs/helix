import { TestBed } from '@angular/core/testing';
import { HX_RELEASE_NOTES_BACKEND } from '@gravionlabs/helix-app';
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { isHxCommandError } from './ipc/command-error';
import { provideTauriReleaseNotes } from './release-notes-backend';

/** The provided backend; after `mockIPC`, which also makes `isTauri()` true. */
function backend() {
  TestBed.configureTestingModule({ providers: [provideTauriReleaseNotes()] });
  return TestBed.inject(HX_RELEASE_NOTES_BACKEND);
}

describe('provideTauriReleaseNotes', () => {
  afterEach(() => {
    clearMocks();
    Reflect.deleteProperty(window, '__TAURI_INTERNALS__');
  });

  it('lists nothing and throws nothing outside Tauri', async () => {
    await expect(backend().list(null)).resolves.toEqual([]);
    TestBed.resetTestingModule();
    await expect(backend().list('1.0.0')).resolves.toEqual([]);
  });

  it('lists what the command answers, asked with the version only', async () => {
    const notes = [{ version: '1.5.0', notes: '- fixed' }];
    const calls: unknown[] = [];
    mockIPC((cmd, args) => {
      calls.push([cmd, args]);
      return notes;
    });
    const provided = backend();
    await expect(provided.list('1.4.0')).resolves.toEqual(notes);
    await provided.list(null);
    expect(calls).toEqual([
      ['plugin:helix|release_notes', { since: '1.4.0' }],
      ['plugin:helix|release_notes', { since: null }],
    ]);
  });

  it('rejects with the command error', async () => {
    mockIPC(() => Promise.reject({ code: 'network', message: 'timeout', detail: null }));
    const error = await backend()
      .list(null)
      .catch((e: unknown) => e);
    expect(isHxCommandError(error) && [error.code, error.message]).toEqual(['network', 'timeout']);
  });
});
