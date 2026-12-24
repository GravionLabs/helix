import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HxNavigationState } from '@gravionlabs/helix-app/web';
import { HxButton, HxTheme } from '@gravionlabs/helix-ui';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';
import { ShellSection } from '../sections/shell/shell-section';

@Component({
  selector: 'app-topbar-demo',
  standalone: true,
  imports: [ShellSection, SourceTabsComponent, RouterModule, HxButton],
  templateUrl: './topbar-demo.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './topbar-demo.scss',
})
export class TopbarDemo {
  protected readonly navigation = inject(HxNavigationState);
  protected readonly theme = inject(HxTheme);
}
