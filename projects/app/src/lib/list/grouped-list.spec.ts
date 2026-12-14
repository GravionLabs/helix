import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxListRow } from '@gravionlabs/helix-ui';
import {
  HxGroupedFooter,
  HxGroupedGroup,
  HxGroupedHeader,
  HxGroupedIcon,
  HxGroupedList,
  HxGroupedRow,
  HxGroupedValue,
} from './grouped-list';

@Component({
  imports: [
    HxGroupedFooter,
    HxGroupedGroup,
    HxGroupedHeader,
    HxGroupedIcon,
    HxGroupedList,
    HxGroupedRow,
    HxGroupedValue,
    HxListRow,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<hx-grouped-list aria-label="Menu" [inset]="inset()">
    <section hxGroupedGroup>
      <h2 hxGroupedHeader>Account</h2>
      <button hx-list-row hxGroupedRow type="button" (click)="chosen.set('profile')">
        <span hxGroupedIcon>*</span>
        Profile
        @if (name(); as shown) {
          <span hxGroupedValue>{{ shown }}</span>
        }
      </button>
      <a hx-list-row hxGroupedRow href="#billing" [chevron]="false" [selected]="true">Billing</a>
      <p hxGroupedFooter>Shown on every device.</p>
    </section>
    <section hxGroupedGroup aria-label="Other">
      <button hx-list-row hxGroupedRow type="button" disabled (click)="chosen.set('off')">
        Off
      </button>
      <button hx-list-row hxGroupedRow type="button">Help</button>
    </section>
  </hx-grouped-list>`,
})
class Host {
  readonly inset = signal(true);
  readonly name = signal('Jane');
  readonly chosen = signal('');
}

// the CDK key manager reads `keyCode`, which jsdom does not derive from `key`
const KEY_CODES = { ArrowDown: 40, Home: 36, End: 35 } as const;

describe('HxGroupedList', () => {
  let fixture: ComponentFixture<Host>;
  let root: HTMLElement;

  const settle = () => fixture.whenStable();
  const list = () => root.querySelector('hx-grouped-list')!;
  const groups = () => [...root.querySelectorAll('section')];
  const rows = () => [...root.querySelectorAll<HTMLElement>('[hxGroupedRow]')];
  const text = (id: string | null) => document.getElementById(id!)?.textContent?.trim();

  async function press(key: keyof typeof KEY_CODES) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true });
    Object.defineProperty(event, 'keyCode', { get: () => KEY_CODES[key] });
    document.activeElement!.dispatchEvent(event);
    await settle();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    await settle();
  });

  afterEach(() => root.remove());

  it('is a named group that is inset by default', async () => {
    expect(list().getAttribute('role')).toBe('group');
    expect(list().getAttribute('aria-label')).toBe('Menu');
    expect(list().classList).toContain('hx-grouped-list-inset');

    fixture.componentInstance.inset.set(false);
    await settle();

    expect(list().classList).not.toContain('hx-grouped-list-inset');
  });

  it('labels a group by its header and describes it by its footer', () => {
    const [account, other] = groups();

    expect(account.getAttribute('role')).toBe('group');
    expect(text(account.getAttribute('aria-labelledby'))).toBe('Account');
    expect(text(account.getAttribute('aria-describedby'))).toBe('Shown on every device.');
    expect(other.getAttribute('aria-label')).toBe('Other');
    expect(other.hasAttribute('aria-labelledby')).toBe(false);
    expect(other.hasAttribute('aria-describedby')).toBe(false);
  });

  it('keeps the rows buttons and links', () => {
    expect(rows().map((r) => r.tagName)).toEqual(['BUTTON', 'A', 'BUTTON', 'BUTTON']);
    expect(rows().some((r) => r.hasAttribute('role'))).toBe(false);
  });

  it('describes a row by its value, and hides icon and value from its name', async () => {
    const [profile, billing] = rows();
    const value = profile.querySelector('.hx-grouped-value')!;

    expect(profile.getAttribute('aria-describedby')).toBe(value.id);
    expect(value.getAttribute('aria-hidden')).toBe('true');
    expect(profile.querySelector('.hx-grouped-icon')!.getAttribute('aria-hidden')).toBe('true');
    expect(billing.hasAttribute('aria-describedby')).toBe(false);

    fixture.componentInstance.name.set('');
    await settle();

    expect(profile.hasAttribute('aria-describedby')).toBe(false);
  });

  it('shows a chevron unless the row turns it off', () => {
    expect(rows().map((r) => r.classList.contains('hx-grouped-row-chevron'))).toEqual([
      true,
      false,
      true,
      true,
    ]);
  });

  it('keeps the selected and disabled state of the list rows', () => {
    const [, billing, off] = rows();

    expect(billing.getAttribute('aria-current')).toBe('true');
    expect((off as HTMLButtonElement).disabled).toBe(true);
    off.click();
    expect(fixture.componentInstance.chosen()).toBe('');
  });

  it('gives a tap on a row to the app', () => {
    rows()[0].click();

    expect(fixture.componentInstance.chosen()).toBe('profile');
  });

  it('is one tab stop, moving across the groups and over disabled rows', async () => {
    const [profile, billing, , help] = rows();
    expect(rows().map((r) => r.tabIndex)).toEqual([-1, 0, -1, -1]);

    billing.focus();
    await press('ArrowDown');
    expect(document.activeElement).toBe(help);
    await press('Home');
    expect(document.activeElement).toBe(profile);
    await press('End');
    expect(document.activeElement).toBe(help);
  });
});
