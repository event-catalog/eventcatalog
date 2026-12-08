import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const domain: { id: string; collection: string; filePath?: string; data: any } = {
  id: 'payments-1.0.0',
  collection: 'domains',
  data: { id: 'payments', version: '1.0.0', name: 'Payments', services: [{ id: 'payment-service' }] },
};
const system = {
  id: 'payment-system-1.0.0',
  collection: 'systems',
  data: { id: 'payment-system', version: '1.0.0', name: 'Payment System', services: [{ id: 'payment-service' }] },
};
const service = {
  id: 'payment-service-1.0.0',
  collection: 'services',
  data: { id: 'payment-service', version: '1.0.0', name: 'Payment Service' },
};

vi.mock('astro:content', () => ({
  getCollection: vi.fn((collection: string) => {
    if (collection === 'domains') return Promise.resolve([domain]);
    if (collection === 'systems') return Promise.resolve([system]);
    if (collection === 'services') return Promise.resolve([service]);
    return Promise.resolve([]);
  }),
  getEntry: vi.fn(),
}));

vi.mock('@eventcatalog/sdk', () => ({
  default: vi.fn(() => ({
    getGraph: vi.fn((root: { type: string; id: string }) =>
      Promise.resolve(
        root.id === 'payments'
          ? {
              root: { type: 'domain', id: 'payments', version: '1.0.0' },
              resources: [
                { type: 'domain', id: 'payments', version: '1.0.0' },
                { type: 'service', id: 'payment-service', version: '1.0.0' },
              ],
            }
          : root.id === 'payment-system'
            ? {
                root: { type: 'system', id: 'payment-system', version: '1.0.0' },
                resources: [
                  { type: 'system', id: 'payment-system', version: '1.0.0' },
                  { type: 'service', id: 'payment-service', version: '1.0.0' },
                ],
              }
            : undefined
      )
    ),
  })),
}));

vi.mock('@modelcontextprotocol/server', () => ({
  McpServer: vi.fn().mockImplementation(function () {
    return {
      registerTool: vi.fn(),
      registerResource: vi.fn(),
      server: { registerCapabilities: vi.fn(), setRequestHandler: vi.fn() },
      connect: vi.fn(),
    };
  }),
  WebStandardStreamableHTTPServerTransport: vi.fn().mockImplementation(function () {
    return {
      handleRequest: vi.fn(() => new Response(JSON.stringify({ jsonrpc: '2.0', result: {} }))),
    };
  }),
}));

vi.mock('../mcp-auth', () => ({
  validateMcpRequest: vi.fn(() => Promise.resolve({ ok: true })),
  createMcpAuthErrorResponse: vi.fn(),
}));

// The MCP server (with the MCP SDK) takes longer than a test's 5 seconds to load the first time on a busy machine
// (e.g. CI), which failed the first test and every test after it: it's loaded once, before them, with longer to do it
beforeAll(async () => {
  await import('../mcp-server');
}, 60_000);

describe('scoped MCP routes', () => {
  it('serves health metadata for the latest domain scope', async () => {
    const { ALL } = await import('../mcp-server');
    const response = await ALL({ request: new Request('http://localhost:4321/docs/mcp/domains/payments') } as any);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        name: 'EventCatalog MCP Server — Payments domain',
        status: 'running',
        scope: { kind: 'domain', id: 'payments', version: '1.0.0' },
      })
    );
  });

  it('returns 405 when an MCP client requests the unsupported SSE channel', async () => {
    const { ALL } = await import('../mcp-server');
    const response = await ALL({
      request: new Request('http://localhost:4321/docs/mcp/domains/payments', {
        headers: { Accept: 'text/event-stream' },
      }),
    } as any);

    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('POST');
    await expect(response.json()).resolves.toEqual({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Method not allowed: this server does not provide an SSE stream.' },
      id: null,
    });
  });

  it('serves health metadata for the latest system scope', async () => {
    const { ALL } = await import('../mcp-server');
    const response = await ALL({ request: new Request('http://localhost:4321/docs/mcp/systems/payment-system') } as any);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        name: 'EventCatalog MCP Server — Payment System system',
        status: 'running',
        scope: { kind: 'system', id: 'payment-system', version: '1.0.0' },
      })
    );
  });

  it('returns 404 for an unknown domain scope', async () => {
    const { ALL } = await import('../mcp-server');
    const response = await ALL({ request: new Request('http://localhost:4321/docs/mcp/domains/missing') } as any);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({ error: 'scope_not_found', message: 'Domain not found: missing (latest)' })
    );
  });

  it('creates a scoped MCP server for protocol requests', async () => {
    const { ALL } = await import('../mcp-server');
    const { McpServer } = await import('@modelcontextprotocol/server');
    const response = await ALL({
      request: new Request('http://localhost:4321/docs/mcp/domains/payments/1.0.0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
      }),
    } as any);

    expect(response.status).toBe(200);
    expect(McpServer).toHaveBeenCalledWith(
      { name: 'EventCatalog MCP Server — Payments domain', version: expect.any(String) },
      { instructions: expect.stringContaining('This server is scoped to the Payments domain') }
    );
  });

  it('creates a system-scoped MCP server for protocol requests', async () => {
    const { ALL } = await import('../mcp-server');
    const { McpServer } = await import('@modelcontextprotocol/server');
    const response = await ALL({
      request: new Request('http://localhost:4321/docs/mcp/systems/payment-system/1.0.0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
      }),
    } as any);

    expect(response.status).toBe(200);
    expect(McpServer).toHaveBeenCalledWith(
      { name: 'EventCatalog MCP Server — Payment System system', version: expect.any(String) },
      { instructions: expect.stringContaining('This server is scoped to the Payment System system') }
    );
  });

  it.each(['http://localhost:4321/docs/mcp/', 'http://localhost:4321/docs/mcp/domains/payments/'])(
    'accepts MCP requests to %s with a trailing slash, as clients are often configured with one',
    async (url) => {
      const { ALL } = await import('../mcp-server');
      const response = await ALL({
        request: new Request(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
        }),
      } as any);

      expect(response.status).toBe(200);
    }
  );

  describe('when the domain publishes skills', () => {
    let catalogDirectory: string;

    const publishSkill = () => {
      catalogDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'eventcatalog-scoped-skills-'));
      const skillDirectory = path.join(catalogDirectory, 'domains/Payments/skills/handle-refunds');
      fs.mkdirSync(skillDirectory, { recursive: true });
      fs.writeFileSync(path.join(catalogDirectory, 'domains/Payments/index.mdx'), '---\nid: payments\n---\n');
      fs.writeFileSync(
        path.join(skillDirectory, 'SKILL.md'),
        '---\nname: handle-refunds\ndescription: How the Payments team handles refunds.\n---\n'
      );
      vi.stubEnv('PROJECT_DIR', catalogDirectory);
      domain.filePath = 'domains/Payments/index.mdx';
    };

    afterEach(() => {
      delete domain.filePath;
      vi.unstubAllEnvs();
      fs.rmSync(catalogDirectory, { recursive: true, force: true });
    });

    it('lists the skills in the health metadata', async () => {
      publishSkill();
      const { ALL } = await import('../mcp-server');
      const response = await ALL({ request: new Request('http://localhost:4321/docs/mcp/domains/payments') } as any);

      await expect(response.json()).resolves.toEqual(expect.objectContaining({ skills: ['skill://handle-refunds/SKILL.md'] }));
    });

    it('tells the model about the skills in the server instructions', async () => {
      publishSkill();
      const { ALL } = await import('../mcp-server');
      const { McpServer } = await import('@modelcontextprotocol/server');
      await ALL({
        request: new Request('http://localhost:4321/docs/mcp/domains/payments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
        }),
      } as any);

      const { instructions } = vi.mocked(McpServer).mock.calls.at(-1)![1] as { instructions: string };
      expect(instructions).toContain('The Payments domain publishes skills');
      expect(instructions).toContain(
        '- handle-refunds (skill://handle-refunds/SKILL.md): How the Payments team handles refunds.'
      );
    });
  });

  it('does not list skills in the health metadata when the domain publishes none', async () => {
    const { ALL } = await import('../mcp-server');
    const response = await ALL({ request: new Request('http://localhost:4321/docs/mcp/domains/payments') } as any);

    expect(await response.json()).not.toHaveProperty('skills');
  });
});
