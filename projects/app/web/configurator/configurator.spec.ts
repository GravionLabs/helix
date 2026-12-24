import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxTheme } from '@gravionlabs/helix-ui';
import { HxNavigationState } from '../navigation-state';
import { HxConfigurator } from './configurator';

describe('HxConfigurator', () => {
  let component: HxConfigurator;
  let fixture: ComponentFixture<HxConfigurator>;
  let store: HxNavigationState;
  let theme: HxTheme;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HxConfigurator],
      providers: [provideRouter([])],
    }).compileComponents();

    store = TestBed.inject(HxNavigationState);
    theme = TestBed.inject(HxTheme);

    fixture = TestBed.createComponent(HxConfigurator);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  const buttons = (heading: string) => {
    const el = fixture.nativeElement as HTMLElement;
    const label = [...el.querySelectorAll('span')].find((s) => s.textContent?.trim() === heading);
    return [...(label?.parentElement?.querySelectorAll('button') ?? [])] as HTMLButtonElement[];
  };

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('activePrimaryColor is the colour of the Helix preset (indigo) until one is chosen', () => {
    expect(theme.primary()).toBeNull();
    expect(component.activePrimaryColor()).toBe('indigo');
  });

  it('activePrimaryColor follows the chosen colour', () => {
    theme.setPrimary('teal');
    expect(component.activePrimaryColor()).toBe('teal');
  });

  it('offers noir first and then the colours', () => {
    const names = component.primaryColors.map((c) => c.name);
    expect(names).toHaveLength(17);
    expect(names[0]).toBe('noir');
    expect(names).toContain('emerald');
  });

  it('offers the eight surface scales', () => {
    expect(component.surfaces.map((s) => s.name)).toEqual([
      'slate',
      'gray',
      'zinc',
      'neutral',
      'stone',
      'soho',
      'viva',
      'ocean',
    ]);
  });

  it('names each swatch for its colour in web.css and writes no style attribute', () => {
    fixture.detectChanges();
    expect(buttons('Primary').map((b) => b.dataset['primary'])).toEqual(
      component.primaryColors.map((c) => c.name),
    );
    expect(buttons('Surface').map((b) => b.dataset['surface'])).toEqual(
      component.surfaces.map((s) => s.name),
    );
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('[style]')).toHaveLength(0);
  });

  it('renders a swatch button per primary colour and per surface, with the choice outlined', () => {
    fixture.detectChanges();
    expect(buttons('Primary')).toHaveLength(17);
    expect(buttons('Surface')).toHaveLength(8);
    theme.setPrimary('teal');
    fixture.detectChanges();
    const outlined = buttons('Primary').filter((b) => b.classList.contains('outline'));
    expect(outlined.map((b) => b.title)).toEqual(['teal']);
  });

  it('a click on a primary swatch sets the primary colour of the theme service', () => {
    fixture.detectChanges();
    buttons('Primary')
      .find((b) => b.title === 'rose')
      ?.click();
    expect(theme.primary()).toBe('rose');
    expect(theme.primary()).toBe('rose');
  });

  it('a click on a surface swatch sets the surface of the theme service', () => {
    fixture.detectChanges();
    buttons('Surface')
      .find((b) => b.title === 'stone')
      ?.click();
    expect(theme.surface()).toBe('stone');
  });

  it('offers the three bundled presets, helix being the default', () => {
    expect(component.presetOptions()).toEqual([
      { label: 'Helix', value: 'helix' },
      { label: 'Vitepress', value: 'vitepress' },
      { label: 'Compact', value: 'compact' },
    ]);
    expect(component.preset()).toBe('helix');
  });

  it('onPresetChange("compact") selects the preset: the density follows, the swatch stays indigo', () => {
    component.onPresetChange('compact');
    expect(theme.preset()).toBe('compact');
    expect(component.density()).toBe('compact');
    expect(component.activePrimaryColor()).toBe('indigo');
  });

  it('the vitepress preset has a scale of its own: no swatch is marked active', () => {
    component.onPresetChange('vitepress');
    expect(component.activePrimaryColor()).toBeNull();
    fixture.detectChanges();
    expect(buttons('Primary').filter((b) => b.classList.contains('outline'))).toHaveLength(0);
  });

  it('a primary swatch chosen after a preset wins over it', () => {
    component.onPresetChange('vitepress');
    fixture.detectChanges();
    buttons('Primary')
      .find((b) => b.title === 'rose')
      ?.click();
    expect(component.activePrimaryColor()).toBe('rose');
    expect(theme.css()).not.toContain('#3451b2');
  });

  it('rejects an unknown preset', () => {
    expect(() => component.onPresetChange('poimen')).toThrow(/unknown preset/);
  });

  it('renders a Preset chooser above the Primary colour', () => {
    fixture.detectChanges();
    const labels = [...(fixture.nativeElement as HTMLElement).querySelectorAll('span')].map((s) =>
      s.textContent?.trim(),
    );
    expect(labels.indexOf('Preset')).toBeGreaterThanOrEqual(0);
    expect(labels.indexOf('Preset')).toBeLessThan(labels.indexOf('Primary'));
  });

  it('offers comfortable and compact, comfortable being the default', () => {
    expect(component.densityOptions.map((o) => o.value)).toEqual(['comfortable', 'compact']);
    expect(component.density()).toBe('comfortable');
  });

  it('onDensityChange("compact") sets the density of the theme service, and back', () => {
    component.onDensityChange('compact');
    expect(theme.density()).toBe('compact');
    expect(component.density()).toBe('compact');
    component.onDensityChange('comfortable');
    expect(theme.density()).toBe('comfortable');
  });

  it('renders a Density chooser', () => {
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Density');
  });

  it('places the Density chooser directly after the Primary colour', () => {
    fixture.detectChanges();
    const labels = [...(fixture.nativeElement as HTMLElement).querySelectorAll('span')].map((s) =>
      s.textContent?.trim(),
    );
    expect(labels.indexOf('Density')).toBe(labels.indexOf('Primary') + 1);
  });

  it('onMenuModeChange("overlay") should call store.setMenuMode("overlay")', () => {
    component.onMenuModeChange('overlay');
    expect(store.menuMode()).toBe('overlay');
  });

  it('onMenuModeChange("static") should call store.setMenuMode("static")', () => {
    store.setMenuMode('overlay');
    component.onMenuModeChange('static');
    expect(store.menuMode()).toBe('static');
  });

  it('updateColors(event, "primary", { name: "blue" }) should call theme.setPrimary("blue")', () => {
    const event = new Event('click');
    component.updateColors(event, 'primary', { name: 'blue' });
    expect(theme.primary()).toBe('blue');
  });

  it('updateColors(event, "surface", { name: "slate" }) should call theme.setSurface("slate")', () => {
    const event = new Event('click');
    component.updateColors(event, 'surface', { name: 'slate' });
    expect(theme.surface()).toBe('slate');
  });

  it('menuMode should reflect store.menuMode()', () => {
    store.setMenuMode('overlay');
    expect(component.menuMode()).toBe('overlay');
  });
});
