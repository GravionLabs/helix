import { Directive, effect, inject, input, signal, untracked } from '@angular/core';
import { HxLayoutState } from '@gravionlabs/helix-app';
import { HxAppShell } from '../app-shell/app-shell';

/**
 * Connects the models of `hx-app-shell` with `HxLayoutState`: the stored layout is applied when the shell is
 * created and every later change of a model is written back. A change of the service from elsewhere
 * (`layout.setCollapsed(true)`) reaches the shell. Sizes are clamped to the limits of the shell first, and the
 * service holds the clamped value.
 *
 * ```html
 * <hx-app-shell hxLayoutState [hxLayoutStateViews]="['files', 'search']">...</hx-app-shell>
 * ```
 *
 * It is in the frame entry because it injects `HxAppShell`; the main entry does not import it. Do not bind the
 * same models in the app as well: there would be two writers.
 */
@Directive({ selector: 'hx-app-shell[hxLayoutState]' })
export class HxLayoutStateBinding {
  /** The ids of the views that exist; a stored `activeId` that is not listed gives way to the shell's own. */
  readonly hxLayoutStateViews = input<readonly string[] | undefined>(undefined);

  private readonly shell = inject(HxAppShell);
  private readonly layout = inject(HxLayoutState);

  /** The stored layout is read. */
  private readonly loaded = signal(this.layout.isLoaded());
  /** The restored values are applied; only then the shell is written to the service. */
  private readonly restored = signal(false);

  constructor() {
    if (!this.loaded()) void this.layout.load().then(() => this.loaded.set(true));

    // service -> shell; the first run is the restore
    effect(() => {
      if (!this.loaded()) return;
      const layout = this.layout;
      const values = {
        sidebarWidth: layout.sidebarWidth(),
        collapsed: layout.collapsed(),
        activeId: layout.activeId(),
        bottomOpen: layout.bottomOpen(),
        bottomHeight: layout.bottomHeight(),
        panelOpen: layout.panelOpen(),
        panelWidth: layout.panelWidth(),
      };
      const views = this.hxLayoutStateViews();
      untracked(() => this.toShell(values, views));
    });

    // shell -> service
    effect(() => {
      if (!this.restored()) return;
      const shell = this.shell;
      const values = {
        sidebarWidth: shell.sidebarWidth(),
        collapsed: shell.collapsed(),
        activeId: shell.activeId(),
        bottomOpen: shell.bottomOpen(),
        bottomHeight: shell.bottomHeight(),
        panelOpen: shell.panelOpen(),
        panelWidth: shell.panelWidth(),
      };
      untracked(() => this.layout.patch(values));
    });
  }

  private toShell(
    values: {
      sidebarWidth: number;
      collapsed: boolean;
      activeId: string | null;
      bottomOpen: boolean;
      bottomHeight: number;
      panelOpen: boolean;
      panelWidth: number;
    },
    views: readonly string[] | undefined,
  ): void {
    const shell = this.shell;
    const first = !this.restored();
    const sidebarWidth = clamp(values.sidebarWidth, shell.minWidth(), shell.maxWidth());
    const bottomHeight = clamp(
      values.bottomHeight,
      shell.minBottomHeight(),
      shell.maxBottomHeight(),
    );
    const panelWidth = clamp(values.panelWidth, shell.minPanelWidth(), shell.maxPanelWidth());
    // Nothing stored for the active view (null) at the restore: the shell keeps its own.
    const unknown =
      values.activeId !== null && views !== undefined && !views.includes(values.activeId);
    const activeId =
      unknown || (first && values.activeId === null) ? shell.activeId() : values.activeId;

    if (shell.sidebarWidth() !== sidebarWidth) shell.sidebarWidth.set(sidebarWidth);
    if (shell.collapsed() !== values.collapsed) shell.collapsed.set(values.collapsed);
    if (shell.activeId() !== activeId) shell.activeId.set(activeId);
    if (shell.bottomOpen() !== values.bottomOpen) shell.bottomOpen.set(values.bottomOpen);
    if (shell.bottomHeight() !== bottomHeight) shell.bottomHeight.set(bottomHeight);
    if (shell.panelOpen() !== values.panelOpen) shell.panelOpen.set(values.panelOpen);
    if (shell.panelWidth() !== panelWidth) shell.panelWidth.set(panelWidth);

    // What the service holds is what the shell shows.
    this.layout.patch({ sidebarWidth, bottomHeight, panelWidth, activeId });
    if (first) this.restored.set(true);
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
