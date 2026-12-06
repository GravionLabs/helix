import { ChangeDetectionStrategy, Component } from '@angular/core';
import type { HelixView } from '@gravionlabs/helix-app';

@Component({
  selector: 'app-files-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './demo-view.html',
})
export class FilesView {
  protected readonly text = 'Files (shared content).';
}

@Component({
  selector: 'app-search-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './demo-view.html',
})
export class SearchView {
  protected readonly text = 'Search on the desktop (with filters).';
}

@Component({
  selector: 'app-search-mobile-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './demo-view.html',
})
export class SearchMobileView {
  protected readonly text = 'Search on the phone (one field).';
}

@Component({
  selector: 'app-terminal-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './demo-view.html',
})
export class TerminalView {
  protected readonly text = 'Terminal (desktop only).';
}

@Component({
  selector: 'app-settings-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './demo-view.html',
})
export class SettingsView {
  protected readonly text = 'Settings (shared content).';
}

/** The id of the view that exists on the desktop only. */
export const DESKTOP_ONLY_VIEW_ID = 'terminal';

/**
 * The one list of views of the demo: it drives the desktop frame and the mobile frame.
 * Bar order on the phone: search, notes, files (not the list order).
 */
export const DEMO_VIEWS: readonly HelixView[] = [
  {
    id: 'files',
    label: 'Files',
    icon: 'pi pi-folder',
    placement: 'sidebar',
    position: 'top',
    mobilePlacement: 'bar',
    barOrder: 3,
    content: FilesView,
  },
  {
    id: 'search',
    label: 'Search',
    icon: 'pi pi-search',
    placement: 'sidebar',
    position: 'top',
    mobilePlacement: 'bar',
    barOrder: 1,
    content: SearchView,
    platformContent: { mobile: SearchMobileView },
  },
  {
    id: 'notes',
    label: 'Notes',
    icon: 'pi pi-book',
    placement: 'sidebar',
    position: 'top',
    mobilePlacement: 'bar',
    barOrder: 2,
    content: () => import('./lazy-notes-view').then((m) => m.LazyNotesView),
  },
  {
    id: DESKTOP_ONLY_VIEW_ID,
    label: 'Terminal',
    icon: 'pi pi-desktop',
    placement: 'sidebar',
    position: 'top',
    platforms: ['desktop'],
    content: TerminalView,
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'pi pi-cog',
    placement: 'sidebar',
    position: 'bottom',
    content: SettingsView,
  },
];
