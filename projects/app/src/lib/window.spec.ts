import * as api from '../public-api';
import { HX_WINDOW_MIN_HEIGHT, HX_WINDOW_MIN_WIDTH } from './window';

describe('window size', () => {
  it('names a minimum of 720 x 480 CSS px', () => {
    expect(HX_WINDOW_MIN_WIDTH).toBe(720);
    expect(HX_WINDOW_MIN_HEIGHT).toBe(480);
  });

  it('is part of the public API', () => {
    expect(api.HX_WINDOW_MIN_WIDTH).toBe(720);
    expect(api.HX_WINDOW_MIN_HEIGHT).toBe(480);
  });
});
