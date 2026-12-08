import { afterEach, describe, expect, it } from 'vitest';
import { withBuildId } from '../build-id';

describe('withBuildId', () => {
  afterEach(() => {
    // @ts-ignore
    delete global.__EC_BUILD_ID__;
  });

  it('adds the build to the url, so a new deploy does not get a cached copy of the last one', () => {
    // @ts-ignore
    global.__EC_BUILD_ID__ = 'abc123';
    expect(withBuildId('/api/sidebar-data.json')).toBe('/api/sidebar-data.json?v=abc123');
  });

  it('adds the build after any query the url already has', () => {
    // @ts-ignore
    global.__EC_BUILD_ID__ = 'abc123';
    expect(withBuildId('/api/search-index.json?type=all')).toBe('/api/search-index.json?type=all&v=abc123');
  });

  it('leaves the url as it is when there is no build to add', () => {
    expect(withBuildId('/api/sidebar-data.json')).toBe('/api/sidebar-data.json');
  });
});
