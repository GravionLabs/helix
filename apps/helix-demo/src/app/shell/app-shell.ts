import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { type HxStatusBarVersion, HxWebLayout } from '@gravionlabs/helix-app/web';
import { HxTheme } from '@gravionlabs/helix-ui';
import { HighlightLoader } from 'ngx-highlightjs';
import { BUILD_VERSION } from './build-info';
import { DemoSettings } from './demo-settings';
import { DEMO_MENU_MODEL } from './menu.model';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [HxWebLayout],
  templateUrl: './app-shell.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app-shell.scss',
})
export class AppShell {
  private readonly theme = inject(HxTheme);
  private readonly highlightLoader = inject(HighlightLoader);

  protected menu = DEMO_MENU_MODEL;
  protected readonly settings = inject(DemoSettings);

  protected versions: HxStatusBarVersion[] = [{ label: 'Helix', value: BUILD_VERSION }];

  protected reloadApp(): void {
    window.location.reload();
  }

  // Keep the highlight.js theme in sync with the app's dark mode toggle.
  protected readonly hljsThemeEffect = effect(() => {
    this.highlightLoader.setTheme(
      this.theme.dark() ? 'hljs-themes/github-dark.min.css' : 'hljs-themes/github.min.css',
    );
  });
}
