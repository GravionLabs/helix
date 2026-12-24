import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FCanvasComponent, FZoomDirective } from '@foblex/flow';
import { By } from '@angular/platform-browser';
import { layoutFlow } from '../layout/flow-layout';
import { HX_FLOW_NODE_SIZE, type HxFlowConnection, type HxFlowNode } from '../types';
import { HxFlow } from './flow';
import { HxFlowNodeTemplate } from './flow-node-template';

const NODES: HxFlowNode[] = [
  { id: 'test', label: 'Test', kind: 'check', state: 'failed', note: '2 failures' },
  { id: 'plan', label: 'Plan', kind: 'agent', state: 'done' },
  { id: 'build', label: 'Build', kind: 'agent', state: 'current' },
];
const CONNECTIONS: HxFlowConnection[] = [
  { from: 'plan', to: 'build', state: 'done' },
  { from: 'build', to: 'test', label: 'then' },
  { from: 'test', to: 'build', label: 'fix', state: 'failed' },
];

@Component({
  imports: [HxFlow, HxFlowNodeTemplate],
  template: `
    <hx-flow
      [nodes]="nodes()"
      [connections]="connections()"
      [nodeSize]="size()"
      (nodeChosen)="chosen.push($event.id)"
    >
      @if (custom()) {
        <ng-template [hxFlowNode]="nodes()" let-node>
          <b class="own">own {{ node.label }}</b>
          <button type="button" class="nested">more</button>
        </ng-template>
      }
    </hx-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly nodes = signal<HxFlowNode[]>(NODES);
  readonly connections = signal<HxFlowConnection[]>(CONNECTIONS);
  readonly chosen: string[] = [];
  readonly custom = signal(false);
  readonly size = signal(HX_FLOW_NODE_SIZE);
}

describe('HxFlow', () => {
  let fixture: ComponentFixture<Host>;
  let el: HTMLElement;

  async function settle(): Promise<void> {
    for (let i = 0; i < 4; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  /** jsdom has no layout: the size of every element. */
  let size = 800;

  async function create(custom = false): Promise<void> {
    fixture = TestBed.createComponent(Host);
    fixture.componentInstance.custom.set(custom);
    el = fixture.nativeElement as HTMLElement;
    await settle();
  }

  const nodes = () => [...el.querySelectorAll<HTMLElement>('.hx-flow-node')];
  const node = (id: string) => el.querySelector<HTMLElement>(`[data-node-id="${id}"]`)!;
  const canvas = () =>
    fixture.debugElement.query(By.directive(FCanvasComponent))
      .componentInstance as FCanvasComponent;
  const zoom = () =>
    fixture.debugElement.query(By.directive(FZoomDirective)).injector.get(FZoomDirective);
  const key = (target: Element, name: string) =>
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
    );
  const place = () => {
    const { position, scaledPosition } = canvas().transform;
    return { x: position.x + scaledPosition.x, y: position.y + scaledPosition.y };
  };

  beforeAll(() => {
    // jsdom has neither.
    globalThis.ResizeObserver ??= class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    };
    globalThis.matchMedia ??= (query: string) =>
      ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) as never;
  });

  beforeEach(() => {
    size = 800;
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => size);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => size);
  });
  afterEach(() => vi.restoreAllMocks());

  it('shows label, kind, state and note of a node without a template', async () => {
    await create();
    const text = node('test').textContent!;
    for (const part of ['Test', 'check', 'failed', '2 failures']) expect(text).toContain(part);
    expect(node('test').querySelector('.hx-flow-badge')!.textContent).toBe('✕');
    expect(node('plan').querySelector('.hx-flow-badge')!.textContent).toBe('✓');
  });

  it('tells the state of a connection by a sign as well', async () => {
    await create();
    const texts = [...el.querySelectorAll('.hx-flow-connection-label')].map((e) =>
      e.textContent!.trim().replace(/\s+/g, ' '),
    );
    expect(texts).toEqual(['✓', 'then', '✕ fix']);
  });

  it('keeps the nodes in the order of the flow for the keyboard', async () => {
    await create();
    expect(nodes().map((n) => n.dataset['nodeId'])).toEqual(['plan', 'build', 'test']);
    expect(nodes().every((n) => n.tabIndex === 0)).toBe(true);
  });

  it('raises the output on click, Enter and space', async () => {
    await create();
    node('plan').click();
    key(node('build'), 'Enter');
    key(node('test'), ' ');
    expect(fixture.componentInstance.chosen).toEqual(['plan', 'build', 'test']);
  });

  it('has the same content as a list for a screen reader', async () => {
    await create();
    const list = el.querySelector('.hx-flow-list')!;
    const steps = [...list.querySelectorAll(':scope > li')].map((li) =>
      li.firstChild!.textContent!.trim(),
    );
    expect(steps).toEqual([
      'Plan, agent, done',
      'Build, agent, current',
      'Test, check, failed, 2 failures',
    ]);
    expect([...list.querySelectorAll('ul li')].map((li) => li.textContent!.trim())).toEqual([
      'to Build, done',
      'to Test, then, open',
      'to Build, fix, failed',
    ]);
  });

  it("shows the app's template and size, and leaves its controls their clicks", async () => {
    await create(true);
    expect(node('plan').querySelector('.own')!.textContent).toBe('own Plan');
    expect(node('plan').querySelector('.hx-flow-kind')).toBeNull();
    expect(node('plan').querySelector('.hx-flow-badge')!.textContent).toBe('✓');
    const nested = node('plan').querySelector<HTMLButtonElement>('.nested')!;
    nested.click();
    key(nested, 'Enter');
    expect(fixture.componentInstance.chosen).toEqual([]);
  });

  it("sizes and places the nodes by the app's node size", async () => {
    await create();
    const own = { width: 150, height: 60 };
    fixture.componentInstance.size.set(own);
    await settle();
    for (const { node: step, position } of layoutFlow(NODES, CONNECTIONS, 'LR', own).nodes) {
      const { width, height, transform } = node(step.id).style;
      expect([width, height]).toEqual(['150px', '60px']);
      expect(transform).toContain(`translate(${position.x}px, ${position.y}px)`);
    }
  });

  it('raises no output when the pointer dragged between press and release', async () => {
    await create();
    const pointer = (type: string, x: number) =>
      node('plan').dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, detail: 1 }));
    const press = (...path: number[]) => {
      pointer('pointerdown', 0);
      for (const x of path) pointer('pointermove', x);
      pointer('click', path.at(-1) ?? 0);
    };
    press(90);
    press(90, 0);
    expect(fixture.componentInstance.chosen).toEqual([]);
    press(2);
    press();
    expect(fixture.componentInstance.chosen).toEqual(['plan', 'plan']);
  });

  it('waits with the first fit until its styles apply', async () => {
    size = 400;
    const styles = vi.spyOn(globalThis, 'getComputedStyle');
    styles.mockReturnValue({ position: 'static' } as CSSStyleDeclaration);
    await create();
    expect(canvas().getScale()).toBe(1);
    styles.mockRestore();
    key(node('plan'), '0');
    expect(canvas().getScale()).toBeLessThan(1);
  });

  it('zooms with the buttons and the keys', async () => {
    await create();
    const zoomIn = vi.spyOn(zoom(), 'zoomIn');
    const zoomOut = vi.spyOn(zoom(), 'zoomOut');
    for (const name of ['Zoom in', 'Zoom out']) {
      el.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!.click();
    }
    for (const name of ['+', '-']) key(node('plan'), name);
    expect([zoomIn.mock.calls.length, zoomOut.mock.calls.length]).toEqual([2, 2]);
  });

  it('never makes the view larger when zooming out of a long flow', async () => {
    await create();
    fixture.componentInstance.nodes.set(
      Array.from({ length: 16 }, (_, i) => ({ id: `s${i}`, label: `Step ${i}`, state: 'open' })),
    );
    fixture.componentInstance.connections.set(
      Array.from({ length: 15 }, (_, i) => ({ from: `s${i}`, to: `s${i + 1}` })),
    );
    await settle();
    const ways = {
      button: () => el.querySelector<HTMLButtonElement>('[aria-label="Zoom out"]')!.click(),
      key: () => key(node('s0'), '-'),
      wheel: () =>
        el
          .querySelector('f-flow')!
          .dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true })),
    };
    for (const [name, zoomOut] of Object.entries(ways)) {
      key(node('s0'), '0');
      let last = canvas().getScale();
      expect(last, name).toBeLessThan(0.25);
      zoomOut();
      expect(canvas().getScale(), name).toBeLessThan(last);
      // on to the lower limit, and against it
      for (let i = 0; i < 20; i++) {
        last = canvas().getScale();
        zoomOut();
        expect(canvas().getScale(), name).toBeLessThanOrEqual(last);
      }
    }
  });

  it('fits nodes and lines into the view with the button and the key', async () => {
    size = 400;
    await create();
    const fitted = { ...place(), scale: canvas().getScale() };
    expect(fitted.scale).toBeLessThan(1);
    const away = () => {
      key(node('plan'), 'ArrowLeft');
      canvas().setScale(1);
    };
    const view = () => ({ ...place(), scale: canvas().getScale() });
    away();
    el.querySelector<HTMLButtonElement>('[aria-label="Fit"]')!.click();
    expect(view()).toEqual(fitted);
    away();
    key(node('plan'), '0');
    expect(view()).toEqual(fitted);
  });

  describe('in a box that gets its size later', () => {
    const observed: ((entries: never[]) => void)[] = [];
    const resize = (to: number) => {
      size = to;
      for (const resized of observed) resized([]);
    };

    beforeEach(() => {
      observed.length = 0;
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: (entries: never[]) => void) {
            observed.push(callback);
          }
          observe(): void {}
          unobserve(): void {}
          disconnect(): void {}
        },
      );
    });
    afterEach(() => vi.unstubAllGlobals());

    it('fits a flow drawn without a size once it has one', async () => {
      size = 0;
      await create();
      expect(canvas().getScale()).toBe(1);
      resize(400);
      expect(canvas().getScale()).toBeLessThan(1);
    });

    it('fits a flow whose nodes changed while it was hidden once it is shown again', async () => {
      await create();
      key(node('plan'), 'ArrowLeft');
      canvas().setScale(0.5);
      const before = place();
      resize(0);
      resize(800);
      expect(canvas().getScale()).toBe(0.5);
      expect(place()).toEqual(before);

      resize(0);
      fixture.componentInstance.nodes.set([...NODES, { id: 'ship', label: 'Ship', state: 'open' }]);
      await settle();
      expect(canvas().getScale()).toBe(0.5);
      resize(800);
      const shown = { ...place(), scale: canvas().getScale() };
      expect(shown.scale).not.toBe(0.5);
      key(node('plan'), '0');
      expect({ ...place(), scale: canvas().getScale() }).toEqual(shown);
    });
  });

  it('pans with the arrow keys', async () => {
    await create();
    const before = place();
    key(node('plan'), 'ArrowRight');
    key(node('plan'), 'ArrowDown');
    await settle();
    expect(place()).toEqual({ x: before.x - 40, y: before.y - 40 });
  });

  it('brings a focused node outside the view into it, and undoes the scrolling of the box', async () => {
    await create();
    const center = vi.spyOn(canvas(), 'centerGroupOrNode');
    const box = (left: number) => ({ left, right: left + 10, top: 0, bottom: 10 }) as DOMRect;
    const viewport = el.querySelector<HTMLElement>('.hx-flow-viewport')!;
    vi.spyOn(viewport, 'getBoundingClientRect').mockReturnValue(box(0));
    vi.spyOn(node('plan'), 'getBoundingClientRect').mockReturnValue(box(0));
    vi.spyOn(node('test'), 'getBoundingClientRect').mockReturnValue(box(500));
    node('plan').dispatchEvent(new FocusEvent('focus'));
    expect(center).not.toHaveBeenCalled();
    node('test').dispatchEvent(new FocusEvent('focus'));
    expect(center).toHaveBeenCalledWith(expect.stringMatching(/^hx-flow-\d+:test$/), true);

    viewport.scrollLeft = 30;
    viewport.dispatchEvent(new Event('scroll'));
    expect(viewport.scrollLeft).toBe(0);
  });

  it('moves without animation when the system asks for less motion', async () => {
    await create();
    const animated = vi.spyOn(canvas(), 'redrawWithAnimation');
    key(node('plan'), '0');
    expect(animated).toHaveBeenCalledTimes(1);
    vi.spyOn(globalThis, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    key(node('plan'), '0');
    expect(animated).toHaveBeenCalledTimes(1);
  });

  it('fits the nodes that arrive after an empty start', async () => {
    size = 400;
    fixture = TestBed.createComponent(Host);
    fixture.componentInstance.nodes.set([]);
    el = fixture.nativeElement as HTMLElement;
    await settle();
    fixture.componentInstance.nodes.set(NODES);
    await settle();
    expect(nodes()).toHaveLength(3);
    expect(canvas().getScale()).toBeLessThan(1);
  });

  it('keeps zoom and position for new data with the same nodes, and fits other nodes', async () => {
    await create();
    key(node('plan'), 'ArrowLeft');
    canvas().setScale(0.5);
    await settle();
    const before = place();

    fixture.componentInstance.nodes.set(
      [...NODES].reverse().map((n) => ({ ...n, state: 'done' as const })),
    );
    await settle();
    expect(node('test').dataset['state']).toBe('done');
    expect(canvas().getScale()).toBe(0.5);
    expect(place()).toEqual(before);

    fixture.componentInstance.nodes.set([...NODES, { id: 'ship', label: 'Ship', state: 'open' }]);
    await settle();
    expect(canvas().getScale()).not.toBe(0.5);
  });
});
