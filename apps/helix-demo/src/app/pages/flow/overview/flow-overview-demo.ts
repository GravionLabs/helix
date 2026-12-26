import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  HxFlow,
  type HxFlowChosen,
  type HxFlowConnection,
  type HxFlowDirection,
  type HxFlowNode,
  HxFlowNodeTemplate,
} from '@gravionlabs/helix-flow';
import { HxButton } from '@gravionlabs/helix-ui';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';

const STEPS: HxFlowNode[] = [
  { id: 'plan', label: 'Plan', kind: 'agent', state: 'done', note: '1 min' },
  { id: 'build', label: 'Build', kind: 'agent', state: 'current', note: 'second round' },
  { id: 'test', label: 'Test', kind: 'check', state: 'failed', note: '2 tests failed' },
  { id: 'review', label: 'Review', kind: 'agent', state: 'open' },
  { id: 'docs', label: 'Docs', kind: 'agent', state: 'skipped' },
  { id: 'merge', label: 'Merge', kind: 'run', state: 'open' },
];

const WAYS: HxFlowConnection[] = [
  { from: 'plan', to: 'build', state: 'done' },
  { from: 'build', to: 'test', state: 'done' },
  { from: 'build', to: 'build', label: 'retry' },
  { from: 'test', to: 'build', label: 'fix', state: 'current' },
  { from: 'test', to: 'review', label: 'green' },
  { from: 'test', to: 'docs', state: 'skipped' },
  { from: 'review', to: 'merge' },
  { from: 'docs', to: 'merge', state: 'skipped' },
];

/** `hx-flow`: a loop, a step that leads to itself, the states, what is chosen, and own nodes. */
@Component({
  selector: 'app-flow-overview-demo',
  imports: [HxButton, HxFlow, HxFlowNodeTemplate, SourceTabsComponent],
  templateUrl: './flow-overview-demo.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FlowOverviewDemo {
  protected readonly steps = signal(STEPS);
  protected readonly ways = WAYS;
  protected readonly direction = signal<HxFlowDirection>('LR');
  protected readonly chosen = signal<HxFlowChosen | null>(null);
  protected readonly chosenName = computed(() => {
    const chosen = this.chosen();
    if (chosen === null) return 'none';
    const label = (id: string) => this.steps().find((s) => s.id === id)?.label ?? id;
    if (typeof chosen === 'string') return label(chosen);
    const way = `${label(chosen.from)} to ${label(chosen.to)}`;
    return chosen.label ? `${way} (${chosen.label})` : way;
  });
  protected readonly small = { width: 160, height: 56 };

  protected toggleDirection(): void {
    this.direction.update((d) => (d === 'LR' ? 'TB' : 'LR'));
  }

  /** New data with the same nodes: the view stays as it is. */
  protected passTest(): void {
    this.steps.update((steps) =>
      steps.map((s) => (s.id === 'test' ? { ...s, state: 'done', note: 'all green' } : s)),
    );
  }
}
