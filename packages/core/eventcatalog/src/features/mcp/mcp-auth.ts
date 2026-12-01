import jwt, { type Algorithm, type JwtPayload } from 'jsonwebtoken';
import { createPublicKey, type JsonWebKey, type KeyObject } from 'node:crypto';
import config from '@config';
import type { Config } from '../../../../src/eventcatalog.config';

type ConfiguredMcpAuth = NonNullable<NonNullable<Config['mcp']>['auth']>;

export type McpAuthConfig = ConfiguredMcpAuth;

type TokenClaims = JwtPayload & {
  scope?: string;
  // Okta sends `scp` as an array, Microsoft Entra ID as a space-separated string
  scp?: string | string[];
};

type JwksKey = JsonWebKey & {
  kid?: string;
};

type AuthFailure = {
  ok: false;
  status: 401 | 403;
  error: string;
  description: string;
  requiredScopes: string[];
  metadataUrl: string;
};

export type McpAuthResult =
  | {
      ok: true;
      claims?: TokenClaims;
    }
  | AuthFailure;

const jwksCache = new Map<string, { expiresAt: number; keys: JwksKey[] }>();

const quote = (value: string) => `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

export const getMcpAuthConfig = (): McpAuthConfig | undefined => config?.mcp?.auth;

export const isMcpAuthEnabled = (
  authConfig: McpAuthConfig | undefined = getMcpAuthConfig()
): authConfig is McpAuthConfig & { enabled: true } => authConfig?.enabled === true;

export function getMcpResourceUrl(request: Request, authConfig: McpAuthConfig | undefined = getMcpAuthConfig()) {
  if (authConfig?.resource) return authConfig.resource;
  return new URL('/docs/mcp', request.url).href;
}

export function getMcpProtectedResourceMetadataUrl(request: Request, authConfig: McpAuthConfig | undefined = getMcpAuthConfig()) {
  if (authConfig?.protectedResourceMetadataUrl) return authConfig.protectedResourceMetadataUrl;
  return new URL('/.well-known/oauth-protected-resource', request.url).href;
}

export function getMcpRequiredScopes(authConfig: McpAuthConfig | undefined = getMcpAuthConfig()) {
  return authConfig?.requiredScopes ?? [];
}

export function getMcpProtectedResourceMetadata(request: Request, authConfig: McpAuthConfig | undefined = getMcpAuthConfig()) {
  if (!isMcpAuthEnabled(authConfig)) return undefined;

  return {
    resource: getMcpResourceUrl(request, authConfig),
    authorization_servers: authConfig?.authorizationServers ?? [],
    scopes_supported: getMcpRequiredScopes(authConfig),
  };
}

export function createWwwAuthenticateHeader(failure: AuthFailure) {
  const params = [
    `realm=${quote('mcp')}`,
    `resource_metadata=${quote(failure.metadataUrl)}`,
    failure.requiredScopes.length > 0 ? `scope=${quote(failure.requiredScopes.join(' '))}` : undefined,
    failure.error ? `error=${quote(failure.error)}` : undefined,
    failure.description ? `error_description=${quote(failure.description)}` : undefined,
  ].filter(Boolean);

  return `Bearer ${params.join(', ')}`;
}

export function createMcpAuthErrorResponse(failure: AuthFailure) {
  return new Response(JSON.stringify({ error: failure.error, message: failure.description }), {
    status: failure.status,
    headers: {
      'Content-Type': 'application/json',
      'WWW-Authenticate': createWwwAuthenticateHeader(failure),
    },
  });
}

export async function validateMcpRequest(
  request: Request,
  authConfig: McpAuthConfig | undefined = getMcpAuthConfig()
): Promise<McpAuthResult> {
  if (!isMcpAuthEnabled(authConfig)) return { ok: true };

  const metadataUrl = getMcpProtectedResourceMetadataUrl(request, authConfig);
  const requiredScopes = getMcpRequiredScopes(authConfig);
  const authHeader = request.headers.get('Authorization');
  const bearerMatch = authHeader?.match(/^Bearer\s+(.*)$/i);

  if (!bearerMatch) {
    return {
      ok: false,
      status: 401,
      error: 'invalid_token',
      description: 'Missing Bearer access token',
      requiredScopes,
      metadataUrl,
    };
  }

  const token = bearerMatch[1].trim();

  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'invalid_token',
      description: 'Missing Bearer access token',
      requiredScopes,
      metadataUrl,
    };
  }

  try {
    const claims = await verifyAccessToken(token, request, authConfig);
    const missingScopes = getMissingScopes(claims, requiredScopes, getApplicationIdUris(request, authConfig));

    if (missingScopes.length > 0) {
      return {
        ok: false,
        status: 403,
        error: 'insufficient_scope',
        description: `Missing required scope${missingScopes.length > 1 ? 's' : ''}: ${missingScopes.join(' ')}`,
        requiredScopes,
        metadataUrl,
      };
    }

    return { ok: true, claims };
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'invalid_token',
      description: 'Invalid or expired Bearer access token',
      requiredScopes,
      metadataUrl,
    };
  }
}

async function verifyAccessToken(token: string, request: Request, authConfig: McpAuthConfig): Promise<TokenClaims> {
  const decoded = jwt.decode(token, { complete: true });
  const algorithm = decoded && typeof decoded === 'object' ? (decoded.header.alg as Algorithm | undefined) : undefined;

  if (!algorithm || algorithm === 'none') {
    throw new Error('Unsupported JWT algorithm');
  }

  const key = await getVerificationKey(token, authConfig);
  const audience = getJwtAudience(authConfig.audience, getMcpResourceUrl(request, authConfig));

  const payload = jwt.verify(token, key, {
    audience,
    issuer: authConfig.issuer,
    algorithms: [algorithm],
    clockTolerance: 5,
  });

  if (!payload || typeof payload === 'string') {
    throw new Error('Invalid JWT payload');
  }

  return payload as TokenClaims;
}

async function getVerificationKey(token: string, authConfig: McpAuthConfig): Promise<string | Buffer | KeyObject> {
  const sharedSecret = getConfiguredValue(authConfig.sharedSecret, authConfig.sharedSecretEnvVar);
  if (sharedSecret) return sharedSecret;

  const publicKey = getConfiguredValue(authConfig.publicKey, authConfig.publicKeyEnvVar);
  if (publicKey) return publicKey;

  if (authConfig.jwksUri) {
    return getJwksVerificationKey(token, authConfig.jwksUri);
  }

  throw new Error('MCP auth requires jwksUri, publicKey, publicKeyEnvVar, sharedSecret, or sharedSecretEnvVar');
}

function getConfiguredValue(value: string | undefined, envVar: string | undefined) {
  if (value) return value;
  if (envVar) return process.env[envVar];
  return undefined;
}

async function getJwksVerificationKey(token: string, jwksUri: string) {
  const decoded = jwt.decode(token, { complete: true });
  const kid = decoded && typeof decoded === 'object' ? decoded.header.kid : undefined;
  const keys = await getJwksKeys(jwksUri);
  const jwk = keys.find((key) => (kid ? key.kid === kid : keys.length === 1));

  if (!jwk) {
    throw new Error('No matching JWKS key found for token');
  }

  return createPublicKey({ key: jwk, format: 'jwk' });
}

// The identifiers Microsoft Entra ID may prefix this API's scopes with: the resource, each audience, and
// `api://<client-id>` (Entra's default application ID URI, whose v2 tokens carry the client ID as `aud`)
function getApplicationIdUris(request: Request, authConfig: McpAuthConfig) {
  const resource = getMcpResourceUrl(request, authConfig);
  const audiences = [getJwtAudience(authConfig.audience, resource)].flat();
  return [resource, ...audiences, ...audiences.filter((audience) => !audience.includes('://')).map((id) => `api://${id}`)];
}

// An empty audience falls back to the resource, so the token's `aud` is always checked
function getJwtAudience(audience: string | string[] | undefined, resource: string): string | [string, ...string[]] {
  const audiences = (Array.isArray(audience) ? audience : [audience]).filter((value): value is string => Boolean(value));
  if (audiences.length === 0) return resource;
  return audiences.length === 1 ? audiences[0] : (audiences as [string, ...string[]]);
}

async function getJwksKeys(jwksUri: string): Promise<JwksKey[]> {
  const cached = jwksCache.get(jwksUri);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.keys;
  }

  const response = await fetch(jwksUri, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch JWKS: ${response.status}`);
  }

  const body = (await response.json()) as { keys?: JwksKey[] };
  const keys = body.keys ?? [];
  jwksCache.set(jwksUri, { keys, expiresAt: Date.now() + 5 * 60 * 1000 });
  return keys;
}

function getMissingScopes(claims: TokenClaims, requiredScopes: string[], applicationIdUris: string[]) {
  if (requiredScopes.length === 0) return [];

  const scopes = new Set<string>();
  const addScopes = (value: string | string[] | undefined) => {
    const values = typeof value === 'string' ? value.split(/\s+/) : Array.isArray(value) ? value : [];
    for (const scope of values) {
      if (scope) scopes.add(scope);
    }
  };

  addScopes(claims.scope);
  addScopes(claims.scp);

  // Microsoft Entra ID is asked for `<application ID URI>/catalog:read` but puts only `catalog:read` in the
  // token. The short name only counts when the prefix is this API's own application ID URI.
  const hasScope = (scope: string) =>
    scopes.has(scope) ||
    applicationIdUris.some((uri) => {
      const prefix = `${uri.replace(/\/+$/, '')}/`;
      return scope.startsWith(prefix) && scopes.has(scope.slice(prefix.length));
    });

  return requiredScopes.filter((scope) => !hasScope(scope));
}
