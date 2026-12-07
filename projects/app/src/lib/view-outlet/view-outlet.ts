import { NgComponentOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  reflectComponentType,
  signal,
  untracked,
  type Type,
} from '@angular/core';
import { getHxPlatform, type HxPlatform } from '../platform';
import { hxViewContent, hxViewsFor, type HelixView, type HelixViewContent } from '../view';

type Loader = () => Promise<Type<unknown>>;

/** The id of a view whose lazy loader rejected, with the error. */
export interface HxViewLoadFailure {
  readonly id: string;
  readonly error: unknown;
}

/**
 * Renders the content of the active view for the platform: `platformContent` of its kind, else `content`
 * (ADR 0005, ADR 0036). A lazy loader runs once per loader; the result is kept for the life of the outlet.
 * While a loader runs, when the view has no content, is not on the platform or `activeId` is `null`, the
 * outlet projects its own content as the placeholder. The rendered component gets no inputs and takes its
 * data from DI.
 */
@Component({
  selector: 'hx-view-outlet',
  imports: [NgComponentOutlet],
  templateUrl: './view-outlet.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
})
export class HxViewOutlet {
  readonly views = input.required<readonly HelixView[]>();
  readonly activeId = input<string | null>(null);
  readonly platform = input<HxPlatform>(getHxPlatform());

  /** A lazy loader rejected; the outlet shows the placeholder and calls the loader again on the next activation. */
  readonly loadFailed = output<HxViewLoadFailure>();

  private readonly resolved = signal<ReadonlyMap<Loader, Type<unknown>>>(new Map());
  private readonly pending = new Set<Loader>();

  private readonly target = computed<{ id: string; content: HelixViewContent } | null>(
    () => {
      const id = this.activeId();
      if (id === null) return null;
      const platform = this.platform();
      const view = hxViewsFor(this.views(), platform).find((v) => v.id === id);
      const content = view && hxViewContent(view, platform);
      return content ? { id, content } : null;
    },
    { equal: (a, b) => a?.id === b?.id && a?.content === b?.content },
  );

  /** The component to render, or `null` for the placeholder. */
  protected readonly component = computed<Type<unknown> | null>(() => {
    const content = this.target()?.content;
    if (!content) return null;
    if (isComponentType(content)) return content;
    return this.resolved().get(content as Loader) ?? null;
  });

  constructor() {
    effect(() => {
      const target = this.target();
      if (!target || isComponentType(target.content)) return;
      untracked(() => {
        this.load(target.id, target.content as Loader);
      });
    });
  }

  private load(id: string, loader: Loader): void {
    if (this.resolved().has(loader) || this.pending.has(loader)) return;
    this.pending.add(loader);
    new Promise<Type<unknown>>((resolve) => {
      resolve(loader());
    }).then(
      (type) => {
        this.pending.delete(loader);
        this.resolved.update((map) => new Map(map).set(loader, type));
      },
      (error: unknown) => {
        this.pending.delete(loader);
        this.loadFailed.emit({ id, error });
      },
    );
  }
}

function isComponentType(content: HelixViewContent): content is Type<unknown> {
  return reflectComponentType(content as Type<unknown>) !== null;
}
