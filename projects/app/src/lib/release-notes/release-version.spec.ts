import { decideReleaseStart, selectReleaseNotes } from './release-version';

describe('decideReleaseStart', () => {
  const NOTHING = { store: false, announce: false };
  const STORE = { store: true, announce: false };
  const ANNOUNCE = { store: true, announce: true };

  it.each([
    ['1.10.0', '1.9.0'],
    ['2.0.0', '1.99.99'],
    ['1.2.0', '1.2.0-rc.11'],
    ['1.2.0-rc.10', '1.2.0-rc.2'],
    ['1.2.0-rc.1', '1.2.0-beta.9'],
    ['1.2.0-rc.1', '1.2.0-rc'],
    ['1.2.0-rc.x', '1.2.0-rc.5'],
    ['1.2.0-rc.1', '1.1.0'],
  ])('announces %s after %s, and stores the way back without a word', (newer, older) => {
    expect(decideReleaseStart(newer, older)).toEqual(ANNOUNCE);
    expect(decideReleaseStart(older, newer)).toEqual(STORE);
  });

  it.each([null, '', 'latest'])('takes a start with %j seen before for the first one', (seen) => {
    expect(decideReleaseStart('1.2.0', seen)).toEqual(STORE);
  });

  it.each([
    ['1.2.0', '1.2.0'],
    ['', '1.2.0'],
    ['', null],
    ['1.2', '1.1.0'],
  ])('does nothing for %j after %j', (running, seen) => {
    expect(decideReleaseStart(running, seen)).toEqual(NOTHING);
  });
});

describe('selectReleaseNotes', () => {
  const select = (versions: string[], since: string | null) =>
    selectReleaseNotes(
      versions.map((version) => ({ version, notes: '' })),
      since,
    ).map((note) => note.version);

  it('orders the notes from the newest to the oldest', () => {
    expect(select(['1.9.0', 'v1.10.0', '1.10.0-rc.1'], null)).toEqual([
      'v1.10.0',
      '1.10.0-rc.1',
      '1.9.0',
    ]);
  });

  it('leaves out the version seen before and older ones', () => {
    expect(select(['1.1.0', '1.2.0', '1.3.0', '1.4.0'], '1.2.0')).toEqual(['1.4.0', '1.3.0']);
  });

  it('keeps a version it cannot compare, at the end', () => {
    expect(select(['nightly', '1.3.0', '1.4.0'], '1.2.0')).toEqual(['1.4.0', '1.3.0', 'nightly']);
  });
});
