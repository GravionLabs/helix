import { channelOfVersion } from './app-info';

describe('app info', () => {
  it('derives the channel from the version', () => {
    expect(channelOfVersion('1.4.0')).toBe('stable');
    expect(channelOfVersion('1.4.0-rc.2')).toBe('rc');
    expect(channelOfVersion('1.4.0-beta.1')).toBe('stable');
  });
});
