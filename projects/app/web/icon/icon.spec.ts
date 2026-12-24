import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxWebIcon } from './icon';

describe('HxWebIcon', () => {
  let fixture: ComponentFixture<HxWebIcon>;
  const el = (): HTMLElement => fixture.nativeElement;

  async function render(inputs: Record<string, string>): Promise<void> {
    fixture = TestBed.createComponent(HxWebIcon);
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    await fixture.whenStable();
  }

  it.each<[Record<string, string>]>([[{ name: 'bars' }], [{ icon: 'hx-svg:bars' }]])(
    'draws an own icon as inline SVG: %o',
    async (inputs) => {
      await render(inputs);
      expect(el().querySelector('svg path')?.getAttribute('d')).toContain('M3 6h18');
      expect(el().querySelector('i')).toBeNull();
      expect(el().getAttribute('aria-hidden')).toBe('true');
    },
  );

  it('keeps the icon an app passes in as a CSS class', async () => {
    await render({ icon: 'pi pi-fw pi-star' });
    expect(el().querySelector('i')?.className).toBe('pi pi-fw pi-star');
    expect(el().querySelector('svg')).toBeNull();
  });

  it.each(['', 'hx-svg:no-such-icon'])('draws nothing for %o', async (icon) => {
    await render({ icon });
    expect(el().children).toHaveLength(0);
  });
});
