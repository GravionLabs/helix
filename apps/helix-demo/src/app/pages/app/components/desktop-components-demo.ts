import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  HELIX_DESKTOP_VERSION,
  HxGroupedFooter,
  HxGroupedGroup,
  HxGroupedHeader,
  HxGroupedIcon,
  HxGroupedList,
  HxGroupedRow,
  HxGroupedValue,
  HxCommandPalette,
  HxPaletteButton,
  HxPaletteRegistry,
  HxStatusBar,
  type HxStatusBarTone,
  HxStatusItem,
  HxStatusPopover,
  HxStatusVersion,
  HxStatusZoom,
  HxViewOutlet,
  HxZoom,
  hxViewsFor,
} from '@gravionlabs/helix-app';
import { HxEnvironmentBadge, HxListRow } from '@gravionlabs/helix-ui';
import {
  HxActivityBar,
  type HxActivityBarItem,
  HxAppShell,
  HxAppToolbar,
  HxMobileShell,
} from '@gravionlabs/helix-app/workbench';
import { DEMO_VIEWS, DESKTOP_ONLY_VIEW_ID } from './demo-views';

/** The components of `@gravionlabs/helix-app` one by one, each with a live demo. */
@Component({
  selector: 'app-desktop-components-demo',
  standalone: true,
  imports: [
    HxActivityBar,
    HxAppShell,
    HxAppToolbar,
    HxCommandPalette,
    HxEnvironmentBadge,
    HxGroupedFooter,
    HxGroupedGroup,
    HxGroupedHeader,
    HxGroupedIcon,
    HxGroupedList,
    HxGroupedRow,
    HxGroupedValue,
    HxListRow,
    HxMobileShell,
    HxPaletteButton,
    HxStatusBar,
    HxStatusItem,
    HxStatusPopover,
    HxStatusZoom,
    HxStatusVersion,
    HxViewOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './desktop-components-demo.html',
})
export class DesktopComponentsDemo {
  protected readonly version = HELIX_DESKTOP_VERSION;
  protected readonly activeId = signal<string | null>('files');
  protected readonly expanded = signal(true);
  protected readonly last = signal('none');
  protected readonly zoom = inject(HxZoom);
  protected readonly palette = inject(HxPaletteRegistry);
  protected readonly paletteKeys = ['Ctrl', 'Shift', 'P'];
  protected readonly sidebarWidth = signal(220);
  protected readonly collapsed = signal(false);
  protected readonly viewId = signal<string | null>('files');
  protected readonly panelId = signal<string | null>('files');
  protected readonly panelOpen = signal(true);
  protected readonly panelWidth = signal(180);
  protected readonly synced = signal(true);
  protected readonly updateOpen = signal(false);
  protected readonly barTones: readonly HxStatusBarTone[] = [
    'neutral',
    'staging',
    'production',
    'success',
    'danger',
  ];
  protected readonly barTone = signal<HxStatusBarTone>('staging');
  protected readonly mobileView = signal<string | null>('files');
  protected readonly drawerOpen = signal(false);
  protected readonly backs = signal(0);
  protected readonly tapped = signal('');
  protected readonly projects = ['Helix', 'Nixe', 'Partition'];
  protected readonly rows = Array.from({ length: 20 }, (_, i) => i + 1);
  protected readonly views = DEMO_VIEWS;

  constructor() {
    // The route providers have no app initializer: read the remembered zoom here.
    void this.zoom.load();
  }

  protected readonly desktopViews = hxViewsFor(DEMO_VIEWS, 'desktop');
  protected readonly desktopOnlyId = DESKTOP_ONLY_VIEW_ID;
  protected readonly items: HxActivityBarItem[] = [
    { id: 'files', label: 'Files', icon: 'pi pi-folder', position: 'top' },
    {
      id: 'search',
      label: 'Search',
      icon: 'pi pi-search',
      position: 'top',
      badge: 3,
    },
    {
      id: 'sync',
      label: 'Sync now',
      icon: 'pi pi-sync',
      position: 'top',
      kind: 'action',
      badge: true,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: 'pi pi-cog',
      position: 'bottom',
    },
  ];

  protected readonly rightId = signal<string>('files');
  protected readonly rightItems: HxActivityBarItem[] = [
    { id: 'files', label: 'Files', icon: 'pi pi-folder', position: 'top' },
    { id: 'changes', label: 'Changes', icon: 'pi pi-pencil', position: 'top' },
    { id: 'checks', label: 'Checks', icon: 'pi pi-check', position: 'top' },
  ];

  protected select(id: string): void {
    this.last.set(id);
    if (this.items.find((i) => i.id === id)?.kind !== 'action') this.activeId.set(id);
  }
}
