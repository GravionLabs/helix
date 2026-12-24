import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HxStatCard } from '@gravionlabs/helix-ui';

@Component({
  standalone: true,
  selector: 'app-stats-widget',
  imports: [HxStatCard],
  templateUrl: './statswidget.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './statswidget.scss',
})
export class StatsWidget {}
