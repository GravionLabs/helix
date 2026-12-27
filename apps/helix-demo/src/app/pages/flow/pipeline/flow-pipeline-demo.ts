import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HxFlow, type HxFlowConnection, type HxFlowNode } from '@gravionlabs/helix-flow';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';

/** Nine steps of six kinds, in the shape of the flow `default` of partition. */
const STEPS: HxFlowNode[] = [
  {
    id: 'start',
    label: 'Issue ready',
    kind: 'start',
    tone: 'neutral',
    shape: 'start',
    icon: 'pi pi-play',
  },
  { id: 'refine', label: 'Refine', kind: 'agent', tone: 'violet', icon: 'pi pi-sparkles' },
  { id: 'implement', label: 'Implement', kind: 'agent', tone: 'violet', icon: 'pi pi-sparkles' },
  { id: 'verify', label: 'Checks', kind: 'check', tone: 'blue', icon: 'pi pi-check-square' },
  { id: 'review', label: 'Review', kind: 'agent', tone: 'violet', icon: 'pi pi-sparkles' },
  { id: 'fix', label: 'Fix', kind: 'agent', tone: 'violet', icon: 'pi pi-wrench', optional: true },
  { id: 'approve', label: 'Approval', kind: 'person', tone: 'amber', icon: 'pi pi-user' },
  { id: 'merge', label: 'Merge', kind: 'action', tone: 'orange', icon: 'pi pi-bolt' },
  { id: 'done', label: 'Delivered', kind: 'end', tone: 'teal', shape: 'end', icon: 'pi pi-flag' },
];

const MAIN = ['start', 'refine', 'implement', 'verify', 'review', 'approve', 'merge', 'done'];

/** The main way, two ways to the fix, and five ways back. */
const WAYS: HxFlowConnection[] = [
  ...MAIN.slice(1).map((to, i) => ({ from: MAIN[i], to, main: true })),
  { from: 'verify', to: 'fix', label: 'red' },
  { from: 'review', to: 'fix', label: 'findings' },
  { from: 'fix', to: 'verify' },
  { from: 'review', to: 'implement', label: 'rework' },
  { from: 'verify', to: 'implement', label: 'broken' },
  { from: 'approve', to: 'implement', label: 'rejected' },
  { from: 'merge', to: 'verify', label: 'conflict' },
];

const RUN: Record<string, HxFlowNode['state']> = {
  start: 'done',
  refine: 'done',
  implement: 'done',
  verify: 'done',
  review: 'current',
  fix: 'skipped',
  approve: 'open',
  merge: 'open',
  done: 'open',
};

/** `hx-flow` with kinds told by tone, icon and shape, and a main way; without and with states. */
@Component({
  selector: 'app-flow-pipeline-demo',
  imports: [HxFlow, SourceTabsComponent],
  templateUrl: './flow-pipeline-demo.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FlowPipelineDemo {
  protected readonly definition = STEPS;
  protected readonly run = STEPS.map((step) => ({ ...step, state: RUN[step.id] }));
  protected readonly ways = WAYS;
  protected readonly runWays: HxFlowConnection[] = WAYS.map((way) =>
    way.main && RUN[way.to] !== 'open' ? { ...way, state: 'done' } : way,
  );
}
