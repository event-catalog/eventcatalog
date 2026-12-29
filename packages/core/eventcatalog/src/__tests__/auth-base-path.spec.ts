import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { APIContext } from 'astro';
import { authMiddleware, getRoutePath } from '../features/auth/middleware/middleware-auth';
import { defineConfig } from '../utils/auth-astro/config';
import { getSession } from '../utils/auth-astro/server';
import { isAuthEnabled } from '../utils/feature';

vi.mock('../utils/auth-astro/server', () => ({ getSession: vi.fn() }));
vi.mock('../utils/feature', () => ({
  isAuthEnabled: vi.fn(),
  isEventCatalogMCPAuthEnabled: () => true,
  isLLMSTxtEnabled: () => false,
}));

// Runs the middleware as a signed-out visitor, and says what happened to the request
const visit = async (path: string) => {
  const redirect = (location: string) => new Response(null, { status: 302, headers: { Location: location } });
  const context = { request: new Request(`http://localhost${path}`), redirect, locals: {} } as unknown as APIContext;
  const response = (await authMiddleware(context, async () => new Response('page'))) as Response;

  if (response.status === 200) return 'public';
  return response.status === 302 ? response.headers.get('Location') : response.status;
};

const signInAt = (signInPage: string, callbackUrl: string) => `${signInPage}?callbackUrl=${encodeURIComponent(callbackUrl)}`;

describe('authentication and the base path', () => {
  beforeEach(() => {
    vi.mocked(isAuthEnabled).mockReturnValue(true);
    vi.mocked(getSession).mockResolvedValue(null);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('getRoutePath', () => {
    it('only removes the base path as whole segments', () => {
      expect(getRoutePath('/catalog/auth/login', '/catalog')).toBe('/auth/login');
      expect(getRoutePath('/catalog/auth/login', '/catalog/')).toBe('/auth/login');
      expect(getRoutePath('/catalog', '/catalog/')).toBe('/');
      expect(getRoutePath('/catalogue/auth/login', '/catalog')).toBe('/catalogue/auth/login');
      expect(getRoutePath('/docs', '/')).toBe('/docs');
    });
  });

  describe.each(['/', '/catalog', '/catalog/'])('with a base of %s', (base) => {
    const root = base.replace(/\/$/, '');

    beforeEach(() => {
      vi.stubEnv('BASE_URL', base);
    });

    it('lets the sign-in routes, system routes, health check and MCP route through', async () => {
      const paths = [
        '/auth/login',
        '/auth/error',
        '/auth/signout',
        '/api/auth/session',
        '/api/auth/callback/github',
        '/_astro/page.js',
        '/favicon.ico',
        '/.well-known/oauth-protected-resource',
        '/api/health',
        '/docs/mcp',
      ];

      for (const path of paths) expect(await visit(`${root}${path}`), path).toBe('public');
    });

    it('sends signed-out visitors to the sign-in page under the base path', async () => {
      expect(await visit(`${root}/docs/events?q=1`)).toBe(signInAt(`${root}/auth/login`, `${root}/docs/events?q=1`));
    });

    it('answers the Studio API with a 401 rather than a redirect', async () => {
      expect(await visit(`${root}/api/studio`)).toBe(401);
      expect(await visit(`${root}/api/studio/designs`)).toBe(401);
    });

    it('sends visitors to the home page from auth routes when auth is off', async () => {
      vi.mocked(isAuthEnabled).mockReturnValue(false);

      expect(await visit(`${root}/auth/login`)).toBe(`${root}/`);
    });

    it('serves the auth routes, and their OAuth callbacks, under the base path', () => {
      const config = defineConfig({ providers: [] });

      expect(config.prefix).toBe(`${root}/api/auth`);
      expect(config.basePath).toBe(`${root}/api/auth`);
      // Defining an already defined config must not add the base path twice
      expect(defineConfig(config).basePath).toBe(`${root}/api/auth`);
    });
  });

  it('does not treat a path that merely starts like the base path as being under it', async () => {
    vi.stubEnv('BASE_URL', '/catalog');

    expect(await visit('/catalogue/auth/login')).toBe(signInAt('/catalog/auth/login', '/catalogue/auth/login'));
  });
});
