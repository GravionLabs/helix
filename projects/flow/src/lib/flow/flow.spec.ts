import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FCanvasComponent, FZoomDirective } from '@foblex/flow';
import { By } from '@angular/platform-browser';
import { palettes } from '../../../../tokens/src/palettes';
import { layoutFlow } from '../layout/flow-layout';
import {
  HX_FLOW_NODE_SIZE,
  type HxFlowChosen,
  type HxFlowConnection,
  type HxFlowNode,
  type HxFlowTone,
} from '../types';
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
      [grid]="grid()"
      (nodeChosen)="chosen.push($event.id)"
    >
      @if (custom()) {
        <ng-template [hxFlowNode]="nodes()" let-node let-state="state">
          <b class="own">own {{ node.label }}</b>
          <i class="own-state">{{ state ?? 'none' }}</i>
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
  readonly grid = signal(false);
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

  describe('choosing', () => {
    @Component({
      imports: [HxFlow],
      template: `
        <hx-flow
          [nodes]="nodes"
          [connections]="connections()"
          [chosen]="chosen()"
          (nodeChosen)="told.push($event.id)"
          (connectionChosen)="told.push($event)"
          (nothingChosen)="told.push(null)"
        />
      `,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class Chooser {
      readonly nodes = NODES;
      readonly connections = signal<HxFlowConnection[]>(CONNECTIONS);
      readonly chosen = signal<HxFlowChosen | null>(null);
      readonly told: unknown[] = [];
    }

    let chooser: Chooser;

    beforeEach(async () => {
      const own = TestBed.createComponent(Chooser);
      chooser = own.componentInstance;
      fixture = own as unknown as ComponentFixture<Host>;
      el = fixture.nativeElement as HTMLElement;
      await settle();
    });

    const lines = () => [...el.querySelectorAll<HTMLElement>('.hx-flow-connection')];
    const marked = () =>
      [...el.querySelectorAll('[aria-current="true"]')].map((e) => e.getAttribute('aria-label'));
    const viewport = () => el.querySelector<HTMLElement>('.hx-flow-viewport')!;

    it('gives the connection on a click on its line or its label', () => {
      lines()[1]
        .querySelector('.f-connection-selection')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      lines()[2].querySelector<HTMLElement>('.hx-flow-connection-label')!.click();
      expect(chooser.told).toEqual([CONNECTIONS[1], CONNECTIONS[2]]);
    });

    it('reaches a line with the keyboard, names its two ends, and chooses it', () => {
      expect(lines().map((l) => [l.tabIndex, l.getAttribute('role')])).toEqual(
        CONNECTIONS.map(() => [0, 'button']),
      );
      expect(lines().map((l) => l.getAttribute('aria-label'))).toEqual([
        'Plan to Build, done',
        'Build to Test, then, open',
        'Test to Build, fix, failed',
      ]);
      key(lines()[0], 'Enter');
      key(lines()[2], ' ');
      expect(chooser.told).toEqual([CONNECTIONS[0], CONNECTIONS[2]]);
    });

    it('brings a focused line into view only where none of it is there', () => {
      const box = (left: number) => ({ left, right: left + 100, top: 0, bottom: 100 }) as DOMRect;
      vi.spyOn(viewport(), 'getBoundingClientRect').mockReturnValue(box(0));
      const path = vi.spyOn(
        lines()[0].querySelector('.f-connection-path')!,
        'getBoundingClientRect',
      );
      const before = place();
      path.mockReturnValue(box(50));
      lines()[0].dispatchEvent(new FocusEvent('focus'));
      expect(place()).toEqual(before);
      path.mockReturnValue(box(500));
      lines()[0].dispatchEvent(new FocusEvent('focus'));
      expect(place()).toEqual({ x: before.x - 500, y: before.y });
    });

    it('marks the node or the connection the input names', async () => {
      const cases: [HxFlowChosen | null, string[]][] = [
        ['build', ['Build, agent, current']],
        [{ from: 'plan', to: 'build' }, ['Plan to Build, done']],
        // the only way between the two has a label, and none is named
        [{ from: 'test', to: 'build' }, ['Test to Build, fix, failed']],
        [{ from: 'test', to: 'build', label: 'other' }, []],
        [{ from: 'build', to: 'plan' }, []],
        ['nowhere', []],
        [null, []],
      ];
      for (const [chosen, names] of cases) {
        chooser.chosen.set(chosen);
        await settle();
        expect(marked(), JSON.stringify(chosen)).toEqual(names);
      }
    });

    it('tells apart two ways between the same nodes by their label', async () => {
      chooser.connections.set([
        { from: 'plan', to: 'build' },
        { from: 'plan', to: 'build', label: 'again' },
      ]);
      chooser.chosen.set({ from: 'plan', to: 'build', label: 'again' });
      await settle();
      expect(marked()).toEqual(['Plan to Build, again, open']);
      chooser.chosen.set({ from: 'plan', to: 'build' });
      await settle();
      expect(marked()).toEqual(['Plan to Build, open']);
    });

    it('tells that nothing is chosen on a click on the background only', () => {
      node('plan').click();
      lines()[0].click();
      el.querySelector<HTMLButtonElement>('[aria-label="Zoom in"]')!.click();
      expect(chooser.told).toEqual(['plan', CONNECTIONS[0]]);
      viewport().click();
      el.querySelector<HTMLElement>('f-flow')!.click();
      expect(chooser.told.slice(2)).toEqual([null, null]);
    });

    it('tells the same for Escape in the flow', () => {
      key(node('plan'), 'Escape');
      key(lines()[0], 'Escape');
      key(viewport(), 'Escape');
      expect(chooser.told).toEqual([null, null, null]);
    });

    it('chooses nothing with a drag on the background or a line', () => {
      for (const target of [viewport(), lines()[0]]) {
        const pointer = (type: string, x: number) =>
          target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, detail: 1 }));
        pointer('pointerdown', 0);
        pointer('pointermove', 90);
        pointer('click', 90);
      }
      expect(chooser.told).toEqual([]);
    });
  });

  it('leaves the lines alone and marks nothing without the new input and outputs', async () => {
    await create();
    for (const line of el.querySelectorAll('.hx-flow-connection')) {
      // the role @foblex/flow gives a line stays
      expect(line.getAttribute('role')).toBe('group');
      for (const name of ['tabindex', 'data-choosable', 'aria-current']) {
        expect(line.getAttribute(name), name).toBeNull();
      }
      key(line, 'Enter');
    }
    expect(el.querySelector('[aria-current]')).toBeNull();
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

    it('fits again when the height it is given changes', async () => {
      await create();
      const scale = () => canvas().getScale();
      const full = scale();
      resize(200);
      const small = scale();
      expect(small).toBeLessThan(full);
      resize(800);
      expect(scale()).toBe(full);
    });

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

  /** The rules of the component's stylesheet, as they stand in the page. */
  const styles = () =>
    [...document.querySelectorAll('style')]
      .map((style) => style.textContent)
      .join('\n')
      .replace(/['"]/g, '');
  /** The declarations of the first rule that names the selector. */
  const rule = (selector: string) => {
    const css = styles().replace(/\/\*[\s\S]*?\*\//g, '');
    const found = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([, selectors]) =>
      selectors
        .split(',')
        .map((s) => s.trim())
        .includes(selector.replace(/['"]/g, '')),
    );
    return found?.[2].replace(/\s+/g, ' ').trim() ?? '';
  };

  const show = async (next: HxFlowNode[], ways: HxFlowConnection[] = []) => {
    await create();
    fixture.componentInstance.nodes.set(next);
    fixture.componentInstance.connections.set(ways);
    await settle();
  };

  const TONES: HxFlowTone[] = ['neutral', 'blue', 'amber', 'violet', 'orange', 'teal'];

  it('gives a node the tone, shape and icon it names, the icon hidden from a screen reader', async () => {
    await show([
      { id: 'a', label: 'A', kind: 'agent', tone: 'violet', icon: 'pi pi-bolt', shape: 'start' },
      { id: 'b', label: 'B', shape: 'end' },
      { id: 'c', label: 'C' },
    ]);
    expect(['a', 'b', 'c'].map((id) => node(id).dataset['shape'])).toEqual([
      'start',
      'end',
      'card',
    ]);
    expect(node('a').dataset['tone']).toBe('violet');
    expect(node('c').hasAttribute('data-tone')).toBe(false);
    const icon = node('a').querySelector('.hx-flow-icon')!;
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.querySelector('.pi.pi-bolt')).not.toBeNull();
    expect(node('b').querySelector('.hx-flow-icon')).toBeNull();
    expect(node('a').getAttribute('aria-label')).toBe('A, agent');
    expect(rule("hx-flow .hx-flow-node[data-shape='start']")).toContain('border-radius: 9999px');
    expect(rule("hx-flow .hx-flow-node[data-shape='end']")).toContain('border-radius: 9999px');
  });

  it('keeps texts of a tone at 4.5:1 and icons and bars at 3:1, in light and dark', async () => {
    await create();
    /** WCAG 2.x, on colors as red, green and blue. */
    const contrast = (a: number[], b: number[]) => {
      const lum = (rgb: number[]) =>
        rgb
          .map((v) => v / 255)
          .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
          .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
    // The background of a node and the Helix surfaces in each scheme (semantic.ts), written out.
    const panels = ['#ffffff', '#1b1b1f'];
    const scales = palettes as unknown as Record<string, Record<string, string>>;
    const surface: Record<string, string> = { '600': '#3c3c43', '300': '#c2c2c4' };
    const states = [scales['green'], scales['red'], scales['indigo']];
    for (const tone of TONES) {
      const declared = rule(`hx-flow .hx-flow-node[data-tone='${tone}']`);
      const steps = [...declared.matchAll(/var\(--h-([a-z]+)-(\d+)\)/g)];
      expect(steps, tone).toHaveLength(2);
      steps.forEach(([, name, step], scheme) => {
        const color = name === 'surface' ? surface[step] : scales[name][step];
        const panel = rgb(panels[scheme]);
        const tint = rgb(color).map((v, i) => v * 0.12 + panel[i] * 0.88);
        const label = `${tone} ${scheme ? 'dark' : 'light'}`;
        expect(contrast(rgb(color), panel), label).toBeGreaterThanOrEqual(4.5);
        expect(contrast(rgb(color), tint), label).toBeGreaterThanOrEqual(3);
        expect(
          states.map((s) => s[step]),
          label,
        ).not.toContain(color);
      });
    }
    const bar = rule('hx-flow .hx-flow-node[data-tone]');
    expect(bar).toContain('linear-gradient(var(--hx-flow-tone) 0.25rem');
    expect(bar).toContain('var(--h-content-background)');
    expect(rule('hx-flow .hx-flow-node[data-tone] .hx-flow-kind')).toContain('var(--hx-flow-tone)');
  });

  it('dashes the border of an optional node and names it, apart from a skipped one', async () => {
    await show([
      { id: 'a', label: 'A', kind: 'agent', optional: true },
      { id: 'b', label: 'B', kind: 'agent', state: 'skipped' },
    ]);
    expect(node('a').hasAttribute('data-optional')).toBe(true);
    expect(node('a').getAttribute('aria-label')).toBe('A, agent, optional');
    expect(node('a').querySelector('.hx-flow-optional')!.textContent).toBe('optional');
    expect(node('a').querySelector('.hx-flow-badge')).toBeNull();
    expect(node('b').hasAttribute('data-optional')).toBe(false);
    expect(node('b').getAttribute('aria-label')).toBe('B, agent, skipped');
    expect(node('b').querySelector('.hx-flow-optional')).toBeNull();
    expect(rule('hx-flow .hx-flow-node[data-optional]')).toContain('border-style: dashed');
  });

  it('shows no sign and no word of a state where there is none', async () => {
    await show(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C', state: 'done' },
      ],
      [
        { from: 'a', to: 'b', label: 'then' },
        { from: 'b', to: 'c' },
      ],
    );
    expect(node('a').querySelector('.hx-flow-badge')).toBeNull();
    expect(node('a').hasAttribute('data-state')).toBe(false);
    expect(node('a').getAttribute('aria-label')).toBe('A');
    const lines = [...el.querySelectorAll('.hx-flow-connection')];
    expect(lines.map((l) => l.getAttribute('data-state'))).toEqual([null, 'open']);
    expect(el.querySelectorAll('.hx-flow-connection-label')).toHaveLength(1);
    const items = [...el.querySelectorAll('.hx-flow-list li')].map((li) =>
      li.firstChild!.textContent!.trim(),
    );
    expect(items).toEqual(['A', 'to B, then', 'B', 'to C, open', 'C, done']);
  });

  it('draws a main way stronger and a way back dashed, apart from the states', async () => {
    await show(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      [
        { from: 'a', to: 'b', main: true },
        { from: 'b', to: 'a' },
      ],
    );
    const lines = [...el.querySelectorAll('.hx-flow-connection')];
    expect(lines.map((l) => [l.hasAttribute('data-main'), l.getAttribute('data-route')])).toEqual([
      [true, 'forward'],
      [false, 'back'],
    ]);
    const path = (of: string) => rule(`hx-flow .hx-flow-connection${of} .f-connection-path`);
    expect(styles()).toMatch(/\[data-main\] \.f-connection-path \{\s*stroke-width: 3/);
    const dashes = [
      "[data-route='back']",
      "[data-state='current']",
      "[data-state='skipped']",
      "[data-state='failed']",
    ].map((of) => /stroke-dasharray: ([\d ]+)/.exec(path(of))![1]);
    expect(new Set(dashes).size).toBe(4);
    // The states come after, so their dashes replace the one of a way back; the width of a main
    // way comes after them, so that it stays in the state `current`.
    const css = styles();
    expect(css.search(/\[data-main\] \.f-connection-path \{\s*stroke-width/)).toBeGreaterThan(
      css.indexOf('[data-state=current] .f-connection-path'),
    );
    expect(css.indexOf('[data-route=back] .f-connection-path')).toBeLessThan(
      css.indexOf('[data-state=skipped] .f-connection-path'),
    );
  });

  it('puts every line at ends of its own on the nodes', async () => {
    await show(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      [
        { from: 'a', to: 'b' },
        { from: 'a', to: 'b' },
      ],
    );
    const at = [...node('a').querySelectorAll<HTMLElement>('.hx-flow-end')].map((end) =>
      end.style.getPropertyValue('--hx-flow-end-at'),
    );
    expect(at).toEqual(['45px', '55px']);
    expect(node('b').querySelectorAll('.hx-flow-end')).toHaveLength(2);
  });

  it('draws the grid of dots only when asked for', async () => {
    await create();
    expect(el.querySelector('f-background')).toBeNull();
    fixture.componentInstance.grid.set(true);
    await settle();
    // @foblex/flow moves the pattern into the svg of the background
    expect(el.querySelector('f-background pattern circle')).not.toBeNull();
  });

  it('gives an own template the frame, with a state of undefined where there is none', async () => {
    await create(true);
    fixture.componentInstance.nodes.set([
      { id: 'plan', label: 'Plan', tone: 'teal', shape: 'end', optional: true },
    ]);
    await settle();
    expect(node('plan').dataset['tone']).toBe('teal');
    expect(node('plan').dataset['shape']).toBe('end');
    expect(node('plan').hasAttribute('data-optional')).toBe(true);
    expect(node('plan').querySelector('.hx-flow-badge')).toBeNull();
    expect(node('plan').querySelector('.own')!.textContent).toBe('own Plan');
    expect(node('plan').querySelector('.own-state')!.textContent).toBe('none');
    expect(rule('hx-flow .hx-flow-node[data-tone] .hx-flow-kind')).toContain('var(--hx-flow-tone)');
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
