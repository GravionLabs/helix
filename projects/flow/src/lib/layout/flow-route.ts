import type { IFConnectionBuilder, IFConnectionBuilderRequest } from '@foblex/flow';

/** Connection type of `hx-flow`: the line runs through the waypoints of the layout, nothing added. */
export const HX_FLOW_ROUTE = 'hx-flow-route';

export class FlowRouteBuilder implements IFConnectionBuilder {
  handle({ source, target, waypoints }: IFConnectionBuilderRequest) {
    const points = [source, ...waypoints, target];
    return {
      path: points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' '),
      secondPoint: points[1],
      penultimatePoint: points[points.length - 2],
      points,
      candidates: [],
    };
  }
}
