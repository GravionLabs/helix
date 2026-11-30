import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxList, HxListRow } from '../src/lib/list/list';
import { HxListHarness } from './list-harness';
import { HxListRowHarness } from './list-row-harness';

@Component({
  imports: [HxList, HxListRow],
  template: `
    <hx-list aria-label="Branches">
      <button hx-list-row type="button" [selected]="branch() === 'main'" (click)="pick('main')">
        <span class="hx-list-row-icon" aria-hidden="true"></span>
        <span class="hx-list-row-label">main</span>
      </button>
      <button hx-list-row type="button" [selected]="branch() === 'next'" (click)="pick('next')">
        <span class="hx-list-row-label">next</span>
        <span class="hx-list-row-meta">2 h ago</span>
      </button>
      <button hx-list-row type="button" disabled (click)="pick('old')">old</button>
      <button hx-list-row type="button" aria-label="Add branch" (click)="pick('add')">+</button>
      <a hx-list-row href="#settings" (click)="pick('settings'); $event.preventDefault()">
        <span class="hx-list-row-label">Settings</span>
      </a>
      <a hx-list-row aria-disabled="true">Archive</a>
    </hx-list>

    <hx-list role="listbox" aria-label="Results">
      <button hx-list-row type="button" [selected]="hit() === 'one'" (click)="hit.set('one')">
        One
      </button>
      <button hx-list-row type="button" [selected]="hit() === 'two'" (click)="hit.set('two')">
        Two
      </button>
      <button hx-list-row type="button" disabled (click)="hit.set('three')">Three</button>
      <a hx-list-row href="#four" (click)="hit.set('four'); $event.preventDefault()"
         [selected]="hit() === 'four'">Four</a>
    </hx-list>
  `,
})
class Host {
  readonly branch = signal('main');
  readonly hit = signal('two');
  readonly clicks: string[] = [];

  pick(name: string): void {
    this.clicks.push(name);
    if (name === 'main' || name === 'next') this.branch.set(name);
  }
}

describe('HxListHarness', () => {
  let fixture: ComponentFixture<Host>;
  let loader: HarnessLoader;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  const list = (label: string | RegExp) => loader.getHarness(HxListHarness.with({ label }));
  const texts = async (rows: HxListRowHarness[]) => Promise.all(rows.map((row) => row.getText()));
  const row = async (listLabel: string, text: string | RegExp) => {
    const [found] = await (await list(listLabel)).getRows({ text });
    return found;
  };

  it('finds a list by its label and reads its role', async () => {
    expect(await loader.getAllHarnesses(HxListHarness)).toHaveLength(2);
    expect(await (await list('Branches')).getRole()).toBe('group');
    expect(await (await list(/^Res/)).getRole()).toBe('listbox');
    expect(await loader.getHarnessOrNull(HxListHarness.with({ label: 'Tags' }))).toBeNull();
  });

  it('returns the rows of its list only, with aria-label before the text', async () => {
    const branches = await (await list('Branches')).getRows();
    expect(await texts(branches)).toEqual([
      'main',
      expect.stringMatching(/^next\s*2 h ago$/),
      'old',
      'Add branch',
      'Settings',
      'Archive',
    ]);
    expect(await texts(await (await list('Results')).getRows())).toEqual([
      'One',
      'Two',
      'Three',
      'Four',
    ]);
  });

  it('finds rows by their text', async () => {
    const branches = await list('Branches');
    expect(await branches.getRows({ text: 'main' })).toHaveLength(1);
    expect(await branches.getRows({ text: /^next/ })).toHaveLength(1);
    expect(await branches.getRows({ text: 'Add branch' })).toHaveLength(1);
    expect(await branches.getRows({ text: 'One' })).toEqual([]);
    expect(await loader.getHarnessOrNull(HxListRowHarness.with({ text: 'Two' }))).not.toBeNull();
  });

  it('reads and changes the selected state in a list (aria-pressed)', async () => {
    const branches = await list('Branches');
    expect(await texts(await branches.getSelectedRows())).toEqual(['main']);
    const next = await row('Branches', /^next/);
    expect(await next.isSelected()).toBe(false);

    await next.click();

    expect(await next.isSelected()).toBe(true);
    expect(await (await row('Branches', 'main')).isSelected()).toBe(false);
    expect(await branches.getRows({ selected: false })).toHaveLength(5);
    expect(await (await row('Branches', 'Settings')).isSelected()).toBe(false);
  });

  it('reads and changes the selected state in a listbox (aria-selected)', async () => {
    const results = await list('Results');
    expect(await texts(await results.getSelectedRows())).toEqual(['Two']);

    await (await row('Results', 'One')).click();
    expect(await texts(await results.getSelectedRows())).toEqual(['One']);

    await (await row('Results', 'Four')).click();
    expect(await texts(await results.getSelectedRows())).toEqual(['Four']);
  });

  it('reads the disabled state of buttons and links', async () => {
    expect(await (await row('Branches', 'old')).isDisabled()).toBe(true);
    expect(await (await row('Branches', 'Archive')).isDisabled()).toBe(true);
    expect(await (await row('Results', 'Three')).isDisabled()).toBe(true);
    expect(await (await row('Branches', 'main')).isDisabled()).toBe(false);
    expect(await (await row('Branches', 'Settings')).isDisabled()).toBe(false);
  });

  it('emits the click of a row, but not of a disabled button', async () => {
    await (await row('Branches', 'Add branch')).click();
    await (await row('Branches', 'Settings')).click();
    await (await row('Branches', 'old')).click();
    await (await row('Results', 'Three')).click();

    expect(fixture.componentInstance.clicks).toEqual(['add', 'settings']);
    expect(fixture.componentInstance.hit()).toBe('two');
  });

  it('focuses a row', async () => {
    await (await row('Branches', 'Settings')).focus();
    expect(document.activeElement?.getAttribute('href')).toBe('#settings');
  });
});
