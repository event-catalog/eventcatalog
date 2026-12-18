import { describe, expect, it } from 'vitest';
import { GET, HEAD } from '../../pages/api/health.ts';

describe('health check endpoint', () => {
  it('answers GET with 200 and {"status":"ok"} as uncached JSON', async () => {
    const response = await GET({} as any);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/json');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ status: 'ok' });
  });

  it('answers HEAD with 200 and no body', async () => {
    const response = await HEAD({} as any);

    expect(response.status).toBe(200);
    expect(response.body).toBeNull();
  });
});
