import { NgTemplateOutlet } from '@angular/common';
import type { ElementRef } from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import {
  EFConnectableSide,
  F_CONNECTION_BUILDERS,
  FCanvasComponent,
  FFlowComponent,
  FFlowModule,
  FZoomDirective,
  provideFFlow,
  UpdateItemAndChildrenLayers,
} from '@foblex/flow';
import { Subject } from 'rxjs';
import {
  type FlowPoint,
  type FlowSide,
  layoutFlow,
  type RoutedConnection,
} from '../layout/flow-layout';
import { FlowRouteBuilder, HX_FLOW_ROUTE } from '../layout/flow-route';
import {
  HX_FLOW_NODE_SIZE,
  HX_FLOW_STATE_SYMBOLS,
  type HxFlowChosen,
  type HxFlowConnection,
  type HxFlowDirection,
  type HxFlowNode,
  type HxFlowNodeSize,
  type HxFlowState,
} from '../types';
import { HxFlowNodeTemplate } from './flow-node-template';

const FIT_PADDING = 24;
/**
 * The smallest scale of a fit, so that a view smaller than the padding still gets one above zero.
 * It is the limit of the zoom as well: with a higher one, zooming out of a long flow that was
 * fitted below it would make the view larger.
 */
const MIN_SCALE = 0.05;
const PAN_STEP = 40;
/** As @foblex/flow: a pointer that moved this far dragged, and did not click. */
const DRAG_THRESHOLD = 3;
const PAN_KEYS: Readonly<Record<string, FlowPoint>> = {
  // The arrow says where to look: the content moves the other way.
  ArrowLeft: { x: PAN_STEP, y: 0 },
  ArrowRight: { x: -PAN_STEP, y: 0 },
  ArrowUp: { x: 0, y: PAN_STEP },
  ArrowDown: { x: 0, y: -PAN_STEP },
};
/** Content of an app's node template that handles clicks and keys itself. */
const INTERACTIVE = 'a[href], button, input, select, textarea, [contenteditable]';

let flows = 0;

/** One end of a line at a node: the connector @foblex/flow draws it from or to. */
interface NodeEnd {
  id: string;
  type: 'source' | 'target';
  side: EFConnectableSide;
  at: number;
}

/**
 * `hx-flow`: a read-only graph of steps, placed automatically, with the state of each step. The
 * steps are reached with the keyboard in the order of the flow; the same content is there as a
 * list for a screen reader. Where the app listens to `connectionChosen`, the lines are chosen
 * like the steps; `chosen` marks one of either. Zoom with the wheel, the buttons or `+`/`-`, fit
 * with `0`, pan by dragging the background or with the arrow keys. New data with the same nodes
 * keeps the view, as long as the height stays. A node may have a `tone`, an `icon`, a `shape`, be
 * `optional` and be without a state; a connection may be part of the `main` way.
 */
@Component({
  selector: 'hx-flow',
  imports: [FFlowModule, NgTemplateOutlet],
  providers: [
    provideFFlow(),
    { provide: F_CONNECTION_BUILDERS, useValue: { [HX_FLOW_ROUTE]: new FlowRouteBuilder() } },
  ],
  templateUrl: './flow.html',
  styleUrl: './flow.scss',
  // The lines and their ends are elements of @foblex/flow; every rule starts with `hx-flow`.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'onKey($event)' },
})
export class HxFlow<T extends HxFlowNode = HxFlowNode> {
  readonly nodes = input.required<readonly T[]>();
  readonly connections = input<readonly HxFlowConnection[]>([]);
  readonly direction = input<HxFlowDirection>('LR');
  readonly nodeSize = input<HxFlowNodeSize>(HX_FLOW_NODE_SIZE);
  /** Accessible name of the flow. */
  readonly label = input('Flow');
  /** A grid of dots in the background. */
  readonly grid = input(false, { transform: booleanAttribute });
  /** The node or connection to mark as chosen; `null` marks nothing. */
  readonly chosen = input<HxFlowChosen | null>(null);
  /** A node was chosen by click, Enter or space. */
  readonly nodeChosen = output<T>();
  private readonly lines = new Subject<HxFlowConnection>();
  /**
   * A connection was chosen by a click on its line or label, by Enter or space. The lines can
   * only be chosen, and reached with the keyboard, while the app listens here.
   */
  readonly connectionChosen = outputFromObservable(this.lines);
  /** A click on the background, or Escape in the flow: nothing is chosen. */
  readonly nothingChosen = output<void>();

  protected readonly nodeTemplate = contentChild(HxFlowNodeTemplate);
  private readonly canvas = viewChild.required(FCanvasComponent);
  private readonly zoom = viewChild.required(FZoomDirective);
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  /** What @foblex/flow raises a pressed node or line with. */
  private readonly raising = viewChild(FFlowComponent, { read: UpdateItemAndChildrenLayers });
  /** Where the pointer went down, and whether it dragged since. */
  private press: (FlowPoint & { dragged: boolean }) | null = null;

  protected readonly uid = `hx-flow-${flows++}`;
  protected readonly route = HX_FLOW_ROUTE;
  protected readonly minScale = MIN_SCALE;
  protected readonly symbols = HX_FLOW_STATE_SYMBOLS;
  protected readonly layout = computed(() =>
    layoutFlow(this.nodes(), this.connections(), this.direction(), this.nodeSize()),
  );
  private readonly sides = computed<Record<FlowSide, EFConnectableSide>>(() =>
    this.direction() === 'LR'
      ? {
          in: EFConnectableSide.LEFT,
          out: EFConnectableSide.RIGHT,
          cross: EFConnectableSide.BOTTOM,
        }
      : {
          in: EFConnectableSide.TOP,
          out: EFConnectableSide.BOTTOM,
          cross: EFConnectableSide.RIGHT,
        },
  );
  /** The ends of the lines by the node they are at. */
  protected readonly ends = computed<ReadonlyMap<string, NodeEnd[]>>(() => {
    const sides = this.sides();
    const ends = new Map<string, NodeEnd[]>();
    for (const { id, connection, source, target } of this.layout().connections) {
      for (const [node, type, end] of [
        [connection.from, 'source', source],
        [connection.to, 'target', target],
      ] as const) {
        const list = ends.get(node) ?? [];
        ends.set(node, list);
        list.push({ id: this.endId(id, type, end.at), type, side: sides[end.side], at: end.at });
      }
    }
    return ends;
  });
  /** The ids of the laid out connections that `chosen` names. */
  protected readonly chosenLines = computed<ReadonlySet<string>>(() => {
    const chosen = this.chosen();
    if (chosen === null || typeof chosen === 'string') return new Set();
    const between = this.layout().connections.filter(
      ({ connection }) => connection.from === chosen.from && connection.to === chosen.to,
    );
    const named = between.filter(
      ({ connection }) => (connection.label ?? '') === (chosen.label ?? ''),
    );
    return new Set((named.length || chosen.label ? named : between).map(({ id }) => id));
  });
  private readonly labels = computed(
    () => new Map(this.layout().nodes.map(({ node }) => [node.id, node.label])),
  );
  /** The ids of the nodes that have a state. */
  private readonly stated = computed(
    () =>
      new Set(
        this.layout()
          .nodes.filter(({ node }) => node.state)
          .map(({ node }) => node.id),
      ),
  );
  /** The screen reader's list: every step with the ways that leave it. */
  protected readonly list = computed(() => {
    const { nodes, connections } = this.layout();
    const labels = this.labels();
    return nodes.map(({ node }) => ({
      id: node.id,
      text: this.describe(node),
      ways: connections
        .filter((c) => c.connection.from === node.id)
        .map(({ id, connection }) => ({
          id,
          text: [`to ${labels.get(connection.to)}`, connection.label, this.stateOf(connection)]
            .filter(Boolean)
            .join(', '),
        })),
    }));
  });

  /** What makes the view fit again: other nodes, another direction or node size. */
  private readonly shape = computed(() => {
    const ids = this.layout()
      .nodes.map(({ node }) => node.id)
      .sort();
    const { width, height } = this.nodeSize();
    return JSON.stringify([ids, this.direction(), width, height]);
  });
  /** The shape the view was last fitted to; `null` before the first rendering. */
  private fitted: string | null = null;
  /** The height of the view at that fit. */
  private fittedHeight = 0;

  constructor() {
    // Raising moves elements in the DOM, and the order of the nodes there is the order of the
    // flow for the keyboard. Nothing is dragged here, so nothing has to be raised.
    effect(() => {
      const raising = this.raising();
      if (raising) raising.handle = () => {};
    });
    effect((onCleanup) => {
      if (this.shape() === this.fitted || this.fitted === null) return;
      // The nodes have to be at their new places first.
      const timer = setTimeout(() => this.fit(false));
      onCleanup(() => clearTimeout(timer));
    });
    // A flow that was drawn or got another shape without a size (a hidden tab) or before its
    // styles applied is fitted once its box has its size, and again when its height changes.
    let observer: ResizeObserver | undefined;
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      observer = new ResizeObserver(() => this.rendered());
      observer.observe(this.viewport().nativeElement);
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }

  protected rendered(): void {
    const { clientHeight } = this.viewport().nativeElement;
    if (this.fitted !== this.shape() || this.fittedHeight !== clientHeight) this.fit(false);
  }

  /** Shows the whole flow, nodes and lines, never larger than 100 %. */
  fit(animated = true): void {
    const { nodes, bounds } = this.layout();
    const view = this.viewport().nativeElement;
    const { clientWidth, clientHeight } = view;
    if (!clientWidth || !clientHeight) return;
    // WebKit holds back new styles while another stylesheet of the page loads. The box is then
    // as large as its content, and a fit to it would put the flow out of sight.
    if (getComputedStyle(view).position === 'static') return;
    this.fitted = this.shape();
    this.fittedHeight = clientHeight;
    if (!nodes.length) return;
    const scale = Math.max(
      MIN_SCALE,
      Math.min(
        1,
        (clientWidth - 2 * FIT_PADDING) / bounds.width,
        (clientHeight - 2 * FIT_PADDING) / bounds.height,
      ),
    );
    this.show(
      {
        x: (clientWidth - bounds.width * scale) / 2 - bounds.x * scale,
        y: (clientHeight - bounds.height * scale) / 2 - bounds.y * scale,
      },
      scale,
      animated && this.motion(),
    );
  }

  zoomIn(): void {
    this.zoom().zoomIn();
  }

  zoomOut(): void {
    this.zoom().zoomOut();
  }

  private pan(by: FlowPoint): void {
    const { position, scaledPosition, scale } = this.canvas().transform;
    this.show(
      { x: position.x + scaledPosition.x + by.x, y: position.y + scaledPosition.y + by.y },
      scale,
    );
  }

  /** Moves the content at once, so that a held key adds up. */
  private show(position: FlowPoint, scale: number, animated = false): void {
    const canvas = this.canvas();
    canvas.transform.position = position;
    canvas.transform.scaledPosition = { x: 0, y: 0 };
    canvas.transform.scale = scale;
    if (animated) canvas.redrawWithAnimation();
    else canvas.redraw();
    canvas.emitCanvasChangeEvent();
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
    if ((event.target as Element).closest('input, select, textarea, [contenteditable]')) return;
    const by = PAN_KEYS[event.key];
    if (by) this.pan(by);
    else if (event.key === '+' || event.key === '=') this.zoomIn();
    else if (event.key === '-') this.zoomOut();
    else if (event.key === '0') this.fit();
    else return;
    event.preventDefault();
  }

  protected pressed(event: PointerEvent): void {
    this.press = { x: event.clientX, y: event.clientY, dragged: false };
  }

  protected moved(event: PointerEvent): void {
    const press = this.press;
    if (!press || press.dragged) return;
    const distance = Math.abs(event.clientX - press.x) + Math.abs(event.clientY - press.y);
    press.dragged = distance >= DRAG_THRESHOLD;
  }

  /** A click ends a press; one that dragged panned the flow and chose nothing. */
  protected click(node: T, event: MouseEvent): void {
    const dragged = this.press?.dragged;
    this.press = null;
    // A click of a keyboard, a screen reader or a script has no `detail` and no press.
    if (dragged && event.detail > 0) return;
    this.choose(node, event);
  }

  protected choose(node: T, event: Event): void {
    const nested = (event.target as Element).closest(INTERACTIVE);
    if (nested && nested !== event.currentTarget) return;
    event.preventDefault();
    this.nodeChosen.emit(node);
  }

  protected chooseByKey(node: T, event: Event): void {
    if (event.target === event.currentTarget) this.choose(node, event);
  }

  /** Whether the app listens for chosen connections; without it a line is only drawn. */
  protected get linesChoosable(): boolean {
    return this.lines.observed;
  }

  protected clickLine(connection: HxFlowConnection, event: MouseEvent): void {
    const dragged = this.press?.dragged;
    this.press = null;
    if (dragged && event.detail > 0) return;
    this.lines.next(connection);
  }

  protected chooseLineByKey(connection: HxFlowConnection, event: Event): void {
    if (!this.linesChoosable) return;
    event.preventDefault();
    this.lines.next(connection);
  }

  protected clickBackground(event: MouseEvent): void {
    // Nodes and lines handle their own clicks.
    if ((event.target as Element).closest('.hx-flow-node, .hx-flow-connection')) return;
    const dragged = this.press?.dragged;
    this.press = null;
    if (dragged && event.detail > 0) return;
    this.nothingChosen.emit();
  }

  /** The click on the background for the keyboard. The event goes on, to close a dialog. */
  protected escape(event: Event): void {
    if (!(event.target as Element).closest(INTERACTIVE)) this.nothingChosen.emit();
  }

  protected nameOf({ connection }: RoutedConnection): string {
    const labels = this.labels();
    return [
      `${labels.get(connection.from)} to ${labels.get(connection.to)}`,
      connection.label,
      this.stateOf(connection),
    ]
      .filter(Boolean)
      .join(', ');
  }

  /** Brings a line that got the focus into view, where none of it is there. */
  protected revealLine(event: FocusEvent): void {
    if (this.fitted === null) return;
    const path = (event.currentTarget as Element).querySelector('.f-connection-path');
    if (!path) return;
    const view = this.viewport().nativeElement.getBoundingClientRect();
    const box = path.getBoundingClientRect();
    const seen =
      box.right >= view.left &&
      box.left <= view.right &&
      box.bottom >= view.top &&
      box.top <= view.bottom;
    if (seen) return;
    this.pan({
      x: (view.left + view.right - box.left - box.right) / 2,
      y: (view.top + view.bottom - box.top - box.bottom) / 2,
    });
  }

  /** Brings a node that got the focus into view. */
  protected reveal(id: string, event: FocusEvent): void {
    // Before the first fit there is no view to bring the node into; centering it then would
    // come later than a fit and undo it.
    if (this.fitted === null) return;
    const view = this.viewport().nativeElement.getBoundingClientRect();
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const inside =
      box.left >= view.left &&
      box.right <= view.right &&
      box.top >= view.top &&
      box.bottom <= view.bottom;
    if (!inside) this.canvas().centerGroupOrNode(`${this.uid}:${id}`, this.motion());
  }

  /** The browser scrolls a hidden box to a focused element; the canvas alone moves the content. */
  protected unscroll(event: Event): void {
    const element = event.target as Element;
    element.scrollTop = 0;
    element.scrollLeft = 0;
  }

  protected describe(node: HxFlowNode): string {
    return [node.label, node.kind, node.optional ? 'optional' : '', node.state, node.note]
      .filter(Boolean)
      .join(', ');
  }

  /** A way without a state has none in a graph that shows no run: neither of its nodes has one. */
  protected stateOf({ from, to, state }: HxFlowConnection): HxFlowState | undefined {
    const stated = this.stated();
    return state ?? (stated.has(from) || stated.has(to) ? 'open' : undefined);
  }

  protected endId(line: string, type: NodeEnd['type'], at: number): string {
    // With its place in the id a moved end is a new connector, so that its line is drawn again.
    return `${this.uid}:${type}:${line}:${Math.round(at * 100) / 100}`;
  }

  private motion(): boolean {
    return !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }
}
