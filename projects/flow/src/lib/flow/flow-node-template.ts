import { Directive, inject, input, TemplateRef } from '@angular/core';
import type { HxFlowNode, HxFlowState } from '../types';

export interface HxFlowNodeContext<T extends HxFlowNode = HxFlowNode> {
  $implicit: T;
  /** `undefined` for a node without a state. */
  state: HxFlowState | undefined;
}

/**
 * The app's own content of a node: `<ng-template hxFlowNode let-node>`. Binding the nodes of the
 * flow (`[hxFlowNode]="nodes"`) types `node` in the template. Give `hx-flow` a `nodeSize` that fits.
 * The bar of the tone, the shape and the border come from the frame of the node; an element with the
 * class `hx-flow-icon` or `hx-flow-kind` gets the tone's colors.
 */
@Directive({ selector: 'ng-template[hxFlowNode]' })
export class HxFlowNodeTemplate<T extends HxFlowNode = HxFlowNode> {
  /** Only for the type of the context. */
  readonly hxFlowNode = input<readonly T[] | ''>('');
  readonly template = inject<TemplateRef<HxFlowNodeContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T extends HxFlowNode>(
    _directive: HxFlowNodeTemplate<T>,
    _context: unknown,
  ): _context is HxFlowNodeContext<T> {
    return true;
  }
}
