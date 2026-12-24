import * as api from './public-api';

describe('public API of helix-flow', () => {
  it('exports the component, the node template and the default node size', () => {
    expect(Object.keys(api).sort()).toEqual(['HX_FLOW_NODE_SIZE', 'HxFlow', 'HxFlowNodeTemplate']);
  });
});
