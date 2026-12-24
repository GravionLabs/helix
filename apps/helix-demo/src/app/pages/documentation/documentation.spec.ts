import { TestBed } from '@angular/core/testing';
import { Documentation } from './documentation';

describe('Documentation', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [Documentation] }));

  it('names all published packages, each linked to its page on the docs site', async () => {
    const fixture = TestBed.createComponent(Documentation);
    await fixture.whenStable();

    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('li > a')].map(
      (a) => [a.textContent?.trim(), a.getAttribute('href')],
    );

    const site = 'https://gravionlabs.github.io/helix';
    expect(links).toEqual([
      ['@gravionlabs/helix-ui', `${site}/HELIX-UI`],
      ['@gravionlabs/helix-shell', `${site}/HELIX-SHELL`],
      ['@gravionlabs/helix-app', `${site}/HELIX-APP`],
      ['@gravionlabs/helix-tauri', `${site}/HELIX-TAURI`],
      ['@gravionlabs/helix-code', `${site}/HELIX-CODE`],
      ['@gravionlabs/helix-flow', `${site}/HELIX-FLOW`],
      ['@gravionlabs/helix-zod', `${site}/HELIX-ZOD`],
      ['@gravionlabs/helix-ag-grid', `${site}/HELIX-AG-GRID`],
      ['@gravionlabs/helix-lint', `${site}/LINT`],
      ['@gravionlabs/helix-starlight', `${site}/HELIX-STARLIGHT`],
    ]);
  });
});
