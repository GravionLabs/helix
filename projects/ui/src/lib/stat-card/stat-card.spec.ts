import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HxStatCard } from './stat-card';

@Component({
  imports: [HxStatCard],
  template: `
    <hx-stat-card id="orders" label="Orders" [value]="152" icon="pi pi-shopping-cart" [trend]="trend()" trendUnit="" trendLabel="since last visit" />
    <hx-stat-card id="revenue" label="Revenue" [value]="2100" locale="en-US" [format]="{ style: 'currency', currency: 'USD' }" [trend]="-3.25" severity="warn" />
    <hx-stat-card id="plain" label="Comments" value="152 unread" />
    <helix-stat-card label="Old name" [value]="1" />
    <hx-stat-card id="judged" label="Failures" [value]="3" severity="secondary" [trend]="trend()" [trendSeverity]="judgment()" />
  `,
})
class Host {
  trend = signal<number | undefined>(24);
  judgment = signal<'success' | 'warn' | 'danger' | 'secondary' | undefined>(undefined);
}

describe('HxStatCard', () => {
  let el: HTMLElement;
  let host: Host;
  let detect: () => void;
  const card = (id: string) => el.querySelector(`#${id}`) as HTMLElement;
  const text = (id: string, sel: string) => card(id).querySelector(sel)?.textContent?.trim();

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    const fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();
    el = fixture.nativeElement;
    detect = () => fixture.detectChanges();
  });

  it('shows label, value and the icon box', () => {
    expect(text('orders', '.hx-stat-card-label')).toBe('Orders');
    expect(text('orders', '.hx-stat-card-value')).toBe('152');
    expect(card('orders').querySelector('.hx-stat-card-icon i')?.className).toBe(
      'pi pi-shopping-cart',
    );
    expect(card('orders').querySelector('.hx-card')?.getAttribute('aria-label')).toBe('Orders');
  });

  it('draws the trend arrows as inline SVG and leaves the icon of the app a CSS class', () => {
    const arrow = () =>
      card('orders').querySelector('svg.hx-stat-card-arrow path')?.getAttribute('d');
    const up = arrow();
    const down = card('revenue').querySelector('svg.hx-stat-card-arrow path')?.getAttribute('d');
    host.trend.set(0);
    detect();
    expect(new Set([up, down, arrow()]).size).toBe(3);
    expect([up, down, arrow()]).not.toContain(undefined);
    expect([...el.querySelectorAll('.pi')].map((i) => i.className)).toEqual([
      'pi pi-shopping-cart',
    ]);
  });

  it('shows no trend for an empty or unreadable one', () => {
    for (const trend of ['', 'abc', null]) {
      host.trend.set(trend as unknown as number);
      detect();
      expect(card('orders').querySelector('.hx-stat-card-trend')).toBeNull();
    }
  });

  it('formats a numeric value and the trend with its direction', () => {
    expect(text('revenue', '.hx-stat-card-value')).toBe('$2,100.00');
    expect(text('revenue', '.hx-stat-card-trend-value')).toBe('-3.3%'); // trendDigits defaults to 1
    expect(text('revenue', '.hx-stat-card-sr')).toBe('down');
    expect(card('revenue').querySelector('.hx-stat-card-trend-down')).toBeTruthy();
    expect(card('revenue').classList.contains('hx-stat-card-warn')).toBe(true);
  });

  it('shows an upward trend with the unit and label, and none without a trend', () => {
    expect(text('orders', '.hx-stat-card-trend-value')).toBe('+24');
    expect(text('orders', '.hx-stat-card-sr')).toBe('up');
    expect(text('orders', '.hx-stat-card-trend-label')).toBe('since last visit');
    expect(card('plain').querySelector('.hx-stat-card-trend')).toBeNull();
    expect(text('plain', '.hx-stat-card-value')).toBe('152 unread');
    host.trend.set(0);
    detect();
    expect(text('orders', '.hx-stat-card-sr')).toBe('flat');
    expect(text('orders', '.hx-stat-card-trend-value')).toBe('0');
  });

  it('draws the icon box neutral with severity secondary', () => {
    expect(card('judged').classList.contains('hx-stat-card-secondary')).toBe(true);
    expect(card('plain').classList.contains('hx-stat-card-primary')).toBe(true);
  });

  it('colours the trend by trendSeverity whatever its direction, and by direction without it', () => {
    const trendClasses = () =>
      [...(card('judged').querySelector('.hx-stat-card-trend')?.classList ?? [])].sort();
    // sorted: the DOM order of the classes is not part of the behaviour
    expect(trendClasses()).toEqual(['hx-stat-card-trend', 'hx-stat-card-trend-up']);
    for (const judgment of ['success', 'warn', 'danger', 'secondary'] as const) {
      for (const [trend, direction] of [
        [5, 'up'],
        [-5, 'down'],
        [0, 'flat'],
      ] as const) {
        host.judgment.set(judgment);
        host.trend.set(trend);
        detect();
        expect(trendClasses()).toEqual(
          [
            'hx-stat-card-trend',
            `hx-stat-card-trend-${direction}`,
            `hx-stat-card-trend-${judgment}`,
          ].sort(),
        );
        expect(text('judged', '.hx-stat-card-sr')).toBe(direction);
      }
    }
    host.judgment.set(undefined);
    detect();
    expect(trendClasses()).toEqual(['hx-stat-card-trend', 'hx-stat-card-trend-flat']);
  });

  it('answers to the selector of helix-shell', () => {
    const old = el.querySelector('helix-stat-card') as HTMLElement;
    expect(old.classList.contains('hx-stat-card')).toBe(true);
    expect(old.textContent).toContain('Old name');
  });

  it('uses no paragraph, so an unlayered paragraph rule of an app does not move the parts', () => {
    expect(el.querySelector('p')).toBeNull();
  });
});
