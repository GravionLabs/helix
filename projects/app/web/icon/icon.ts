import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** The prefix of an icon class that stands for one of the icons below, as the default texts of the pages do. */
const OWN_PREFIX = 'hx-svg:';

/** Paths on a 24×24 grid, drawn with a stroke in the colour of the text. */
const PATHS = {
  'angle-double-left': 'M11 17l-5-5 5-5M18 17l-5-5 5-5',
  'angle-double-right': 'M13 17l5-5-5-5M6 17l5-5-5-5',
  bars: 'M3 6h18M3 12h18M3 18h18',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  check: 'M20 6 9 17l-5-5',
  'chevron-down': 'M6 9l6 6 6-6',
  'chevron-right': 'M9 6l6 6-6 6',
  desktop: 'M3 4h18v12H3zM8 20h8M12 16v4',
  'ellipsis-v': 'M12 5h.01M12 12h.01M12 19h.01',
  'exclamation-circle': 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 7v6M12 17h.01',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M2 12h20M12 2c6 6 6 14 0 20M12 2c-6 6-6 14 0 20',
  home: 'M3 11l9-8 9 8M5 10v11h5v-6h4v6h5V10',
  'id-card': 'M3 5h18v14H3zM8 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4M5 16h6M14 10h4M14 14h4',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  mobile: 'M7 2h10v20H7zM11 18h2',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  palette:
    'M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.5-2-.6-1.2 0-2.5 1.5-2.5h2a4 4 0 0 0 4-4C21 7 17 3 12 3zM7.5 12h.01M9.5 8h.01M14 7.5h.01',
  'question-circle':
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01',
  search: 'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16M21 21l-4.3-4.3',
  'shopping-cart': 'M2 3h3l3 12h11l3-8H6M9 20h.01M18 20h.01',
  star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  table: 'M3 4h18v16H3zM3 10h18M3 15h18M9 10v10',
  unlock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.8-1.2',
  users:
    'M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M2 21a7 7 0 0 1 14 0M17 4.5a4 4 0 0 1 0 7M19 15a7 7 0 0 1 3 6',
} as const;

export type HxWebIconName = keyof typeof PATHS;

/**
 * An icon of `/web`: the own ones are inline SVG, so no icon font is needed. `name` draws an own icon; `icon` takes
 * the icon of a model, which is a CSS class of the app, or an own one written as `hx-svg:<name>`. Not exported.
 */
@Component({
  selector: 'hx-web-icon',
  host: { class: 'hx-web-icon', 'aria-hidden': 'true' },
  templateUrl: './icon.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxWebIcon {
  readonly name = input<HxWebIconName>();
  readonly icon = input<string>();

  protected readonly path = computed(() => {
    const icon = this.icon();
    const name =
      this.name() ?? (icon?.startsWith(OWN_PREFIX) ? icon.slice(OWN_PREFIX.length) : undefined);
    return name ? PATHS[name as HxWebIconName] : undefined;
  });

  /** The class of the app; nothing for an own icon. */
  protected readonly iconClass = computed(() => {
    const icon = this.icon();
    return icon && !icon.startsWith(OWN_PREFIX) ? icon : undefined;
  });
}
