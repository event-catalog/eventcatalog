import { describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import {
  createWwwAuthenticateHeader,
  getMcpProtectedResourceMetadata,
  type McpAuthConfig,
  validateMcpRequest,
} from '../mcp-auth';

const authConfig: McpAuthConfig = {
  enabled: true,
  resource: 'https://catalog.example.com/docs/mcp',
  authorizationServers: ['https://auth.example.com'],
  issuer: 'https://auth.example.com',
  audience: 'https://catalog.example.com/docs/mcp',
  requiredScopes: ['catalog:read'],
  sharedSecret: 'test-secret',
};

const createRequest = (token?: string) =>
  new Request('https://catalog.example.com/docs/mcp', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });

const createToken = (overrides: Partial<McpAuthConfig> = {}, payload: Record<string, unknown> = {}) =>
  jwt.sign({ scope: 'catalog:read', ...payload }, authConfig.sharedSecret!, {
    issuer: overrides.issuer ?? authConfig.issuer,
    audience: overrides.audience ?? authConfig.audience,
    expiresIn: '1h',
  });

describe('MCP OAuth protected resource metadata', () => {
  it('returns undefined when MCP auth is disabled', () => {
    const request = createRequest();
    expect(getMcpProtectedResourceMetadata(request, { enabled: false })).toBeUndefined();
  });

  it('returns protected resource metadata for MCP clients', () => {
    const request = createRequest();

    expect(getMcpProtectedResourceMetadata(request, authConfig)).toEqual({
      resource: 'https://catalog.example.com/docs/mcp',
      authorization_servers: ['https://auth.example.com'],
      scopes_supported: ['catalog:read'],
    });
  });
});

describe('MCP Bearer token validation', () => {
  it('allows requests when MCP auth is disabled', async () => {
    const result = await validateMcpRequest(createRequest(), { enabled: false });
    expect(result.ok).toBe(true);
  });

  it('returns a 401 challenge when the Bearer token is missing', async () => {
    const result = await validateMcpRequest(createRequest(), authConfig);

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.status).toBe(401);
    expect(createWwwAuthenticateHeader(result)).toContain(
      'resource_metadata="https://catalog.example.com/.well-known/oauth-protected-resource"'
    );
    expect(createWwwAuthenticateHeader(result)).toContain('scope="catalog:read"');
  });

  it('accepts a valid JWT access token', async () => {
    const token = createToken();
    const result = await validateMcpRequest(createRequest(token), authConfig);

    expect(result.ok).toBe(true);
  });

  it('accepts the Bearer scheme regardless of case', async () => {
    const token = createToken();
    const lowercase = new Request('https://catalog.example.com/docs/mcp', {
      method: 'POST',
      headers: { Authorization: `bearer ${token}` },
    });
    const mixedCase = new Request('https://catalog.example.com/docs/mcp', {
      method: 'POST',
      headers: { Authorization: `BeArEr ${token}` },
    });

    expect((await validateMcpRequest(lowercase, authConfig)).ok).toBe(true);
    expect((await validateMcpRequest(mixedCase, authConfig)).ok).toBe(true);
  });

  it('rejects a token with the wrong audience', async () => {
    const token = createToken({ audience: 'https://api.github.com' });
    const result = await validateMcpRequest(createRequest(token), authConfig);

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.status).toBe(401);
    expect(result.error).toBe('invalid_token');
  });

  it('returns 403 when the token is valid but missing required scopes', async () => {
    const token = createToken({}, { scope: 'profile:read' });
    const result = await validateMcpRequest(createRequest(token), authConfig);

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.status).toBe(403);
    expect(result.error).toBe('insufficient_scope');
  });

  describe('with Microsoft Entra ID tokens', () => {
    const entraConfig: McpAuthConfig = {
      ...authConfig,
      requiredScopes: ['https://catalog.example.com/docs/mcp/catalog:read'],
    };

    it('accepts a token whose scp claim is a space-separated string holding the short scope name', async () => {
      const token = createToken({}, { scope: undefined, scp: 'profile:read catalog:read' });
      const result = await validateMcpRequest(createRequest(token), entraConfig);

      expect(result.ok).toBe(true);
    });

    it('accepts the short scope name when the scope is defined on the default api://<client-id> application ID URI', async () => {
      const clientId = '11111111-2222-3333-4444-555555555555';
      const token = createToken({ audience: clientId }, { scope: undefined, scp: 'catalog:read' });
      const result = await validateMcpRequest(createRequest(token), {
        ...authConfig,
        audience: clientId,
        requiredScopes: [`api://${clientId}/catalog:read`],
      });

      expect(result.ok).toBe(true);
    });

    it('does not accept a short scope name for a URI scope that belongs to another application ID URI', async () => {
      const token = createToken({}, { scope: 'read' });
      const result = await validateMcpRequest(createRequest(token), {
        ...authConfig,
        requiredScopes: ['https://catalog.example.com/admin/read'],
      });

      expect(result.ok).toBe(false);
      if (result.ok) return;

      expect(result.status).toBe(403);
    });

    it('accepts a token whose scp claim is an array', async () => {
      const token = createToken({}, { scope: undefined, scp: ['catalog:read'] });
      const result = await validateMcpRequest(createRequest(token), authConfig);

      expect(result.ok).toBe(true);
    });

    it('returns 403 when the scp string does not hold the required scope', async () => {
      const token = createToken({}, { scope: undefined, scp: 'profile:read' });
      const result = await validateMcpRequest(createRequest(token), entraConfig);

      expect(result.ok).toBe(false);
      if (result.ok) return;

      expect(result.status).toBe(403);
      expect(result.description).toBe('Missing required scope: https://catalog.example.com/docs/mcp/catalog:read');
    });

    it('does not accept a short scope name for a required scope that ends in a slash', async () => {
      const token = createToken({}, { scope: undefined, scp: 'catalog:read' });
      const result = await validateMcpRequest(createRequest(token), {
        ...authConfig,
        requiredScopes: ['https://catalog.example.com/docs/mcp/'],
      });

      expect(result.ok).toBe(false);
    });

    it('checks the token audience against the resource when the configured audience is empty, so a token for another API is rejected', async () => {
      const token = createToken({ audience: 'api://another-api' }, { scope: undefined, scp: 'catalog:read' });
      const result = await validateMcpRequest(createRequest(token), { ...entraConfig, audience: [] });

      expect(result.ok).toBe(false);
      if (result.ok) return;

      expect(result.status).toBe(401);
      expect(result.error).toBe('invalid_token');
    });

    it('does not shorten a required scope that is not a URI', async () => {
      const token = createToken({}, { scope: undefined, scp: 'read' });
      const result = await validateMcpRequest(createRequest(token), { ...authConfig, requiredScopes: ['catalog/read'] });

      expect(result.ok).toBe(false);
    });
  });
});
