import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  HX_PRIMARY_COLORS,
  HX_SURFACE_NAMES,
  type HxDensity,
  type HxPrimaryColor,
  HxSelectButton,
  type HxSurface,
  HxTheme,
} from '@gravionlabs/helix-ui';
import { HxNavigationState, type HxMenuMode } from '../navigation-state';

/** One choice of the chooser; `web.css` gives its round swatch the colour, by the name. */
interface Swatch<Name extends string> {
  name: Name;
}

/**
 * The theme panel of a web app: preset, primary colour, surface, density and menu mode. The colours go to the theme service of
 * helix-ui (`HxTheme`), which changes CSS variables only; the panel itself knows no theme engine.
 */
@Component({
  selector: 'hx-configurator, helix-configurator',
  imports: [CommonModule, FormsModule, HxSelectButton],
  templateUrl: './configurator.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'hx-configurator hidden absolute top-13 right-0 w-72 p-4 bg-surface-0 dark:bg-surface-900 border border-surface rounded-border origin-top shadow-[0px_3px_5px_rgba(0,0,0,0.02),0px_0px_2px_rgba(0,0,0,0.05),0px_1px_4px_rgba(0,0,0,0.08)]',
  },
})
export class HxConfigurator {
  router = inject(Router);
  theme = inject(HxTheme);
  store = inject(HxNavigationState);

  showMenuModeButton = signal(!this.router.url.includes('auth'));
  menuModeOptions = [
    { label: 'Static', value: 'static' },
    { label: 'Overlay', value: 'overlay' },
  ];

  /** Black and white first, then the colours. */
  primaryColors: Swatch<HxPrimaryColor>[] = [
    'noir' as const,
    ...HX_PRIMARY_COLORS.filter((name) => name !== 'noir'),
  ].map((name) => ({ name }));

  surfaces: Swatch<HxSurface>[] = HX_SURFACE_NAMES.map((name) => ({ name }));

  selectedPrimaryColor = computed(() => this.theme.primary());
  /** The colour in use: the chosen one, else the one of the preset (none when the preset has a scale of its own). */
  activePrimaryColor = computed(() => this.theme.activePrimary());
  selectedSurfaceColor = computed(() => this.theme.activeSurface());
  /** The presets to choose from, bundled and the app's, as `Helix`, `Vitepress`, `Compact`. */
  presetOptions = computed(() =>
    this.theme.presetNames.map((name) => ({
      label: name.charAt(0).toUpperCase() + name.slice(1),
      value: name,
    })),
  );
  preset = computed(() => this.theme.preset());
  densityOptions = [
    { label: 'Comfortable', value: 'comfortable' },
    { label: 'Compact', value: 'compact' },
  ];
  density = computed(() => this.theme.density());
  menuMode = computed(() => this.store.menuMode());

  updateColors(event: Event, type: 'primary' | 'surface', color: Swatch<string>) {
    if (type === 'primary') {
      this.theme.setPrimary(color.name as HxPrimaryColor);
    } else {
      this.theme.setSurface(color.name as HxSurface);
    }
    event.stopPropagation();
  }

  onPresetChange(preset: string) {
    this.theme.setPreset(preset);
  }

  onDensityChange(density: string) {
    this.theme.setDensity(density as HxDensity);
  }

  onMenuModeChange(event: string) {
    this.store.setMenuMode(event as HxMenuMode);
  }
}
