import { describe, expect, it } from 'vitest';
import { ASTRO_ENV } from '../astro-env';

describe('ASTRO_ENV', () => {
  it('turns off the Astro update check, so users are not told to upgrade an Astro they do not install themselves', () => {
    expect(ASTRO_ENV.ASTRO_DISABLE_UPDATE_CHECK).toBe('true');
  });

  it('turns off Astro telemetry', () => {
    expect(ASTRO_ENV.ASTRO_TELEMETRY_DISABLED).toBe('1');
  });
});
