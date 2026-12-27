import type { IFConnectionBuilder, IFConnectionBuilderRequest } from '@foblex/flow';

/** Connection type of `hx-flow`: the line runs through the waypoints of the layout. */
export const HX_FLOW_ROUTE = 'hx-flow-route';

/** Radius of a corner; a short segment gets a smaller one. */
const RADIUS = 10;

export class FlowRouteBuilder implements IFConnectionBuilder {
  handle({ source, target, waypoints }: IFConnectionBuilderRequest) {
    const points = [source, ...waypoints, target];
    let path = `M ${source.x} ${source.y}`;
    for (let i = 1; i < points.length - 1; i++) {
      const [before, corner, after] = [points[i - 1], points[i], points[i + 1]];
      const toBefore = Math.hypot(before.x - corner.x, before.y - corner.y);
      const toAfter = Math.hypot(after.x - corner.x, after.y - corner.y);
      const radius = Math.min(RADIUS, toBefore / 2, toAfter / 2);
      const towards = (p: { x: number; y: number }, length: number) =>
        length
          ? `${corner.x + ((p.x - corner.x) * radius) / length} ${corner.y + ((p.y - corner.y) * radius) / length}`
          : `${corner.x} ${corner.y}`;
      path += ` L ${towards(before, toBefore)} Q ${corner.x} ${corner.y} ${towards(after, toAfter)}`;
    }
    path += ` L ${target.x} ${target.y}`;
    return {
      path,
      secondPoint: points[1],
      penultimatePoint: points[points.length - 2],
      points,
      candidates: [],
    };
  }
}
